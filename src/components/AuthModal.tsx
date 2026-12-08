import { useState, type FormEvent } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { AuthConfigResponse, PublicUser } from '../shared/types.ts';

interface AuthModalProps {
  isOpen: boolean;
  authConfig: AuthConfigResponse | null;
  onClose: () => void;
  onAuthenticated: (token: string, user: PublicUser) => void;
}

export function AuthModal({
  isOpen,
  authConfig,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showGooglePreview, setShowGooglePreview] = useState(false);
  const [googlePreviewName, setGooglePreviewName] = useState('');
  const [googlePreviewEmail, setGooglePreviewEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleCredentialSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { fullName, email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicUser;
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Unable to authenticate.');
        return;
      }

      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Network error while contacting authentication server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleStart() {
    setError('');
    if (authConfig?.googleConfigured) {
      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/google/url');
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          setError(data.error || 'Could not initialize Google sign-in.');
          return;
        }
        window.location.assign(data.url);
      } catch {
        setError('Unable to reach Google sign-in endpoint.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setShowGooglePreview((prev) => !prev);
  }

  async function handleGooglePreviewSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/google/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: googlePreviewName,
          email: googlePreviewEmail,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Google preview sign-in failed.');
        return;
      }

      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Network error during Google preview sign-in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#FAF9F6] border border-[#E4E0D8] rounded-lg p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-semibold text-[#1C1C1A]"
            >
              {mode === 'login' ? 'Sign in to Briarwood' : 'Create a Client Account'}
            </h2>
            <p className="text-xs text-[#4A4A46] mt-1">
              Manage date holds, guest counts, and estate tours.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 text-[#4A4A46] hover:text-[#1C1C1A] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleStart}
          disabled={submitting}
          className="w-full py-2.5 px-4 bg-white border border-[#D4CFC4] hover:border-[#1C1C1A] rounded-md text-sm font-medium text-[#1C1C1A] flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        {showGooglePreview && !authConfig?.googleConfigured && (
          <form
            onSubmit={handleGooglePreviewSubmit}
            className="mt-4 p-4 bg-[#F2F0EB] border border-[#E4E0D8] rounded-md space-y-3"
          >
            <p className="text-xs text-[#4A4A46] leading-relaxed">
              Preview Google Sign-In active. Add{' '}
              <code className="text-[#1C1C1A]">GOOGLE_CLIENT_ID</code> and{' '}
              <code className="text-[#1C1C1A]">GOOGLE_CLIENT_SECRET</code> in your
              environment to switch to live Google OAuth 2.0.
            </p>
            <div>
              <label
                htmlFor="google-preview-name"
                className="block text-xs font-medium text-[#1C1C1A] mb-1"
              >
                Google Account Name
              </label>
              <input
                id="google-preview-name"
                type="text"
                required
                value={googlePreviewName}
                onChange={(e) => setGooglePreviewName(e.target.value)}
                placeholder="Clara Reyes"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
              />
            </div>
            <div>
              <label
                htmlFor="google-preview-email"
                className="block text-xs font-medium text-[#1C1C1A] mb-1"
              >
                Google Email
              </label>
              <input
                id="google-preview-email"
                type="email"
                required
                value={googlePreviewEmail}
                onChange={(e) => setGooglePreviewEmail(e.target.value)}
                placeholder="clara.reyes@gmail.com"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 text-xs font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors cursor-pointer"
            >
              Sign in with This Google Profile
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-[#4A4A46]">
          <div className="h-px flex-1 bg-[#E4E0D8]" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-[#E4E0D8]" />
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAE6DD] rounded-md mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#1C1C1A]' : 'text-[#4A4A46]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#1C1C1A]' : 'text-[#4A4A46]'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCredentialSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="block text-xs font-medium text-[#1C1C1A] mb-1"
              >
                Full Name
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Hannah Santos"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#1C1C1A] mb-1"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#1C1C1A] mb-1"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D4CFC4] rounded-md focus:outline-none focus:border-[#1F3A2E]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#1F3A2E] text-[#FAF9F6] rounded-md hover:bg-[#172C22] transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
