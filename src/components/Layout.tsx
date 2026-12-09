import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { BrandMark } from './BrandMark.tsx';
import { PushSubscribeControl } from './PushSubscribeControl.tsx';

const PRIMARY_NAV = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about-pastor/' },
  { label: 'Ministry', to: '/ministry/' },
  { label: 'Messages', to: '/messages/' },
  { label: 'Gallery', to: '/gallery/' },
];

const MORE_NAV = [
  { label: 'Daily Updates', to: '/updates/' },
  { label: 'Events', to: '/events/' },
  { label: 'Help & Service', to: '/help/' },
  { label: 'Contact', to: '/contact/' },
  { label: 'Privacy Policy', to: '/privacy-policy/' },
];

const ALL_PUBLIC_PAGES = [
  { label: 'Home', to: '/' },
  { label: 'About Pastor', to: '/about-pastor/' },
  { label: 'Ministry', to: '/ministry/' },
  { label: 'Messages & Videos', to: '/messages/' },
  { label: 'Photo Gallery', to: '/gallery/' },
  { label: 'Daily Updates', to: '/updates/' },
  { label: 'Events', to: '/events/' },
  { label: 'Help & Community Service', to: '/help/' },
  { label: 'Prayer Request', to: '/prayer-request/' },
  { label: 'Invite Pastor', to: '/invite-pastor/' },
  { label: 'Contact', to: '/contact/' },
  { label: 'Privacy Policy', to: '/privacy-policy/' },
];

function isRouteActive(currentPath: string, target: string): boolean {
  const normCurrent = currentPath === '/' ? '/' : currentPath.endsWith('/') ? currentPath : `${currentPath}/`;
  if (target === '/') return normCurrent === '/';
  return normCurrent === target || normCurrent.startsWith(target);
}

export function Layout({ children }: { children: ReactNode }) {
  const { settings } = useSite();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const isMoreActive = MORE_NAV.some((item) => isRouteActive(location.pathname, item.to));

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F2] text-[#142240]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#091D50] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-[#F8F7F2]"
      >
        Skip to main content
      </a>

      {/* Single-row, 3-zone institutional top bar (<= 72px tall for mobile sticky cap) */}
      <header className="sticky top-0 z-40 border-b border-[#DEDAD0] bg-[#F8F7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Exact brand wordmark / uploaded logo */}
          <Link
            to="/"
            aria-label={`${settings.brand_name} — Home`}
            className="inline-flex min-h-[40px] items-center whitespace-nowrap shrink-0"
          >
            <BrandMark
              brandName={settings.brand_name}
              logoUrl={settings.logo_url}
              logoAlt={settings.logo_alt}
              useUploadedLogo={settings.use_uploaded_logo}
              compact
            />
          </Link>

          {/* Zone 2: Desktop horizontal navigation (single-line, zero wrapping) */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex lg:items-center lg:gap-5 xl:gap-6"
          >
            {PRIMARY_NAV.map((item) => {
              const active = isRouteActive(location.pathname, item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#091D50] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D6A83D]'
                      : 'text-[#334155] hover:text-[#091D50]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {/* More pages dropdown for remaining public pages (keeps header calm and single-row) */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isMoreActive
                    ? 'text-[#091D50] underline decoration-[#D6A83D] decoration-2 underline-offset-[10px]'
                    : 'text-[#334155] hover:text-[#091D50]'
                }`}
              >
                <span>Pages</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 border border-[#DEDAD0] bg-white py-1.5 shadow-sm"
                >
                  {MORE_NAV.map((item) => {
                    const active = isRouteActive(location.pathname, item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        aria-current={active ? 'page' : undefined}
                        className={`block px-4 py-2.5 text-sm transition-colors ${
                          active
                            ? 'bg-[#E8F2FF] font-semibold text-[#091D50]'
                            : 'text-[#142240] hover:bg-[#F8F7F2] hover:text-[#091D50]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <div className="my-1 border-t border-[#ECE9E0]" />
                  <Link
                    to="/prayer-request/"
                    role="menuitem"
                    className="block px-4 py-2.5 text-sm text-[#142240] hover:bg-[#F8F7F2] hover:text-[#091D50]"
                  >
                    Prayer Request
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Clear action zone (desktop) & Hamburger button (mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/prayer-request/"
              aria-current={isRouteActive(location.pathname, '/prayer-request/') ? 'page' : undefined}
              className={`hidden xl:inline-flex items-center py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isRouteActive(location.pathname, '/prayer-request/')
                  ? 'text-[#091D50] underline decoration-[#D6A83D] decoration-2 underline-offset-4'
                  : 'text-[#091D50] hover:text-[#8A6614]'
              }`}
            >
              Prayer Request
            </Link>
            <Link
              to="/invite-pastor/"
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center bg-[#091D50] px-4 py-2 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70] whitespace-nowrap shrink-0"
            >
              Invite Pastor
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 items-center justify-center border border-[#DEDAD0] bg-white text-[#091D50] transition-colors hover:bg-[#E8F2FF] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Accessible Mobile Menu Drawer (All 12 public pages) */}
        {mobileOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[#DEDAD0] bg-white lg:hidden"
          >
            <div className="mx-auto max-w-7xl px-4 py-4">
              <div className="mb-4 grid grid-cols-2 gap-2.5">
                <Link
                  to="/prayer-request/"
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#091D50] px-3 py-2.5 text-center text-sm font-medium text-[#091D50] transition-colors hover:bg-[#E8F2FF]"
                >
                  Request Prayer
                </Link>
                <Link
                  to="/invite-pastor/"
                  className="inline-flex min-h-[44px] items-center justify-center bg-[#091D50] px-3 py-2.5 text-center text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#0F2B70]"
                >
                  Invite Pastor
                </Link>
              </div>
              <ul className="divide-y divide-[#ECE9E0] border-t border-[#ECE9E0]">
                {ALL_PUBLIC_PAGES.map((item) => {
                  const active = isRouteActive(location.pathname, item.to);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-[46px] items-center justify-between px-2 py-2.5 text-base transition-colors ${
                          active
                            ? 'bg-[#E8F2FF] font-semibold text-[#091D50]'
                            : 'text-[#142240] hover:bg-[#F8F7F2]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {active && (
                          <span className="text-xs font-medium text-[#8A6614]">Current</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[#1B316B] bg-[#091D50] text-[#F8F7F2]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Ministry identity */}
            <div className="lg:col-span-4">
              <Link to="/" className="inline-flex items-center">
                <BrandMark
                  brandName={settings.brand_name}
                  logoUrl={settings.logo_url}
                  logoAlt={settings.logo_alt}
                  useUploadedLogo={settings.use_uploaded_logo}
                  variant="light"
                />
              </Link>
              <p className="mt-4 text-sm font-medium text-[#D6A83D]">{settings.tagline}</p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#E8F2FF]/85">
                Independent Christian ministry led by Pastor Mushtaq Afzal Bhatti, based in{' '}
                {settings.base_city}. Visiting and serving churches, fellowships, and communities by
                invitation.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#E8F2FF]/70">
                Note: This ministry does not currently operate a permanent church building or fixed
                weekly church address.
              </p>
              <PushSubscribeControl />
            </div>

            {/* Explore links */}
            <div className="lg:col-span-3">
              <h2 className="font-sans text-xs font-semibold tracking-widest uppercase text-[#D6A83D]">
                Ministry Pages
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  { label: 'Home', to: '/' },
                  { label: 'About Pastor', to: '/about-pastor/' },
                  { label: 'Ministry', to: '/ministry/' },
                  { label: 'Messages & Videos', to: '/messages/' },
                  { label: 'Photo Gallery', to: '/gallery/' },
                  { label: 'Daily Updates', to: '/updates/' },
                ].map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-[#E8F2FF]/90 transition-colors hover:text-[#D6A83D]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connect links */}
            <div className="lg:col-span-2">
              <h2 className="font-sans text-xs font-semibold tracking-widest uppercase text-[#D6A83D]">
                Connect
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  { label: 'Events', to: '/events/' },
                  { label: 'Help & Service', to: '/help/' },
                  { label: 'Prayer Request', to: '/prayer-request/' },
                  { label: 'Invite Pastor', to: '/invite-pastor/' },
                  { label: 'Contact', to: '/contact/' },
                  { label: 'Privacy Policy', to: '/privacy-policy/' },
                ].map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-[#E8F2FF]/90 transition-colors hover:text-[#D6A83D]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Confirmed contact info */}
            <div className="lg:col-span-3">
              <h2 className="font-sans text-xs font-semibold tracking-widest uppercase text-[#D6A83D]">
                Contact Details
              </h2>
              <dl className="mt-4 space-y-3 text-sm text-[#E8F2FF]/90">
                <div>
                  <dt className="text-xs text-[#E8F2FF]/65">Ministry Leader</dt>
                  <dd className="mt-0.5 font-medium text-[#F8F7F2]">Pastor Mushtaq Afzal Bhatti</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#E8F2FF]/65">Base City</dt>
                  <dd className="mt-0.5">{settings.base_city}</dd>
                </div>
                {settings.phones.length > 0 && (
                  <div>
                    <dt className="text-xs text-[#E8F2FF]/65">Phone</dt>
                    <dd className="mt-1 space-y-1.5">
                      {settings.phones.map((phone) => (
                        <div key={phone.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <a
                            href={`tel:${phone.tel}`}
                            className="tabular-nums text-[#F8F7F2] transition-colors hover:text-[#D6A83D]"
                          >
                            {phone.display}
                          </a>
                          {phone.whatsapp_enabled && phone.whatsapp_number && (
                            <a
                              href={`https://wa.me/${phone.whatsapp_number}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-[#D6A83D] underline underline-offset-2 hover:text-[#F8F7F2]"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      ))}
                    </dd>
                  </div>
                )}
                {settings.verified_email && (
                  <div>
                    <dt className="text-xs text-[#E8F2FF]/65">Email</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`mailto:${settings.verified_email}`}
                        className="break-all text-[#F8F7F2] transition-colors hover:text-[#D6A83D]"
                      >
                        {settings.verified_email}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-[#E8F2FF]/15 pt-6 text-xs text-[#E8F2FF]/70 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {settings.brand_name}. {settings.base_city}.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to="/privacy-policy/" className="hover:text-[#F8F7F2]">
                Privacy Policy
              </Link>
              <Link to="/admin/" className="hover:text-[#F8F7F2]">
                Admin Sign In
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
