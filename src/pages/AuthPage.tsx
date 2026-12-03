import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import type { SessionUser } from '../types/readcircle.ts';

type AuthMode = 'signin' | 'signup' | 'verify' | 'forgot';

export const AuthPage: React.FC = () => {
  const { searchParams, navigate, setSession, showToast, loginAsDemo, apiFetch, user } = useApp();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [verificationCode, setVerificationCode] = useState('');
  const [verificationHint, setVerificationHint] = useState<string | null>(null);

  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetHint, setResetHint] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetRequested, setResetRequested] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'signup') setMode('signup');
    else if (paramMode === 'signin') setMode('signin');
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await apiFetch<{
          token: string;
          user: SessionUser;
          verificationCodeHint?: string;
          message: string;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, displayName }),
        });
        setSession(res.token, res.user);
        setVerificationHint(res.verificationCodeHint || null);
        setFeedback(res.message);
        setMode('verify');
      } else if (mode === 'signin') {
        const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSession(res.token, res.user);
        if (!res.user.emailVerified) {
          setMode('verify');
          setFeedback('Verify your email code to enable reviews and reporting.');
        } else {
          showToast(`Welcome back, ${res.user.displayName.split(' ')[0]}`);
          navigate('/home');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ verificationCodeHint?: string; message: string }>(
        '/api/auth/resend-verification',
        { method: 'POST' }
      );
      if (res.verificationCodeHint) setVerificationHint(res.verificationCodeHint);
      setFeedback(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not resend verification code');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      if (!resetRequested) {
        const res = await apiFetch<{ message: string; resetCodeHint?: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({ email: resetEmail || email }),
          }
        );
        setResetRequested(true);
        if (res.resetCodeHint) setResetHint(res.resetCodeHint);
        setFeedback(res.message);
      } else {
        const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: resetEmail || email,
            code: resetCode.trim(),
            newPassword,
          }),
        });
        showToast(res.message);
        setResetRequested(false);
        setResetHint(null);
        setMode('signin');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    const ok = await loginAsDemo();
    setLoading(false);
    if (ok) navigate('/home');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md md:p-page-margin bg-light-surface">
      <header className="max-w-md w-full mx-auto pt-gutter-md flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-gutter-sm"
        >
          <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              menu_book
            </span>
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface">ReadCircle</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
        >
          Back to home
        </button>
      </header>

      <main className="max-w-md w-full mx-auto my-gutter-xl">
        <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
          {(mode === 'signin' || mode === 'signup') && (
            <div className="grid grid-cols-2 gap-gutter-xs p-1 rounded bg-light-surface-container-low border border-light-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg(null);
                  setFeedback(null);
                }}
                className={`py-2 rounded font-label text-label-lg transition-colors ${
                  mode === 'signin'
                    ? 'bg-light-surface-container-lowest text-light-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg(null);
                  setFeedback(null);
                }}
                className={`py-2 rounded font-label text-label-lg transition-colors ${
                  mode === 'signup'
                    ? 'bg-light-surface-container-lowest text-light-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Create account
              </button>
            </div>
          )}

          {mode === 'verify' ? (
            <VerifyPanel
              userEmail={user?.email || email}
              verificationCode={verificationCode}
              setVerificationCode={setVerificationCode}
              verificationHint={verificationHint}
              feedback={feedback}
              errorMsg={errorMsg}
              loading={loading}
              onVerifySuccess={() => {
                showToast('Email verified successfully');
                navigate('/home');
              }}
              onResend={handleResendVerification}
              onSkipToHome={() => navigate('/home')}
            />
          ) : mode === 'forgot' ? (
            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  Reset password
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setResetRequested(false);
                    setErrorMsg(null);
                  }}
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  Back to sign in
                </button>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="reset-email" className="font-label text-label-md text-light-on-surface">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail || email}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="reader@example.com"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md focus:border-light-primary focus:outline-none"
                />
              </div>

              {resetRequested && (
                <>
                  {resetHint && (
                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 font-body text-body-sm text-light-on-surface">
                      Sandbox reset code: <span className="font-mono font-semibold">{resetHint}</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="reset-code" className="font-label text-label-md text-light-on-surface">
                      6-digit reset code
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md focus:border-light-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="new-pw" className="font-label text-label-md text-light-on-surface">
                      New password (min 8 chars)
                    </label>
                    <input
                      id="new-pw"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md focus:border-light-primary focus:outline-none"
                    />
                  </div>
                </>
              )}

              {feedback && <p className="font-body text-body-sm text-light-secondary">{feedback}</p>}
              {errorMsg && <p className="font-body text-body-sm text-light-error">{errorMsg}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg disabled:opacity-60"
              >
                {resetRequested ? 'Update password' : 'Send reset code'}
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  {mode === 'signup' ? 'Create your reading account' : 'Welcome back'}
                </h1>

                {mode === 'signup' && (
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="auth-name" className="font-label text-label-md text-light-on-surface">
                      Display name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Aarav Nair"
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md focus:border-light-primary focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="auth-email" className="font-label text-label-md text-light-on-surface">
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reader@example.com"
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="font-label text-label-md text-light-on-surface">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setErrorMsg(null);
                          setFeedback(null);
                        }}
                        className="font-label text-label-md text-light-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 pr-10 font-body text-body-md focus:border-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 text-light-outline hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-title-md">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                {feedback && <p className="font-body text-body-sm text-light-secondary">{feedback}</p>}
                {errorMsg && <p className="font-body text-body-sm text-light-error">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg disabled:opacity-60"
                >
                  {loading
                    ? 'Please wait...'
                    : mode === 'signup'
                      ? 'Create account & verify email'
                      : 'Sign in to ReadCircle'}
                </button>
              </form>

              <div className="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={loading}
                  className="w-full py-2 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-lg text-light-on-surface"
                >
                  Continue as Demo Reader (Aanya Verma)
                </button>
                <p className="font-body text-body-sm text-light-on-surface-variant text-center">
                  Preloaded with Pune reading shelves, progress, and reviews.
                </p>
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="max-w-md w-full mx-auto pb-gutter-md text-center">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Protected by ReadCircle session security &amp; email verification.
        </p>
      </footer>
    </div>
  );
};

interface VerifyPanelProps {
  userEmail: string;
  verificationCode: string;
  setVerificationCode: (val: string) => void;
  verificationHint: string | null;
  feedback: string | null;
  errorMsg: string | null;
  loading: boolean;
  onVerifySuccess: () => void;
  onResend: () => void;
  onSkipToHome: () => void;
}

const VerifyPanel: React.FC<VerifyPanelProps> = ({
  userEmail,
  verificationCode,
  setVerificationCode,
  verificationHint,
  feedback,
  errorMsg,
  loading,
  onVerifySuccess,
  onResend,
  onSkipToHome,
}) => {
  const { apiFetch, token, setSession } = useApp();
  const [localErr, setLocalErr] = useState<string | null>(errorMsg);
  const [submitting, setSubmitting] = useState(loading);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: SessionUser; message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code: verificationCode.trim() }),
      });
      setSession(token, res.user);
      onVerifySuccess();
    } catch (err) {
      setLocalErr(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
      <h1 className="font-headline text-headline-md text-light-on-surface">Verify your email</h1>
      <p className="font-body text-body-md text-light-on-surface-variant">
        Enter the 6-digit verification code for <span className="font-medium text-light-on-surface">{userEmail}</span> to unlock publishing reviews and reports.
      </p>

      {verificationHint && (
        <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 flex items-center justify-between gap-2">
          <span className="font-body text-body-sm text-light-on-surface">
            Verification code: <strong className="font-mono">{verificationHint}</strong>
          </span>
          <button
            type="button"
            onClick={() => setVerificationCode(verificationHint)}
            className="font-label text-label-md text-light-primary hover:underline"
          >
            Auto-fill
          </button>
        </div>
      )}

      <div className="flex flex-col gap-gutter-xs">
        <label htmlFor="verify-code" className="font-label text-label-md text-light-on-surface">
          Verification code
        </label>
        <input
          id="verify-code"
          type="text"
          required
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value)}
          placeholder="6-digit code"
          className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md focus:border-light-primary focus:outline-none"
        />
      </div>

      {feedback && <p className="font-body text-body-sm text-light-secondary">{feedback}</p>}
      {(localErr || errorMsg) && (
        <p className="font-body text-body-sm text-light-error">{localErr || errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
      >
        {submitting ? 'Verifying...' : 'Verify email & enter workspace'}
      </button>

      <div className="flex items-center justify-between text-label-md font-label">
        <button type="button" onClick={onResend} className="text-light-primary hover:underline">
          Resend code
        </button>
        <button type="button" onClick={onSkipToHome} className="text-light-on-surface-variant hover:underline">
          Browse read-only first
        </button>
      </div>
    </form>
  );
};
