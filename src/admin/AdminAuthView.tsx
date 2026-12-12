import { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ensureAdminDocInFirestore } from '../lib/firestoreDataset';
import { TelcaLogo } from '../components/TelcaLogo';
import { adminFetch, setAdminToken } from './adminApi';

interface AuthStatus {
  setupRequired: boolean;
  ownerEmailHint?: string;
  totpEnabled: boolean;
  googleSignInSupported: boolean;
}

function formatAdminGoogleError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups or use the Owner Email & Password form right here.';
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return 'Google sign-in popup was closed before finishing.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Google popup is not enabled for this preview hostname. Use the Owner Email & Password setup/login form right here—it works directly without popups.';
  }
  return raw || 'Google Sign-In failed or unauthorized.';
}

export function AdminAuthView({
  status,
  expiredNotice,
  initialError = '',
  onAuthenticated,
  onBackPublic,
}: {
  status: AuthStatus;
  expiredNotice: boolean;
  initialError?: string;
  onAuthenticated: (email: string) => void;
  onBackPublic: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'claim' | 'reset'>(
    status.setupRequired ? 'claim' : 'login'
  );
  const [email, setEmail] = useState(status.ownerEmailHint || 'telcamarketing@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(status.ownerEmailHint || 'telcamarketing@gmail.com');
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);

  // Reset states
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') || '';
  });
  const [newPassword, setNewPassword] = useState('');
  const [googleVerifiedIdToken, setGoogleVerifiedIdToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [info, setInfo] = useState('');

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 10) {
      setError('Please choose a password of at least 10 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await adminFetch<{ token: string; email: string }>('/api/admin/auth/claim', {
        method: 'POST',
        body: JSON.stringify({ email, password, recoveryEmail }),
      });
      setAdminToken(res.token);
      onAuthenticated(res.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete owner setup.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminFetch<{
        authenticated?: boolean;
        requires2FA?: boolean;
        token?: string;
        email?: string;
      }>('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, totpCode: requires2FA ? totpCode : undefined }),
      });
      if (res.requires2FA) {
        setRequires2FA(true);
        setLoading(false);
        return;
      }
      if (res.authenticated && res.token) {
        setAdminToken(res.token);
        onAuthenticated(res.email || email);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await adminFetch<{ authenticated: boolean; token: string; email: string }>(
        '/api/admin/auth/google',
        {
          method: 'POST',
          body: JSON.stringify({ idToken }),
        }
      );
      setAdminToken(res.token);
      await ensureAdminDocInFirestore().catch(() => {});
      onAuthenticated(res.email);
    } catch (err) {
      await signOut(auth).catch(() => {});
      setError(formatAdminGoogleError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await adminFetch<{ message: string }>('/api/admin/auth/reset-request', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyGoogleForReset = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      setGoogleVerifiedIdToken(idToken);
      setInfo(`Verified Google identity: ${cred.user.email}. Set your new admin password below.`);
    } catch (err) {
      setError(formatAdminGoogleError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters.');
      return;
    }
    setLoading(true);
    try {
      if (googleVerifiedIdToken) {
        await adminFetch('/api/admin/auth/reset-with-google', {
          method: 'POST',
          body: JSON.stringify({ idToken: googleVerifiedIdToken, newPassword }),
        });
      } else {
        await adminFetch('/api/admin/auth/reset-confirm', {
          method: 'POST',
          body: JSON.stringify({ token: resetToken, newPassword }),
        });
      }
      setInfo('Password updated successfully. You can now sign in.');
      setMode('login');
      setPassword('');
      setNewPassword('');
      setGoogleVerifiedIdToken('');
      setResetToken('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0E10] text-[#F3EFE7] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <TelcaLogo tone="light" />
        <button
          type="button"
          onClick={onBackPublic}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9C978E] hover:text-[#F3EFE7] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Public Website</span>
        </button>
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-2xl border border-[#26292E] bg-[#15171A] p-7 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-mono-num font-semibold tracking-wider text-[#C8F35B]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>RESTRICTED SUPER ADMIN PORTAL</span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold text-[#F3EFE7]">
          {mode === 'claim'
            ? 'Claim Super Admin Access'
            : mode === 'reset'
            ? 'Reset Super Admin Password'
            : 'Super Admin Sign In'}
        </h1>

        <p className="mt-1.5 text-xs leading-relaxed text-[#9C978E]">
          {mode === 'claim'
            ? 'First-time owner setup. Set a strong private password for the authorized owner email. This setup locks permanently once claimed.'
            : mode === 'reset'
            ? 'Verify ownership through your configured email delivery integration or verified owner Google Sign-In.'
            : 'Authorized Telca Marketing owner access only. All login attempts and active sessions are logged.'}
        </p>

        {expiredNotice && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Your previous session expired due to inactivity. Please sign in again.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/35 p-3 text-xs text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#C8F35B]/40 bg-[#C8F35B]/10 p-3 text-xs text-[#E5F7B0]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#C8F35B]" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {mode === 'claim' && (
          <div className="mt-6 space-y-5">
            {status.googleSignInSupported && (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#2E3238] bg-[#0D0E10] px-4 py-2.5 text-sm font-semibold text-[#F3EFE7] hover:border-[#C8F35B] transition-colors disabled:opacity-60"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.4-.2-2.1H12z" />
                    <path fill="#34A853" d="M12 21c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4H3.3v2.5C4.9 18.8 8.2 21 12 21z" />
                    <path fill="#FBBC05" d="M6.5 13.2c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V6.9H3.3C2.6 8.3 2.2 9.8 2.2 11.3s.4 3 1.1 4.4l3.2-2.5z" />
                    <path fill="#4285F4" d="M12 5.4c1.4 0 2.7.5 3.7 1.4l2.8-2.8C16.8 2.4 14.6 1.5 12 1.5 8.2 1.5 4.9 3.7 3.3 6.9l3.2 2.5c.8-2.3 3-4 5.5-4z" />
                  </svg>
                  <span>Continue with Google ({status.ownerEmailHint || 'Owner Only'})</span>
                </button>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[#26292E]" />
                  <span className="mx-3 text-[11px] text-[#7A756D]">OR SET OWNER PASSWORD</span>
                  <div className="flex-grow border-t border-[#26292E]" />
                </div>
              </>
            )}

            <form onSubmit={handleClaim} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                  Authorized Owner Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                  Create Super Admin Password (min 10 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                  Recovery Email
                </label>
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8F35B] px-4 py-2.5 text-sm font-bold text-[#0D0E10] hover:bg-[#d8fa7d] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                <span>Set Password &amp; Enter Admin Panel</span>
              </button>
            </form>
          </div>
        )}

        {mode === 'login' && (
          <div className="mt-6 space-y-5">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#7A756D]" aria-hidden="true" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@domain.com"
                    className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] pl-10 pr-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#CFCAC0]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfo('');
                      setMode('reset');
                    }}
                    className="text-xs text-[#C9B99B] hover:text-[#C8F35B]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#7A756D]" aria-hidden="true" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] pl-10 pr-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  />
                </div>
              </div>

              {requires2FA && (
                <div>
                  <label className="block text-xs font-medium text-[#C8F35B] mb-1.5">
                    6-Digit Authenticator Code (2FA)
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-[#C8F35B]" aria-hidden="true" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-[#C8F35B] bg-[#0D0E10] pl-10 pr-3.5 py-2.5 font-mono-num text-sm tracking-widest text-[#F3EFE7] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8F35B] px-4 py-2.5 text-sm font-bold text-[#0D0E10] hover:bg-[#d8fa7d] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{requires2FA ? 'Verify 2FA & Sign In' : 'Sign In'}</span>
              </button>
            </form>

            {status.googleSignInSupported && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#26292E]" />
                  <span className="mx-3 text-[11px] text-[#7A756D]">OR</span>
                  <div className="flex-grow border-t border-[#26292E]" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#2E3238] bg-[#0D0E10] px-4 py-2.5 text-sm font-semibold text-[#F3EFE7] hover:border-[#C9B99B] transition-colors disabled:opacity-60"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.4-.2-2.1H12z" />
                    <path fill="#34A853" d="M12 21c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4H3.3v2.5C4.9 18.8 8.2 21 12 21z" />
                    <path fill="#FBBC05" d="M6.5 13.2c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V6.9H3.3C2.6 8.3 2.2 9.8 2.2 11.3s.4 3 1.1 4.4l3.2-2.5z" />
                    <path fill="#4285F4" d="M12 5.4c1.4 0 2.7.5 3.7 1.4l2.8-2.8C16.8 2.4 14.6 1.5 12 1.5 8.2 1.5 4.9 3.7 3.3 6.9l3.2 2.5c.8-2.3 3-4 5.5-4z" />
                  </svg>
                  <span>Continue with Google (Owner Only)</span>
                </button>
              </>
            )}
          </div>
        )}

        {mode === 'reset' && (
          <div className="mt-6 space-y-5">
            {!googleVerifiedIdToken && !resetToken ? (
              <>
                <form onSubmit={handleResetRequest} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                      Admin or Recovery Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#2E3238] bg-[#0D0E10] px-4 py-2 text-xs font-semibold text-[#F3EFE7] hover:border-[#C8F35B]"
                  >
                    <span>Send Reset Link (via Configured Email Integration)</span>
                  </button>
                </form>

                {status.googleSignInSupported && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleVerifyGoogleForReset}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8F35B] px-4 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#d8fa7d]"
                  >
                    <span>Verify Ownership with Google &amp; Reset Password</span>
                  </button>
                )}
              </>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#CFCAC0] mb-1.5">
                    New Super Admin Password (min 10 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#2A2D32] bg-[#0D0E10] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8F35B] px-4 py-2.5 text-sm font-bold text-[#0D0E10]"
                >
                  <span>Update Password</span>
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setMode(status.setupRequired ? 'claim' : 'login');
                setError('');
                setInfo('');
              }}
              className="text-xs text-[#9C978E] hover:text-[#F3EFE7]"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-[#7A756D]">
        Telca Marketing Super Admin · Protected by server-side session &amp; role verification.
      </p>
    </div>
  );
}
