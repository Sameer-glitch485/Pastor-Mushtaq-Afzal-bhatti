import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark.tsx';
import { PageMeta } from '../../components/PageMeta.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSite } from '../../context/SiteContext.tsx';

export function AdminAuthScreen() {
  const { settings } = useSite();
  const { status, setupAdmin, login } = useAuth();

  const [username, setUsername] = useState(status.suggested_username || 'pastor.mushtaq.bhatti');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSetup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await setupAdmin(username, password, confirmPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete administrator setup.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F8F7F2] px-4 py-10 sm:px-6">
      <PageMeta
        title="Admin Sign In — JUGNOO A RAY OF HOPE"
        description="Private single-administrator portal for JUGNOO A RAY OF HOPE."
        canonicalPath="/admin/"
        noIndex
      />

      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center justify-center">
            <BrandMark
              brandName={settings.brand_name}
              logoUrl={settings.logo_url}
              logoAlt={settings.logo_alt}
              useUploadedLogo={settings.use_uploaded_logo}
            />
          </Link>
          <p className="mt-2 text-xs tracking-[0.14em] uppercase text-[#8A6614]">
            Private Administration Portal
          </p>
        </div>

        <div className="border border-[#DEDAD0] bg-white p-6 sm:p-8">
          {status.needs_setup ? (
            <>
              <div className="flex items-center gap-2.5 text-[#091D50]">
                <ShieldCheck className="h-5 w-5 text-[#8A6614]" aria-hidden="true" />
                <h1 className="font-serif text-3xl font-semibold">First-Time Admin Setup</h1>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5568]">
                No administrator password is hard-coded in this website. Create your single private
                administrator password below. Once saved, setup locks permanently and public
                registration stays disabled.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleSetup(e)} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="setup-user" className="block text-sm font-medium text-[#091D50]">
                    Administrator Username
                  </label>
                  <input
                    id="setup-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                  <p className="mt-1 text-xs text-[#64748B]">
                    Suggested: <code>pastor.mushtaq.bhatti</code>
                  </p>
                </div>

                <div>
                  <label htmlFor="setup-pass" className="block text-sm font-medium text-[#091D50]">
                    Create Strong Password
                  </label>
                  <input
                    id="setup-pass"
                    type="password"
                    required
                    minLength={10}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                  <p className="mt-1 text-xs text-[#64748B]">
                    Minimum 10 characters with uppercase, lowercase, and at least one number.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm"
                    className="block text-sm font-medium text-[#091D50]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    required
                    minLength={10}
                    maxLength={128}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-5 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60"
                >
                  {busy ? 'Creating Admin Account...' : 'Create Administrator Account'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 text-[#091D50]">
                <Lock className="h-5 w-5 text-[#8A6614]" aria-hidden="true" />
                <h1 className="font-serif text-3xl font-semibold">Administrator Sign In</h1>
              </div>
              <p className="mt-2 text-sm text-[#4A5568]">
                Authorized access only. Public registration is disabled.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 border border-red-300 bg-red-50 p-3.5 text-sm text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-user" className="block text-sm font-medium text-[#091D50]">
                    Username
                  </label>
                  <input
                    id="login-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="login-pass" className="block text-sm font-medium text-[#091D50]">
                    Password
                  </label>
                  <input
                    id="login-pass"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 block min-h-[44px] w-full border border-[#CFCAC0] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#142240] focus:border-[#091D50] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#091D50] px-5 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] disabled:opacity-60"
                >
                  {busy ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#091D50] hover:text-[#8A6614]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Public Website</span>
          </Link>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-[#64748B]">
        {settings.brand_name} · Single-Admin Secure Portal
      </p>
    </div>
  );
}
