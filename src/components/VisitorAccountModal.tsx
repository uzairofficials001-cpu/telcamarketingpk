import { useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { AlertCircle, Loader2, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { syncVisitorToFirestore } from '../lib/firestoreDataset';

export interface PublicVisitorUser {
  id: string;
  email: string;
  fullName: string;
  businessName?: string;
  provider: string;
  isAdminOwner?: boolean;
}

function formatGoogleAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups or open the Super Admin Portal below.';
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Google popup is restricted on this preview domain. Agency owners can sign in with email & password directly in the Super Admin Portal below.';
  }
  return raw || 'Unable to sign in with Google.';
}

const DISMISS_KEY = 'telca_visitor_prompt_state';
const TOKEN_KEY = 'telca_visitor_token';
const TARGET_PROMPT_MS = 25_000;
const POST_COOKIE_BUFFER_MS = 2_200;

interface DismissState {
  dismissedAt: number;
  remindersShown: number;
}

export function VisitorAccountModal({
  isAdminRoute,
  googleAuthEnabled,
  externalOpen = false,
  initialTab = 'signin',
  cookieBannerPending = false,
  onExternalClose,
  onUserChange,
  onOpenStateChange,
  onOpenAdminPortal,
}: {
  isAdminRoute: boolean;
  googleAuthEnabled: boolean;
  externalOpen?: boolean;
  initialTab?: 'signin' | 'signup';
  cookieBannerPending?: boolean;
  onExternalClose?: () => void;
  onUserChange?: (user: PublicVisitorUser | null) => void;
  onOpenStateChange?: (open: boolean) => void;
  onOpenAdminPortal?: () => void;
}) {
  const [autoOpen, setAutoOpen] = useState(false);
  const [tab, setTab] = useState<'signup' | 'signin'>('signup');
  const [user, setUser] = useState<PublicVisitorUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const mountTimeRef = useRef<number>(Date.now());
  const sessionPromptTriggeredRef = useRef(false);

  const open = externalOpen || autoOpen;

  useEffect(() => {
    onOpenStateChange?.(open && !user && !isAdminRoute);
  }, [open, user, isAdminRoute, onOpenStateChange]);

  useEffect(() => {
    if (externalOpen) {
      setTab(initialTab);
      setError('');
    }
  }, [externalOpen, initialTab]);

  // Check existing visitor session on mount
  useEffect(() => {
    if (isAdminRoute) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    fetch('/api/public/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          onUserChange?.(data.user);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      })
      .catch(() => {});
  }, [isAdminRoute]);

  // Sequential polite trigger within 30s — strictly waits while Cookie Consent is active/pending so they never overlap
  useEffect(() => {
    if (isAdminRoute || user || externalOpen || sessionPromptTriggeredRef.current) return;
    if (cookieBannerPending) return;

    let state: DismissState = { dismissedAt: 0, remindersShown: 0 };
    try {
      const raw = localStorage.getItem(DISMISS_KEY);
      if (raw) state = JSON.parse(raw) as DismissState;
    } catch {
      // ignore
    }

    // Never re-show if already dismissed once and soft reminder already shown
    if (state.dismissedAt > 0 && state.remindersShown >= 1) return;

    // If dismissed within last 24 hours, wait until next visit after 24h for the single soft reminder
    if (state.dismissedAt > 0 && Date.now() - state.dismissedAt < 24 * 3600_000) return;

    const elapsed = Date.now() - mountTimeRef.current;
    const delayMs = Math.max(POST_COOKIE_BUFFER_MS, TARGET_PROMPT_MS - elapsed);

    const timer = window.setTimeout(() => {
      // Do not interrupt if another full-screen dialog is already open
      if (document.querySelector('[role="dialog"]')) return;
      sessionPromptTriggeredRef.current = true;
      setTab('signup');
      setAutoOpen(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isAdminRoute, user, externalOpen, cookieBannerPending]);

  const handleDismiss = () => {
    const wasAuto = autoOpen && !externalOpen;
    setAutoOpen(false);
    onExternalClose?.();
    if (wasAuto) {
      try {
        const raw = localStorage.getItem(DISMISS_KEY);
        const prev: DismissState = raw ? JSON.parse(raw) : { dismissedAt: 0, remindersShown: 0 };
        const next: DismissState = {
          dismissedAt: Date.now(),
          remindersShown: prev.dismissedAt > 0 ? prev.remindersShown + 1 : 0,
        };
        localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/public/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
      localStorage.setItem(TOKEN_KEY, data.token);
      await syncVisitorToFirestore({
        uid: cred.user.uid,
        displayName: cred.user.displayName || data.user.fullName || 'Telca Visitor',
        businessName: data.user.businessName || '',
        email: cred.user.email || data.user.email,
        provider: 'google',
      }).catch(() => {});
      setUser(data.user);
      onUserChange?.(data.user);
      setAutoOpen(false);
      onExternalClose?.();
    } catch (err) {
      await signOut(auth).catch(() => {});
      setError(formatGoogleAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint =
        tab === 'signup' ? '/api/public/auth/register' : '/api/public/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          tab === 'signup'
            ? { fullName, businessName, email, password }
            : { email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      onUserChange?.(data.user);
      setAutoOpen(false);
      onExternalClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue.');
    } finally {
      setLoading(false);
    }
  };

  if (!open || user || isAdminRoute) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitor-popup-title"
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/65 p-4 backdrop-blur-xs sm:items-center"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-[#2A2D32] bg-[#0D0E10] p-6 text-[#F3EFE7] shadow-2xl">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close optional account popup"
          className="absolute right-4 top-4 rounded-full border border-[#2A2D32] p-1.5 text-[#9C978E] hover:border-[#C8F35B] hover:text-[#F3EFE7]"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-mono-num text-[11px] font-semibold tracking-[0.16em] text-[#C8F35B]">
          OPTIONAL ACCOUNT · TELCA MARKETING
        </p>
        <h2 id="visitor-popup-title" className="mt-2 font-display text-2xl font-bold">
          Stay Connected with Telca
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#CFCAC0]">
          Would you like to create a free account or sign in to save your inquiry preferences? No pressure—feel free to continue browsing anytime.
        </p>

        {googleAuthEnabled && (
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-full bg-[#F3EFE7] px-4 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C8F35B] transition-colors disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.9-4.1 2.9-7 0-.7-.1-1.4-.2-2.1H12z" />
              <path fill="#34A853" d="M12 21c2.6 0 4.8-.9 6.4-2.4l-3.1-2.4c-.9.6-2 1-3.3 1-2.5 0-4.7-1.7-5.5-4H3.3v2.5C4.9 18.8 8.2 21 12 21z" />
              <path fill="#FBBC05" d="M6.5 13.2c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V6.9H3.3C2.6 8.3 2.2 9.8 2.2 11.3s.4 3 1.1 4.4l3.2-2.5z" />
              <path fill="#4285F4" d="M12 5.4c1.4 0 2.7.5 3.7 1.4l2.8-2.8C16.8 2.4 14.6 1.5 12 1.5 8.2 1.5 4.9 3.7 3.3 6.9l3.2 2.5c.8-2.3 3-4 5.5-4z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        )}

        <div className="my-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
              tab === 'signup'
                ? 'bg-[#C8F35B] text-[#0D0E10]'
                : 'border border-[#2A2D32] text-[#CFCAC0]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
              tab === 'signin'
                ? 'bg-[#C8F35B] text-[#0D0E10]'
                : 'border border-[#2A2D32] text-[#CFCAC0]'
            }`}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div className="mb-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {tab === 'signup' && (
            <>
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3 py-2.5 text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Business Name (Optional)"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3 py-2.5 text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              />
            </>
          )}
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3 py-2.5 text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3 py-2.5 text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#C8F35B] px-4 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#d8fa7d] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : tab === 'signup' ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span>{tab === 'signup' ? 'Create Account' : 'Sign In'}</span>
          </button>
        </form>

        <button
          type="button"
          onClick={handleDismiss}
          className="mt-3 w-full py-1.5 text-center text-xs text-[#9C978E] hover:text-[#F3EFE7]"
        >
          Maybe Later · Continue Browsing
        </button>

        {onOpenAdminPortal && (
          <div className="mt-3 border-t border-[#26292E] pt-3 text-center">
            <button
              type="button"
              onClick={() => {
                setAutoOpen(false);
                onExternalClose?.();
                onOpenAdminPortal();
              }}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#C9B99B] hover:text-[#C8F35B] transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Agency Owner? Open Super Admin Portal →</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
