import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bell,
  Compass,
  DatabaseBackup,
  FileCode2,
  FileText,
  Globe,
  Image,
  Inbox,
  LayoutDashboard,
  Layers,
  LayoutTemplate,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Palette,
  Phone,
  Plug,
  Scale,
  Search,
  Settings,
  Share2,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type { AdminSectionKey } from '../shared/cmsTypes';
import { TelcaLogo } from '../components/TelcaLogo';
import { auth } from '../lib/firebase';
import { ensureAdminDocInFirestore } from '../lib/firestoreDataset';
import {
  adminFetch,
  setAdminToken,
  setAdminUnauthorizedHandler,
} from './adminApi';
import { AdminAuthView } from './AdminAuthView';
import type { ToastMessage } from './AdminUi';
import { AnalyticsModule, PerformanceInsightsModule } from './modules/AnalyticsInsightsModules';
import {
  ContactInfoModule,
  MediaLibraryModule,
  WebsiteUsersModule,
} from './modules/ContactMediaUsersModules';
import { DashboardOverviewModule } from './modules/DashboardOverviewModule';
import { FormManagementModule } from './modules/FormManagementModule';
import { InquiriesCrmModule } from './modules/InquiriesCrmModule';
import {
  PoliciesLegalModule,
  SeoManagementModule,
  SocialMediaModule,
} from './modules/SeoPoliciesSocialModules';
import {
  ActivityLogsModule,
  AdminSecurityModule,
  BackupRestoreModule,
  GeneralSettingsModule,
  IntegrationsModule,
  NotificationsModule,
} from './modules/SystemOpsModules';
import {
  WebsiteDesignModule,
  WebsiteHeaderFooterModule,
  WebsiteNavigationModule,
  WebsitePagesModule,
  WebsiteSectionsModule,
} from './modules/WebsiteManagementModules';

interface NavGroupItem {
  key: AdminSectionKey;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
}

const SIDEBAR_ITEMS: NavGroupItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { key: 'website-pages', label: 'Pages', icon: FileText, group: 'Website Management' },
  { key: 'website-sections', label: 'Sections & Hero', icon: Layers, group: 'Website Management' },
  { key: 'website-navigation', label: 'Navigation', icon: Compass, group: 'Website Management' },
  { key: 'website-header-footer', label: 'Header & Footer', icon: LayoutTemplate, group: 'Website Management' },
  { key: 'website-design', label: 'Design Settings', icon: Palette, group: 'Website Management' },
  { key: 'inquiries', label: 'Inquiries & Leads CRM', icon: Inbox, group: 'Growth & CRM' },
  { key: 'forms', label: 'Form Management', icon: FileCode2, group: 'Growth & CRM' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Intelligence' },
  { key: 'insights', label: 'Performance Insights', icon: Lightbulb, group: 'Intelligence' },
  { key: 'seo', label: 'SEO Management', icon: Globe, group: 'Content & Compliance' },
  { key: 'policies', label: 'Policies & Legal', icon: Scale, group: 'Content & Compliance' },
  { key: 'social', label: 'Social Media', icon: Share2, group: 'Content & Compliance' },
  { key: 'contact', label: 'Contact Information', icon: Phone, group: 'Content & Compliance' },
  { key: 'media', label: 'Media Library', icon: Image, group: 'Assets & Users' },
  { key: 'users', label: 'Website Users', icon: Users, group: 'Assets & Users' },
  { key: 'integrations', label: 'Integrations', icon: Plug, group: 'Operations' },
  { key: 'notifications', label: 'Notifications', icon: Bell, group: 'Operations' },
  { key: 'backups', label: 'Backup & Restore', icon: DatabaseBackup, group: 'Operations' },
  { key: 'activity-logs', label: 'Activity Logs', icon: Activity, group: 'Operations' },
  { key: 'security', label: 'Admin Security', icon: Shield, group: 'Operations' },
  { key: 'settings', label: 'General Settings', icon: Settings, group: 'Operations' },
];

export default function AdminApp({
  onBackPublic,
  onSiteUpdated,
}: {
  onBackPublic: () => void;
  onSiteUpdated: () => void;
}) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [autoAuthError, setAutoAuthError] = useState('');
  const [authStatus, setAuthStatus] = useState<{
    setupRequired: boolean;
    ownerEmailHint?: string;
    totpEnabled: boolean;
    googleSignInSupported: boolean;
  }>({
    setupRequired: false,
    totpEnabled: false,
    googleSignInSupported: true,
  });

  const [activeSection, setActiveSection] = useState<AdminSectionKey>('dashboard');
  const [inquiryFormFilter, setInquiryFormFilter] = useState<string | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminDark, setAdminDark] = useState(true);
  const [quickFilter, setQuickFilter] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const checkAuth = async (skipGoogleAutoExchange = false) => {
    setAuthLoading(true);
    setAutoAuthError('');
    try {
      const st = await adminFetch<{
        setupRequired: boolean;
        authenticated: boolean;
        adminEmail?: string;
        ownerEmailHint?: string;
        totpEnabled: boolean;
        googleSignInSupported: boolean;
      }>('/api/admin/auth/status');
      setAuthStatus({
        setupRequired: st.setupRequired,
        ownerEmailHint: st.ownerEmailHint,
        totpEnabled: st.totpEnabled,
        googleSignInSupported: st.googleSignInSupported,
      });

      if (st.authenticated) {
        setAuthenticated(true);
        setAdminEmail(st.adminEmail || '');
        return;
      }

      if (!skipGoogleAutoExchange && st.googleSignInSupported) {
        try {
          if (typeof auth.authStateReady === 'function') {
            await Promise.race([
              auth.authStateReady(),
              new Promise((resolve) => setTimeout(resolve, 1500)),
            ]);
          }
          const fbUser = auth.currentUser;
          if (fbUser) {
            const idToken = await fbUser.getIdToken();
            const gRes = await adminFetch<{
              authenticated: boolean;
              token: string;
              email: string;
            }>('/api/admin/auth/google', {
              method: 'POST',
              body: JSON.stringify({ idToken }),
            });
            if (gRes.authenticated && gRes.token) {
              setAdminToken(gRes.token);
              await ensureAdminDocInFirestore().catch(() => {});
              setAuthenticated(true);
              setAdminEmail(gRes.email);
              return;
            }
          }
        } catch (err) {
          setAutoAuthError(
            err instanceof Error
              ? err.message
              : 'Signed-in Google account is not authorized for Super Admin access.'
          );
        }
      }

      setAuthenticated(false);
      setAdminEmail('');
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    setAdminUnauthorizedHandler((expired) => {
      setAdminToken(null);
      setAuthenticated(false);
      setExpiredNotice(Boolean(expired));
      checkAuth(true);
    });
    checkAuth(false);
    return () => setAdminUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    adminFetch<{ items: Array<{ isRead: boolean }> }>('/api/admin/notifications')
      .then((res) => setUnreadCount(res.items.filter((i) => !i.isRead).length))
      .catch(() => {});
  }, [authenticated, activeSection]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D0E10] text-xs font-mono-num text-[#9C978E]">
        Verifying Telca Super Admin session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AdminAuthView
        status={authStatus}
        expiredNotice={expiredNotice}
        initialError={autoAuthError}
        onBackPublic={onBackPublic}
        onAuthenticated={(email) => {
          setExpiredNotice(false);
          setAutoAuthError('');
          setAuthenticated(true);
          setAdminEmail(email);
        }}
      />
    );
  }

  const handleLogout = async () => {
    await adminFetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => {});
    setAdminToken(null);
    setAuthenticated(false);
    checkAuth(true);
  };

  const filteredSidebar = quickFilter.trim()
    ? SIDEBAR_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(quickFilter.trim().toLowerCase())
      )
    : SIDEBAR_ITEMS;

  const groups = Array.from(new Set(filteredSidebar.map((i) => i.group)));

  const renderModule = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardOverviewModule onJumpSection={(sec) => setActiveSection(sec)} />;
      case 'website-pages':
        return <WebsitePagesModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'website-sections':
        return <WebsiteSectionsModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'website-navigation':
        return <WebsiteNavigationModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'website-header-footer':
        return <WebsiteHeaderFooterModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'website-design':
        return <WebsiteDesignModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'inquiries':
        return <InquiriesCrmModule onToast={pushToast} initialFormFilter={inquiryFormFilter} />;
      case 'forms':
        return (
          <FormManagementModule
            onToast={pushToast}
            onPublishSuccess={onSiteUpdated}
            onViewFormSubmissions={(slug) => {
              setInquiryFormFilter(slug);
              setActiveSection('inquiries');
            }}
          />
        );
      case 'analytics':
        return <AnalyticsModule />;
      case 'insights':
        return <PerformanceInsightsModule />;
      case 'seo':
        return <SeoManagementModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'policies':
        return <PoliciesLegalModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'social':
        return <SocialMediaModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'contact':
        return <ContactInfoModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'media':
        return <MediaLibraryModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'users':
        return <WebsiteUsersModule onToast={pushToast} />;
      case 'integrations':
        return <IntegrationsModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'notifications':
        return (
          <NotificationsModule
            onToast={pushToast}
            onUnreadCountChange={setUnreadCount}
          />
        );
      case 'backups':
        return <BackupRestoreModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      case 'activity-logs':
        return <ActivityLogsModule />;
      case 'security':
        return (
          <AdminSecurityModule
            onToast={pushToast}
            onLoggedOut={() => {
              setAdminToken(null);
              setAuthenticated(false);
              checkAuth(true);
            }}
          />
        );
      case 'settings':
        return <GeneralSettingsModule onToast={pushToast} onPublishSuccess={onSiteUpdated} />;
      default:
        return null;
    }
  };

  return (
    <div className={adminDark ? 'dark' : ''}>
      <div className="flex min-h-screen bg-neutral-50 text-neutral-900 dark:bg-[#0D0E10] dark:text-[#F3EFE7]">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-neutral-200 bg-white transition-transform duration-200 dark:border-neutral-800 dark:bg-[#121417] lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-4 dark:border-neutral-800">
            <TelcaLogo tone={adminDark ? 'light' : 'dark'} />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-neutral-500 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 border-b border-neutral-200 dark:border-neutral-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Jump to module..."
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 pl-8 pr-2.5 py-1.5 text-xs dark:border-neutral-800 dark:bg-[#0D0E10]"
              />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
            {groups.map((grp) => (
              <div key={grp}>
                <p className="px-2.5 mb-1.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {grp}
                </p>
                <div className="space-y-0.5">
                  {filteredSidebar
                    .filter((i) => i.group === grp)
                    .map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            if (item.key !== 'inquiries') setInquiryFormFilter(undefined);
                            setActiveSection(item.key);
                            setSidebarOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#C8F35B] font-bold text-[#0D0E10]'
                              : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.key === 'notifications' && unreadCount > 0 && (
                            <span
                              className={`font-mono-num text-[10px] font-bold px-1.5 rounded ${
                                isActive
                                  ? 'bg-[#0D0E10] text-[#C8F35B]'
                                  : 'bg-lime-500/20 text-lime-600 dark:text-[#C8F35B]'
                              }`}
                            >
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-neutral-200 p-3 dark:border-neutral-800 space-y-2">
            <p className="truncate px-1 text-[11px] font-medium text-neutral-500">
              {adminEmail}
            </p>
            <button
              type="button"
              onClick={onBackPublic}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-2 text-xs font-semibold hover:border-lime-500 hover:text-lime-600 dark:border-neutral-800 dark:hover:text-[#C8F35B]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Go to Website</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 py-2 text-xs font-semibold hover:border-red-500 hover:text-red-500 dark:border-neutral-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur-sm dark:border-neutral-800 dark:bg-[#0D0E10]/95 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
                className="rounded-lg border border-neutral-200 p-2 dark:border-neutral-800 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <p className="font-mono-num text-xs font-semibold text-neutral-500">
                TELCA SUPER ADMIN
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSection('notifications')}
                aria-label="Notifications"
                className="relative rounded-lg border border-neutral-200 p-2 hover:border-lime-500 dark:border-neutral-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-[#C8F35B] px-1 font-mono-num text-[9px] font-bold text-[#0D0E10]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAdminDark((d) => !d)}
                aria-label="Toggle admin light or dark mode"
                className="rounded-lg border border-neutral-200 p-2 hover:border-lime-500 dark:border-neutral-800"
              >
                {adminDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={onBackPublic}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3 py-1.5 text-xs font-bold text-[#0D0E10] transition-colors hover:bg-[#d8fa7d]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>View Website</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {renderModule()}
          </main>
        </div>

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed right-4 bottom-4 z-[140] flex flex-col gap-2 max-w-sm">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl border px-4 py-3 text-xs font-semibold shadow-xl ${
                  t.type === 'error'
                    ? 'border-red-500/40 bg-red-950 text-red-100'
                    : t.type === 'info'
                    ? 'border-sky-500/40 bg-sky-950 text-sky-100'
                    : 'border-[#C8F35B]/50 bg-[#15171A] text-[#F3EFE7]'
                }`}
              >
                {t.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
