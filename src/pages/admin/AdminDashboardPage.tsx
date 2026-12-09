import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  ExternalLink,
  FileText,
  HandHeart,
  HeartHandshake,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Palette,
  Phone,
  Send,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { BrandMark } from '../../components/BrandMark.tsx';
import { PageMeta } from '../../components/PageMeta.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSite } from '../../context/SiteContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import type { AdminOverviewStats } from '../../shared/types.ts';
import { AdminAuthScreen } from './AdminAuthScreen.tsx';
import {
  EventsAdminPanel,
  HelpAdminPanel,
  MessagesAdminPanel,
  PhotosAdminPanel,
  UpdatesAdminPanel,
} from './AdminContentPanels.tsx';
import {
  ContactMessagesPanel,
  InvitationsPanel,
  PrayerRequestsPanel,
} from './AdminInboxPanels.tsx';
import {
  BiographyAdminPanel,
  BrandingAdminPanel,
  ContactSettingsAdminPanel,
  NotificationsAdminPanel,
  SecurityAdminPanel,
} from './AdminSettingsPanels.tsx';

type SectionId =
  | 'overview'
  | 'messages'
  | 'photos'
  | 'updates'
  | 'events'
  | 'prayer'
  | 'invitations'
  | 'contact-inbox'
  | 'help'
  | 'biography'
  | 'contact-settings'
  | 'branding'
  | 'notifications'
  | 'security';

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  group: 'Content' | 'Private Inbox' | 'Settings';
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', group: 'Content', icon: LayoutDashboard },
  { id: 'messages', label: 'Messages & Videos', group: 'Content', icon: Video },
  { id: 'photos', label: 'Photos', group: 'Content', icon: ImageIcon },
  { id: 'updates', label: 'Daily Updates', group: 'Content', icon: FileText },
  { id: 'events', label: 'Events', group: 'Content', icon: Calendar },
  { id: 'help', label: 'Help / Service Updates', group: 'Content', icon: HandHeart },
  { id: 'prayer', label: 'Prayer Requests', group: 'Private Inbox', icon: HeartHandshake },
  { id: 'invitations', label: 'Invitations', group: 'Private Inbox', icon: Send },
  { id: 'contact-inbox', label: 'Contact Messages', group: 'Private Inbox', icon: Mail },
  { id: 'biography', label: 'Pastor Biography', group: 'Settings', icon: UserCheck },
  { id: 'contact-settings', label: 'Contact Settings', group: 'Settings', icon: Phone },
  { id: 'branding', label: 'Branding / Logo', group: 'Settings', icon: Palette },
  { id: 'notifications', label: 'Notification Settings', group: 'Settings', icon: Bell },
  { id: 'security', label: 'Account Security', group: 'Settings', icon: Lock },
];

export function AdminDashboardPage() {
  const { settings } = useSite();
  const { status, loading: authLoading, logout } = useAuth();
  const [active, setActive] = useState<SectionId>('overview');
  const [openNewKey, setOpenNewKey] = useState<number>(0);
  const [startNew, setStartNew] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);

  const loadStats = useCallback(async () => {
    if (!status.authenticated) return;
    try {
      const data = await apiRequest<AdminOverviewStats>('/api/admin/overview', { auth: true });
      setStats(data);
    } catch {
      // Handled gracefully
    }
  }, [status.authenticated]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2] text-sm text-[#4A5568]">
        Checking authentication...
      </div>
    );
  }

  if (!status.authenticated) {
    return <AdminAuthScreen />;
  }

  function jumpTo(section: SectionId, withNewForm = false) {
    setActive(section);
    setStartNew(withNewForm);
    setOpenNewKey((k) => k + 1);
    setDrawerOpen(false);
    window.scrollTo(0, 0);
  }

  function badgeCount(id: SectionId): number {
    if (!stats) return 0;
    if (id === 'prayer') return stats.new_prayer_requests;
    if (id === 'invitations') return stats.new_invitations;
    if (id === 'contact-inbox') return stats.new_contact_messages;
    if (id === 'help') return stats.new_help_inquiries;
    return 0;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#091D50] text-[#F8F7F2]">
      <div className="border-b border-[#E8F2FF]/15 px-5 py-5">
        <BrandMark brandName={settings.brand_name} variant="light" compact />
        <p className="mt-2 text-xs text-[#D6A83D]">Admin · {status.username}</p>
      </div>

      <nav aria-label="Admin dashboard sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {(['Content', 'Private Inbox', 'Settings'] as const).map((group) => (
          <div key={group}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-widest uppercase text-[#E8F2FF]/55">
              {group}
            </p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = active === item.id;
                const count = badgeCount(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(item.id, false)}
                      className={`flex min-h-[42px] w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-[#D6A83D] font-semibold text-[#091D50]'
                          : 'text-[#E8F2FF]/90 hover:bg-[#122966] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count > 0 && (
                        <span
                          className={`ml-2 text-xs font-bold tabular-nums ${
                            isActive ? 'text-[#091D50]' : 'text-[#D6A83D]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1.5 border-t border-[#E8F2FF]/15 p-3">
        <Link
          to="/"
          className="flex min-h-[40px] w-full items-center gap-2 px-3 py-2 text-xs font-medium text-[#E8F2FF]/85 hover:bg-[#122966] hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>View Public Website</span>
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex min-h-[40px] w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#E8F2FF]/85 hover:bg-red-900/50 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7F2] text-[#142240]">
      <PageMeta
        title="Admin Dashboard — JUGNOO A RAY OF HOPE"
        description="Private administration dashboard for JUGNOO A RAY OF HOPE."
        canonicalPath="/admin/"
        noIndex
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <div className="relative flex w-72 max-w-[85vw] flex-col">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-3 top-4 z-10 inline-flex h-9 w-9 items-center justify-center border border-[#E8F2FF]/30 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#DEDAD0] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="inline-flex h-10 w-10 items-center justify-center border border-[#DEDAD0] text-[#091D50]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="truncate px-2 font-serif text-base font-bold text-[#091D50]">
            JUGNOO Admin
          </span>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sign out"
            className="inline-flex h-10 items-center px-2.5 text-xs font-medium text-[#091D50] hover:text-red-800"
          >
            Sign Out
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {active === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DEDAD0] pb-5">
                <div>
                  <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">
                    {settings.brand_name}
                  </p>
                  <h1 className="mt-1 font-serif text-3xl font-semibold text-[#091D50] sm:text-4xl">
                    Dashboard Overview
                  </h1>
                  <p className="mt-1 text-sm text-[#4A5568]">
                    Signed in as <strong className="text-[#091D50]">{status.username}</strong>
                  </p>
                </div>
                <Link
                  to="/"
                  className="inline-flex min-h-[42px] items-center gap-2 border border-[#091D50] bg-white px-4 text-xs font-medium text-[#091D50] hover:bg-[#E8F2FF]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Public Site</span>
                </Link>
              </div>

              {/* Mobile-Friendly Quick Action Shortcuts */}
              <div>
                <h2 className="mb-3 text-xs font-semibold tracking-widest uppercase text-[#4A5568]">
                  Quick Shortcuts
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => jumpTo('messages', true)}
                    className="min-h-[48px] bg-[#091D50] px-4 py-3 text-left text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
                  >
                    + Add Video Message
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('photos', true)}
                    className="min-h-[48px] bg-[#091D50] px-4 py-3 text-left text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
                  >
                    + Add Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('updates', true)}
                    className="min-h-[48px] bg-[#091D50] px-4 py-3 text-left text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
                  >
                    + Publish Daily Update
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('events', true)}
                    className="min-h-[48px] bg-[#091D50] px-4 py-3 text-left text-sm font-medium text-[#F8F7F2] hover:bg-[#0F2B70]"
                  >
                    + Add Event
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('prayer')}
                    className="min-h-[48px] border border-[#091D50] bg-white px-4 py-3 text-left text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF]"
                  >
                    View Prayer Requests
                    {stats && stats.new_prayer_requests > 0
                      ? ` (${stats.new_prayer_requests} new)`
                      : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('invitations')}
                    className="min-h-[48px] border border-[#091D50] bg-white px-4 py-3 text-left text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF]"
                  >
                    View Invitations
                    {stats && stats.new_invitations > 0 ? ` (${stats.new_invitations} new)` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('contact-inbox')}
                    className="min-h-[48px] border border-[#091D50] bg-white px-4 py-3 text-left text-sm font-medium text-[#091D50] hover:bg-[#E8F2FF]"
                  >
                    View Contact Messages
                    {stats && stats.new_contact_messages > 0
                      ? ` (${stats.new_contact_messages} new)`
                      : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo('contact-settings')}
                    className="min-h-[48px] border border-[#DEDAD0] bg-white px-4 py-3 text-left text-sm font-medium text-[#142240] hover:border-[#091D50]"
                  >
                    Verify Phone / Email
                  </button>
                </div>
              </div>

              {/* Clean Tabular Metrics */}
              {stats && (
                <div>
                  <h2 className="mb-3 text-xs font-semibold tracking-widest uppercase text-[#4A5568]">
                    Ministry Summary
                  </h2>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      {
                        label: 'Published Messages',
                        val: stats.published_messages,
                        sub: `${stats.draft_messages} draft`,
                      },
                      {
                        label: 'Published Photos',
                        val: stats.published_photos,
                        sub: `${stats.draft_photos} draft`,
                      },
                      {
                        label: 'Daily Updates',
                        val: stats.published_updates,
                        sub: `${stats.draft_updates} draft`,
                      },
                      {
                        label: 'Upcoming Events',
                        val: stats.upcoming_events,
                        sub: `${stats.total_events} total`,
                      },
                      {
                        label: 'Prayer Requests',
                        val: stats.total_prayer_requests,
                        sub: `${stats.new_prayer_requests} new`,
                      },
                      {
                        label: 'Invitations',
                        val: stats.total_invitations,
                        sub: `${stats.new_invitations} new`,
                      },
                      {
                        label: 'Contact Messages',
                        val: stats.total_contact_messages,
                        sub: `${stats.new_contact_messages} new`,
                      },
                      {
                        label: 'Help Inquiries',
                        val: stats.total_help_inquiries,
                        sub: `${stats.new_help_inquiries} new`,
                      },
                    ].map((card) => (
                      <div key={card.label} className="border border-[#DEDAD0] bg-white p-5">
                        <p className="text-xs text-[#4A5568]">{card.label}</p>
                        <p className="mt-1.5 font-serif text-4xl font-semibold tabular-nums text-[#091D50]">
                          {card.val}
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-[#8A6614]">{card.sub}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Honest Verification Checklist */}
              <div className="border border-[#DEDAD0] bg-[#E8F2FF]/60 p-6 text-sm text-[#334155]">
                <h2 className="font-serif text-2xl font-semibold text-[#091D50]">
                  First-Time Checklist
                </h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5">
                  <li>
                    Review <strong>Contact Settings</strong> to verify Phone Number 2 (
                    <code>03334738491</code> vs <code>+92 333 4782491</code>), enable WhatsApp
                    buttons only on confirmed numbers, and enter your verified email address.
                  </li>
                  <li>
                    Review <strong>Pastor Biography</strong> to add your exact degree details when
                    ready (hidden by default until approved).
                  </li>
                  <li>
                    For production Google Cloud Run hosting, connect persistent database &amp;
                    Google Cloud Storage so uploaded photos remain permanent across container
                    restarts (currently{' '}
                    <strong>
                      {stats?.persistent_media_storage
                        ? 'persistent media enabled'
                        : 'local server storage'}
                    </strong>
                    ).
                  </li>
                </ul>
              </div>
            </div>
          )}

          {active === 'messages' && (
            <MessagesAdminPanel
              key={`msg-${openNewKey}`}
              onMutated={() => void loadStats()}
              persistentMedia={stats?.persistent_media_storage}
              startOpenNew={startNew}
            />
          )}
          {active === 'photos' && (
            <PhotosAdminPanel
              key={`pho-${openNewKey}`}
              onMutated={() => void loadStats()}
              startOpenNew={startNew}
            />
          )}
          {active === 'updates' && (
            <UpdatesAdminPanel
              key={`upd-${openNewKey}`}
              onMutated={() => void loadStats()}
              startOpenNew={startNew}
            />
          )}
          {active === 'events' && (
            <EventsAdminPanel
              key={`evt-${openNewKey}`}
              onMutated={() => void loadStats()}
              startOpenNew={startNew}
            />
          )}
          {active === 'help' && <HelpAdminPanel onMutated={() => void loadStats()} />}
          {active === 'prayer' && <PrayerRequestsPanel onMutated={() => void loadStats()} />}
          {active === 'invitations' && <InvitationsPanel onMutated={() => void loadStats()} />}
          {active === 'contact-inbox' && (
            <ContactMessagesPanel onMutated={() => void loadStats()} />
          )}
          {active === 'biography' && <BiographyAdminPanel />}
          {active === 'contact-settings' && <ContactSettingsAdminPanel />}
          {active === 'branding' && <BrandingAdminPanel />}
          {active === 'notifications' && <NotificationsAdminPanel />}
          {active === 'security' && <SecurityAdminPanel />}
        </main>
      </div>
    </div>
  );
}
