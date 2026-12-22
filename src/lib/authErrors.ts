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
  if (!err || typeof err !== 'object') return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

export function getFriendlyAuthError(err: unknown): FriendlyAuthError {
  const code = getAuthErrorCode(err);

  switch (code) {
    case 'auth/no-auth-event':
    case 'auth/null-user':
      return { type: 'silent' };

    case 'auth/unauthorized-domain':
      return {
        type: 'error',
        message:
          'Sign-in is temporarily unavailable. Please try again later or message us on WhatsApp.',
      };

    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        type: 'cancelled',
        message: 'Sign-in was cancelled.',
      };

    case 'auth/popup-blocked':
      return {
        type: 'error',
        message:
          'Your browser blocked the sign-in window. Please allow popups for this site and try again.',
      };

    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        type: 'error',
        message: 'Incorrect email or password.',
      };

    case 'auth/email-already-in-use':
      return {
        type: 'error',
        message: 'An account with this email already exists. Try signing in.',
      };

    case 'auth/weak-password':
      return {
        type: 'error',
        message: 'Password must be at least 6 characters.',
      };

    case 'auth/invalid-email':
      return {
        type: 'error',
        message: 'Please enter a valid email address.',
      };

    case 'auth/too-many-requests':
      return {
        type: 'error',
        message: 'Too many attempts. Please wait a few minutes and try again.',
      };

    case 'auth/network-request-failed':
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
