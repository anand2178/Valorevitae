import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

interface AuthPanelProps {
  onSuccess?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPanel({ onSuccess }: AuthPanelProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<'idle' | 'google' | 'email' | 'reset'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setPopupBlocked(false);
    setLoading('google');
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Google sign-in popup was closed before completing. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setPopupBlocked(true);
        setError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site or use Redirect Sign-In below.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setError(
          `Domain "${host}" is not authorized in Firebase Console (Authentication -> Settings -> Authorized domains).`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setError(
          'Google sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Google).'
        );
      } else if (code === 'auth/account-exists-with-different-credential') {
        setError(
          'An account already exists with this email using another sign-in method.'
        );
      } else if (code === 'auth/network-request-failed') {
        setError('Network error while connecting. Please check your internet connection and try again.');
      } else {
        setError(
          `Unable to sign in with Google${code ? ` (${code})` : ''}. Please allow popups/cookies or sign in with Email & Password below.`
        );
      }
    } finally {
      setLoading('idle');
    }
  };

  const handleRedirectFallback = async () => {
    setError(null);
    setLoading('google');
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err: unknown) {
      console.error('Redirect sign-in error:', err);
      const code = (err as { code?: string })?.code;
      setError(`Redirect sign-in failed${code ? ` (${code})` : ''}. Please open the app in a new tab or use Email & Password.`);
      setLoading('idle');
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading('email');
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await updateProfile(cred.user, { displayName: fullName.trim() }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
      }
      onSuccess?.();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Invalid email or password. Please check your details and try again.');
      } else if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Switch to Sign In.');
      } else if (code === 'auth/weak-password') {
        setError('Please choose a stronger password (at least 6 characters).');
      } else if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password).'
        );
      } else if (code === 'auth/too-many-requests') {
        setError('Too many attempts. Please wait a few minutes before trying again.');
      } else {
        setError('Authentication failed. Please try again.');
      }
    } finally {
      setLoading('idle');
    }
  };

  const handlePasswordReset = async () => {
    setError(null);
    setNotice(null);
    const normalizedEmail = email.trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError('Enter your email address above, then click Forgot Password.');
      return;
    }
    setLoading('reset');
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      setNotice('If an account exists for that email, a password reset link has been sent.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password).'
        );
      } else {
        setNotice('If an account exists for that email, a password reset link has been sent.');
      }
    } finally {
      setLoading('idle');
    }
  };

  return (
    <div className="space-y-5 text-left">
      {/* Google Sign-In */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={loading !== 'idle'}
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-3 bg-[#111111] px-6 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#F6F2EA"
              d="M21.35 11.1H12v2.98h5.36c-.23 1.24-.94 2.29-2 2.99v2.48h3.23c1.89-1.74 2.76-4.3 2.76-7.35 0-.7-.06-1.4-.18-2.1z"
            />
            <path
              fill="#C5A46D"
              d="M12 21c2.7 0 4.97-.9 6.62-2.43l-3.23-2.48c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.56C4.71 18.77 8.09 21 12 21z"
            />
            <path
              fill="#F6F2EA"
              d="M6.4 12.93A5.42 5.42 0 0 1 6.12 11c0-.67.11-1.32.28-1.93V6.51H3.06A8.98 8.98 0 0 0 2 11c0 1.45.35 2.82 1.06 4.49l3.34-2.56z"
            />
            <path
              fill="#C5A46D"
              d="M12 5.95c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.96 2.96 14.7 2 12 2 8.09 2 4.71 4.23 3.06 7.49l3.34 2.58C7.19 7.71 9.4 5.95 12 5.95z"
            />
          </svg>
          {loading === 'google' ? 'Connecting...' : 'Continue with Google'}
        </button>

        {popupBlocked && (
          <button
            type="button"
            disabled={loading !== 'idle'}
            onClick={handleRedirectFallback}
            className="w-full border border-[#C5A46D] bg-[#C5A46D]/15 px-4 py-2.5 text-xs uppercase tracking-[0.16em] font-medium text-[#111111] hover:bg-[#C5A46D] cursor-pointer luxury-transition"
          >
            Try Google Redirect Sign-In Instead
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="relative flex items-center py-0.5">
        <div className="flex-1 border-t border-[#111111]/15" />
        <span className="px-3 text-[10px] uppercase tracking-[0.22em] text-[#292929]/55">
          Or With Email &amp; Password
        </span>
        <div className="flex-1 border-t border-[#111111]/15" />
      </div>

      {/* Sign In / Create Account Toggle */}
      <div className="grid grid-cols-2 border border-[#111111]/20 bg-white/50 p-1">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setError(null);
            setNotice(null);
          }}
          className={`py-2 text-[11px] uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
            mode === 'signin'
              ? 'bg-[#111111] text-[#F6F2EA]'
              : 'text-[#292929]/75 hover:text-[#111111]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setError(null);
            setNotice(null);
          }}
          className={`py-2 text-[11px] uppercase tracking-[0.18em] font-medium cursor-pointer luxury-transition ${
            mode === 'signup'
              ? 'bg-[#111111] text-[#F6F2EA]'
              : 'text-[#292929]/75 hover:text-[#111111]'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Email & Password Form */}
      <form onSubmit={handleEmailSubmit} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#292929]/75 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full border border-[#111111]/25 bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>
        )}

        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-[#292929]/75 mb-1">
            Email Address *
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#292929]/45" />
            <input
              type="email"
              required
              autoComplete="email"
              maxLength={200}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#111111]/25 bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#292929]/75">
              Password *
            </label>
            {mode === 'signin' && (
              <button
                type="button"
                disabled={loading !== 'idle'}
                onClick={handlePasswordReset}
                className="text-[11px] text-[#A6844B] hover:underline cursor-pointer"
              >
                {loading === 'reset' ? 'Sending...' : 'Forgot Password?'}
              </button>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#292929]/45" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              maxLength={128}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full border border-[#111111]/25 bg-white pl-10 pr-10 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#292929]/55 hover:text-[#111111] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-red-700 leading-relaxed">{error}</p>}
        {notice && <p className="text-xs text-[#292929] leading-relaxed">{notice}</p>}

        <button
          type="submit"
          disabled={loading !== 'idle'}
          className="w-full bg-[#111111] px-6 py-3 text-xs uppercase tracking-[0.2em] font-medium text-[#C5A46D] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
        >
          {loading === 'email'
            ? mode === 'signin'
              ? 'Signing In...'
              : 'Creating Account...'
            : mode === 'signin'
            ? 'Sign In with Email'
            : 'Create Account'}
        </button>
      </form>
    </div>
  );
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to VALOREVITAE"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div className="relative w-full max-w-md border border-[#C5A46D]/40 bg-[#F6F2EA] p-6 sm:p-8 text-[#111111] shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-1.5 text-[#111111]/60 hover:text-[#111111] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-[11px] uppercase tracking-[0.24em] text-[#A6844B]">
          VALOREVITAE Client Portal
        </p>
        <h2 className="mt-1.5 font-editorial text-3xl font-medium">
          Sign In
        </h2>
        <p className="mt-2 mb-6 text-xs text-[#292929]/75 leading-relaxed">
          Continue with Google or Email &amp; Password to access your orders, wishlist, and Privilege Membership.
        </p>

        <AuthPanel onSuccess={onSuccess} />
      </div>
    </div>
  );
}
