export type FriendlyAuthError =
  | { type: 'silent' }
  | { type: 'cancelled'; message: string }
  | { type: 'error'; message: string };

const GENERIC_AUTH_ERROR = 'Something went wrong. Please try again.';

let pendingProfileName = '';

export function setPendingProfileName(name: string): void {
  pendingProfileName = name.trim().slice(0, 120);
}

export function takePendingProfileName(): string {
  const value = pendingProfileName;
  pendingProfileName = '';
  return value;
}

export function clearPendingProfileName(): void {
  pendingProfileName = '';
}

export function getAuthErrorCode(err: unknown): string | undefined {
  if (typeof err === 'string') return err.trim() || undefined;
  if (!err || typeof err !== 'object') return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code.trim() || undefined : undefined;
}

export function getFriendlyAuthError(codeOrError: unknown): FriendlyAuthError {
  const rawCode = getAuthErrorCode(codeOrError);
  const code = rawCode ? rawCode.replace(/^auth\//, '') : undefined;

  switch (code) {
    case 'no-auth-event':
    case 'null-user':
    case 'popup-closed-by-user':
    case 'cancelled-popup-request':
      return { type: 'silent' };

    case 'unauthorized-domain':
      return {
        type: 'error',
        message:
          'Sign-in is temporarily unavailable. Please try again later or message us on WhatsApp.',
      };

    case 'popup-blocked':
      return {
        type: 'error',
        message:
          'Your browser blocked the sign-in window. Please allow popups for this site and try again.',
      };

    case 'invalid-credential':
    case 'wrong-password':
    case 'user-not-found':
      return {
        type: 'error',
        message: 'Incorrect email or password.',
      };

    case 'email-already-in-use':
      return {
        type: 'error',
        message: 'An account with this email already exists. Try signing in.',
      };

    case 'weak-password':
      return {
        type: 'error',
        message: 'Password must be at least 6 characters.',
      };

    case 'invalid-email':
      return {
        type: 'error',
        message: 'Please enter a valid email address.',
      };

    case 'too-many-requests':
      return {
        type: 'error',
        message: 'Too many attempts. Please wait a few minutes and try again.',
      };

    case 'network-request-failed':
      return {
        type: 'error',
        message: 'Network problem. Please check your connection and try again.',
      };

    default:
      return {
        type: 'error',
        message: GENERIC_AUTH_ERROR,
      };
  }
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );
}

export function shouldFallbackToRedirectOnMobile(code: string | undefined): boolean {
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/internal-error' ||
    code === 'auth/web-storage-unsupported'
  );
}
