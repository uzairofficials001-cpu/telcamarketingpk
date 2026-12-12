import { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  KeyRound,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import firebaseConfig from '../../../firebase-applet-config.json';
import { auth, googleProvider } from '../../lib/firebase';
import {
  ensureAdminDocInFirestore,
  isFirebaseAdminReady,
  syncCompanySettingsToFirestore,
  syncInquiriesToFirestore,
  syncPackagesDatasetToFirestore,
} from '../../lib/firestoreDataset';
import type { CompanySettings, CookieConsentSettings, InquiryRecord } from '../../shared/cmsTypes';
import { adminFetch, downloadAdminFile } from '../adminApi';
import { AdminPanelCard, ConfirmDialog } from '../AdminUi';

interface IntegrationItem {
  id: string;
  providerKey: string;
  displayName: string;
  enabled: boolean;
  publicConfig: Record<string, string>;
  hasSecret: boolean;
  secretMasked: string;
  status: string;
  lastSyncAt: string | null;
  lastError: string;
}

export function IntegrationsModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [hasKey, setHasKey] = useState(true);
  const [secretInputs, setSecretInputs] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await adminFetch<{ hasPersistentEncryptionKey: boolean; items: IntegrationItem[] }>(
      '/api/admin/integrations'
    );
    setHasKey(res.hasPersistentEncryptionKey);
    setItems(res.items);
  };

  useEffect(() => {
    load();
  }, []);

  const saveIntegration = async (item: IntegrationItem) => {
    try {
      await adminFetch(`/api/admin/integrations/${item.providerKey}`, {
        method: 'PUT',
        body: JSON.stringify({
          enabled: item.enabled,
          publicConfig: item.publicConfig,
          apiSecret: secretInputs[item.providerKey] || '',
        }),
      });
      setSecretInputs((prev) => ({ ...prev, [item.providerKey]: '' }));
      await load();
      onPublishSuccess();
      onToast('success', `Saved integration "${item.displayName}".`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
          Integrations &amp; Tracking Scripts
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Connect GA4, Google Tag Manager, Meta Pixel, Search Console verification, and notification webhooks. Secrets are encrypted at rest and masked after save.
        </p>
      </div>

      {!hasKey && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            SECRETS_ENCRYPTION_KEY environment variable is not set yet. A runtime fallback key is currently protecting stored tokens—set a persistent 32+ character SECRETS_ENCRYPTION_KEY in production so encrypted keys persist across restarts.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <AdminPanelCard
            key={item.id}
            title={item.displayName}
            subtitle={`Status: ${item.status}${item.lastSyncAt ? ` · Updated ${item.lastSyncAt.split('T')[0]}` : ''}`}
            action={
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x) =>
                        x.id === item.id ? { ...x, enabled: e.target.checked } : x
                      )
                    )
                  }
                  className="accent-lime-500"
                />
                <span>Enabled</span>
              </label>
            }
          >
            <div className="space-y-3 text-xs">
              {item.providerKey === 'ga4' && (
                <div>
                  <label className="block text-neutral-500 mb-1">GA4 Measurement ID (G-XXXX)</label>
                  <input
                    type="text"
                    value={item.publicConfig.measurementId || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, publicConfig: { ...x.publicConfig, measurementId: e.target.value } }
                            : x
                        )
                      )
                    }
                    placeholder="G-XXXXXXXXXX"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              {item.providerKey === 'gtm' && (
                <div>
                  <label className="block text-neutral-500 mb-1">GTM Container ID (GTM-XXXX)</label>
                  <input
                    type="text"
                    value={item.publicConfig.containerId || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, publicConfig: { ...x.publicConfig, containerId: e.target.value } }
                            : x
                        )
                      )
                    }
                    placeholder="GTM-XXXXXXX"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              {item.providerKey === 'meta_pixel' && (
                <div>
                  <label className="block text-neutral-500 mb-1">Meta Pixel ID</label>
                  <input
                    type="text"
                    value={item.publicConfig.pixelId || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, publicConfig: { ...x.publicConfig, pixelId: e.target.value } }
                            : x
                        )
                      )
                    }
                    placeholder="123456789012345"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              {item.providerKey === 'gsc' && (
                <div>
                  <label className="block text-neutral-500 mb-1">Search Console Verification Token</label>
                  <input
                    type="text"
                    value={item.publicConfig.verificationMeta || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? {
                                ...x,
                                publicConfig: { ...x.publicConfig, verificationMeta: e.target.value },
                              }
                            : x
                        )
                      )
                    }
                    placeholder="google-site-verification token"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              {item.providerKey === 'email_provider' && (
                <div>
                  <label className="block text-neutral-500 mb-1">Lead &amp; Reset Delivery HTTPS Webhook URL</label>
                  <input
                    type="url"
                    value={item.publicConfig.endpointUrl || ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, publicConfig: { ...x.publicConfig, endpointUrl: e.target.value } }
                            : x
                        )
                      )
                    }
                    placeholder="https://hooks.yourdomain.com/telca-email"
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              {['ga4', 'meta_pixel', 'email_provider'].includes(item.providerKey) && (
                <div>
                  <label className="block text-neutral-500 mb-1">
                    Encrypted API Key / Secret{' '}
                    {item.hasSecret ? `(Saved: ${item.secretMasked})` : '(Optional)'}
                  </label>
                  <input
                    type="password"
                    value={secretInputs[item.providerKey] || ''}
                    onChange={(e) =>
                      setSecretInputs((prev) => ({
                        ...prev,
                        [item.providerKey]: e.target.value,
                      }))
                    }
                    placeholder={item.hasSecret ? 'Enter new secret to replace...' : 'Enter secret token...'}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => saveIntegration(item)}
                className="rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
              >
                Save Integration
              </button>
            </div>
          </AdminPanelCard>
        ))}
      </div>
    </div>
  );
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  referenceId: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsModule({
  onToast,
  onUnreadCountChange,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onUnreadCountChange: (cnt: number) => void;
}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [prefs, setPrefs] = useState({ notifyOnInquiry: true, notifyEmail: '' });

  const load = async () => {
    const res = await adminFetch<{
      items: NotificationItem[];
      preferences: { notifyOnInquiry: boolean; notifyEmail: string };
    }>('/api/admin/notifications');
    setItems(res.items);
    setPrefs(res.preferences);
    onUnreadCountChange(res.items.filter((i) => !i.isRead).length);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Notifications &amp; Alert Settings
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Real-time alerts generated whenever a visitor submits a contact inquiry, free audit, consultation, or custom form.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await adminFetch('/api/admin/notifications/read-all', { method: 'POST' });
            await load();
            onToast('success', 'All notifications marked read.');
          }}
          className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
        >
          Mark All Read
        </button>
      </div>

      <AdminPanelCard title="Notification Delivery Preferences">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end text-xs">
          <label className="inline-flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={prefs.notifyOnInquiry}
              onChange={(e) => setPrefs({ ...prefs, notifyOnInquiry: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Create instant alert on new inquiry</span>
          </label>
          <div>
            <label className="block text-neutral-500 mb-1">Forward Alert Email (via Email Integration)</label>
            <input
              type="email"
              value={prefs.notifyEmail}
              onChange={(e) => setPrefs({ ...prefs, notifyEmail: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              await adminFetch('/api/admin/notifications/preferences', {
                method: 'PUT',
                body: JSON.stringify(prefs),
              });
              onToast('success', 'Notification preferences saved.');
            }}
            className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
          >
            Save Preferences
          </button>
        </div>
      </AdminPanelCard>

      <AdminPanelCard title="Recent Alerts">
        {items.length === 0 ? (
          <p className="py-10 text-center text-xs text-neutral-500">
            No notifications recorded yet.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {items.map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 ${
                  n.isRead
                    ? 'border-neutral-200 dark:border-neutral-800 opacity-75'
                    : 'border-lime-500/60 bg-lime-500/5'
                }`}
              >
                <div>
                  <p className="font-bold">
                    {n.title}{' '}
                    {n.referenceId && (
                      <span className="font-mono-num text-[11px] text-lime-600 dark:text-[#C8F35B]">
                        ({n.referenceId})
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">{n.message}</p>
                  <p className="mt-0.5 font-mono-num text-[10px] text-neutral-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/notifications/${n.id}/read`, { method: 'POST' });
                      await load();
                    }}
                    className="rounded border border-neutral-300 dark:border-neutral-700 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </AdminPanelCard>
    </div>
  );
}

interface BackupRow {
  id: string;
  label: string;
  backupType: string;
  sizeBytes: number;
  createdBy: string;
  createdAt: string;
}

export function BackupRestoreModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [label, setLabel] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<BackupRow | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firebaseSyncing, setFirebaseSyncing] = useState(false);
  const [lastSyncSummary, setLastSyncSummary] = useState('');

  const load = async () => {
    const rows = await adminFetch<BackupRow[]>('/api/admin/backups');
    setBackups(rows);
    setFirebaseReady(await isFirebaseAdminReady());
  };

  useEffect(() => {
    load();
  }, []);

  const handleConnectAndSyncFirestore = async () => {
    setFirebaseSyncing(true);
    try {
      let ready = await isFirebaseAdminReady();
      if (!ready) {
        await signInWithPopup(auth, googleProvider);
        ready = await ensureAdminDocInFirestore();
        setFirebaseReady(ready);
      }
      if (!ready) {
        onToast('error', 'Please sign in with an authorized Super Admin Google account.');
        return;
      }

      const [inqRes, siteRes] = await Promise.all([
        adminFetch<{ items: InquiryRecord[] }>('/api/admin/inquiries?archived=0&sort=date_desc'),
        fetch('/api/public/site').then((r) => r.json()),
      ]);

      const pkgCount = await syncPackagesDatasetToFirestore();
      if (siteRes?.company) {
        await syncCompanySettingsToFirestore(siteRes.company);
      }
      const inqCount = await syncInquiriesToFirestore(inqRes.items || []);

      const summary = `Synced ${pkgCount} packages, agency settings, and ${inqCount} inquiries to Firestore (${firebaseConfig.projectId}).`;
      setLastSyncSummary(summary);
      onToast('success', summary);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Firebase dataset sync failed.');
    } finally {
      setFirebaseSyncing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Backup &amp; Version Restore
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Snapshots are created automatically before publishing major changes, or manually anytime. Restore rolls back website content safely.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Snapshot label (optional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={async () => {
              await adminFetch('/api/admin/backups', {
                method: 'POST',
                body: JSON.stringify({ label }),
              });
              setLabel('');
              await load();
              onToast('success', 'Manual snapshot created.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Backup</span>
          </button>
        </div>
      </div>

      <AdminPanelCard
        title="Firebase Firestore Dataset"
        subtitle={`Project: ${firebaseConfig.projectId} · Database: ${firebaseConfig.firestoreDatabaseId}`}
        action={
          <button
            type="button"
            disabled={firebaseSyncing}
            onClick={handleConnectAndSyncFirestore}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10] disabled:opacity-60"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            <span>
              {firebaseSyncing
                ? 'Syncing Dataset...'
                : firebaseReady
                ? 'Sync Dataset to Firestore'
                : 'Sign In & Sync Firestore'}
            </span>
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600 dark:text-neutral-300">
          <Database className="h-4 w-4 text-lime-600 dark:text-[#C8F35B]" />
          <span>
            New inquiries, visitor accounts, pricing packages, and agency settings persist in Firebase Firestore collections (<code className="font-mono-num">inquiries</code>, <code className="font-mono-num">users</code>, <code className="font-mono-num">site_packages</code>, <code className="font-mono-num">site_settings</code>).
          </span>
        </div>
        {lastSyncSummary && (
          <p className="mt-2.5 text-xs font-medium text-lime-700 dark:text-[#C8F35B]">
            {lastSyncSummary}
          </p>
        )}
      </AdminPanelCard>

      <AdminPanelCard title="Saved Snapshots">
        {backups.length === 0 ? (
          <p className="py-10 text-center text-xs text-neutral-500">No snapshots recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500">
                  <th className="pb-2 pr-3">Label</th>
                  <th className="pb-2 pr-3">Type</th>
                  <th className="pb-2 pr-3">Size</th>
                  <th className="pb-2 pr-3">Created</th>
                  <th className="pb-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {backups.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 pr-3 font-semibold">{b.label}</td>
                    <td className="py-3 pr-3 font-mono-num text-[11px] text-neutral-500">
                      {b.backupType}
                    </td>
                    <td className="py-3 pr-3 font-mono-num text-[11px]">
                      {(b.sizeBytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 pr-3 font-mono-num text-[11px] text-neutral-500">
                      {new Date(b.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          downloadAdminFile(
                            `/api/admin/backups/${b.id}/download`,
                            `telca-backup-${b.id}.json`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-[11px]"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(b)}
                        className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Restore</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanelCard>

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="Restore Website Backup"
        message={`Restore website settings, sections, and social links from "${restoreTarget?.label}"? A safety snapshot of the current state will be saved automatically before restoring.`}
        confirmLabel="Confirm Restore"
        onCancel={() => setRestoreTarget(null)}
        onConfirm={async () => {
          if (!restoreTarget) return;
          await adminFetch(`/api/admin/backups/${restoreTarget.id}/restore`, { method: 'POST' });
          setRestoreTarget(null);
          await load();
          onPublishSuccess();
          onToast('success', 'Backup restored successfully.');
        }}
      />
    </div>
  );
}

interface ActivityLogRow {
  id: string;
  actorEmail: string;
  action: string;
  module: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export function ActivityLogsModule() {
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const rows = await adminFetch<ActivityLogRow[]>(`/api/admin/activity-logs${qs}`);
    setLogs(rows);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
          Admin Activity Audit Trail
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Chronological record of all administrative changes, publications, security events, and exports.
        </p>
      </div>

      <AdminPanelCard>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Filter activity logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
          >
            Filter
          </button>
        </form>
      </AdminPanelCard>

      <AdminPanelCard>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500">
                <th className="pb-2 pr-3">Timestamp</th>
                <th className="pb-2 pr-3">Module / Action</th>
                <th className="pb-2 pr-3">Summary</th>
                <th className="pb-2">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-3 font-mono-num text-[11px] text-neutral-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-mono-num text-[11px] font-semibold">
                    {l.module} · {l.action}
                  </td>
                  <td className="py-2.5 pr-3">{l.summary}</td>
                  <td className="py-2.5 font-mono-num text-[11px] text-neutral-500">
                    {l.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanelCard>
    </div>
  );
}

interface SecurityState {
  account: {
    email: string;
    recoveryEmail: string;
    passwordConfigured?: boolean;
    totpEnabled: boolean;
    inactivityMinutes: number;
  };
  sessions: Array<{
    id: string;
    authMethod: string;
    ipAddress: string;
    deviceLabel: string;
    createdAt: number;
    lastActiveAt: number;
    isCurrent: boolean;
  }>;
  loginEvents: Array<{
    id: string;
    email: string;
    method: string;
    status: string;
    ipAddress: string;
    deviceLabel: string;
    reason: string;
    createdAt: string;
  }>;
}

export function AdminSecurityModule({
  onToast,
  onLoggedOut,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onLoggedOut: () => void;
}) {
  const [sec, setSec] = useState<SecurityState | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [inactivityMinutes, setInactivityMinutes] = useState(30);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [disable2faPassword, setDisable2faPassword] = useState('');

  const load = async () => {
    const res = await adminFetch<SecurityState>('/api/admin/security');
    setSec(res);
    setNewEmail(res.account.email);
    setRecoveryEmail(res.account.recoveryEmail);
    setInactivityMinutes(res.account.inactivityMinutes);
  };

  useEffect(() => {
    load();
  }, []);

  if (!sec) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Super Admin Security &amp; Sessions
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Manage owner email, password, 2FA authenticator, inactivity lock timeout, and active sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await adminFetch('/api/admin/auth/logout-all', { method: 'POST' });
            onLoggedOut();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Log Out All Active Sessions</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs">
        <AdminPanelCard title={sec.account.passwordConfigured === false ? 'Set Admin Password' : 'Change Admin Password'}>
          <div className="space-y-3">
            {sec.account.passwordConfigured !== false && (
              <input
                type="password"
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
              />
            )}
            <input
              type="password"
              placeholder="New Password (min 10 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await adminFetch('/api/admin/security/password', {
                    method: 'PUT',
                    body: JSON.stringify({ currentPassword, newPassword }),
                  });
                  setCurrentPassword('');
                  setNewPassword('');
                  await load();
                  onToast('success', 'Admin password updated.');
                } catch (err) {
                  onToast('error', err instanceof Error ? err.message : 'Password update failed');
                }
              }}
              className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
            >
              {sec.account.passwordConfigured === false ? 'Set Password' : 'Update Password'}
            </button>
          </div>
        </AdminPanelCard>

        <AdminPanelCard title="Authorized Owner Email & Recovery Email">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Owner Email"
                className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
              />
              <input
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-36 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await adminFetch('/api/admin/security/email', {
                      method: 'PUT',
                      body: JSON.stringify({ newEmail, currentPassword: emailPassword }),
                    });
                    setEmailPassword('');
                    await load();
                    onToast('success', 'Owner email updated.');
                  } catch (err) {
                    onToast('error', err instanceof Error ? err.message : 'Update failed');
                  }
                }}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 font-semibold"
              >
                Save Email
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="Recovery Email"
                className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
              />
              <button
                type="button"
                onClick={async () => {
                  await adminFetch('/api/admin/security/recovery', {
                    method: 'PUT',
                    body: JSON.stringify({ recoveryEmail }),
                  });
                  await load();
                  onToast('success', 'Recovery email updated.');
                }}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 font-semibold"
              >
                Save Recovery
              </button>
            </div>
          </div>
        </AdminPanelCard>

        <AdminPanelCard
          title="Two-Factor Authentication (TOTP)"
          subtitle={
            sec.account.totpEnabled
              ? 'Enabled — authenticator code required at login'
              : 'Optional second-factor authenticator protection'
          }
        >
          {sec.account.totpEnabled ? (
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 font-semibold text-lime-600 dark:text-[#C8F35B]">
                <ShieldCheck className="h-4 w-4" />
                <span>2FA Protection Active</span>
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="Current password to disable"
                  value={disable2faPassword}
                  onChange={(e) => setDisable2faPassword(e.target.value)}
                  className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch('/api/admin/security/2fa/disable', {
                        method: 'POST',
                        body: JSON.stringify({ currentPassword: disable2faPassword }),
                      });
                      setDisable2faPassword('');
                      await load();
                      onToast('info', '2FA disabled.');
                    } catch (err) {
                      onToast('error', err instanceof Error ? err.message : 'Unable to disable');
                    }
                  }}
                  className="rounded-lg border border-red-500/40 px-3 py-2 font-semibold text-red-500"
                >
                  Disable 2FA
                </button>
              </div>
            </div>
          ) : totpSetup ? (
            <div className="space-y-3">
              <p className="text-neutral-500">
                Add this Base32 key in Google Authenticator / Authy / 1Password, then enter the 6-digit code:
              </p>
              <p className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0D0E10] p-2.5 font-mono-num font-bold tracking-wider select-all">
                {totpSetup.secret}
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={totpVerifyCode}
                  onChange={(e) => setTotpVerifyCode(e.target.value)}
                  className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminFetch('/api/admin/security/2fa/verify', {
                        method: 'POST',
                        body: JSON.stringify({ code: totpVerifyCode }),
                      });
                      setTotpSetup(null);
                      setTotpVerifyCode('');
                      await load();
                      onToast('success', 'Two-factor authentication enabled.');
                    } catch (err) {
                      onToast('error', err instanceof Error ? err.message : 'Verification failed');
                    }
                  }}
                  className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
                >
                  Verify &amp; Enable
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const res = await adminFetch<{ secret: string; otpauthUri: string }>(
                  '/api/admin/security/2fa/setup',
                  { method: 'POST' }
                );
                setTotpSetup(res);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 font-semibold hover:border-lime-500"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Set Up Authenticator App (2FA)</span>
            </button>
          )}
        </AdminPanelCard>

        <AdminPanelCard title="Session Inactivity Timeout">
          <div className="flex items-center gap-3">
            <select
              value={inactivityMinutes}
              onChange={(e) => setInactivityMinutes(Number(e.target.value))}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={120}>2 hours</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                await adminFetch('/api/admin/security/inactivity', {
                  method: 'PUT',
                  body: JSON.stringify({ inactivityMinutes }),
                });
                onToast('success', `Inactivity timeout set to ${inactivityMinutes} minutes.`);
              }}
              className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
            >
              Save Timeout
            </button>
          </div>
        </AdminPanelCard>
      </div>

      {/* Active Sessions & Login Events */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 text-xs">
        <AdminPanelCard title={`Active Sessions (${sec.sessions.length})`}>
          <div className="space-y-2">
            {sec.sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 p-3"
              >
                <div>
                  <p className="font-semibold">
                    {s.deviceLabel} {s.isCurrent ? '(Current Device)' : ''}
                  </p>
                  <p className="font-mono-num text-[11px] text-neutral-500">
                    IP: {s.ipAddress} · Method: {s.authMethod} · Active:{' '}
                    {new Date(s.lastActiveAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminFetch(`/api/admin/auth/sessions/${s.id}`, { method: 'DELETE' });
                    if (s.isCurrent) onLoggedOut();
                    else await load();
                  }}
                  className="rounded border border-red-500/40 px-2.5 py-1 text-[11px] font-semibold text-red-500"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </AdminPanelCard>

        <AdminPanelCard title="Recent Admin Login Activity">
          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {sec.loginEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 p-2.5"
              >
                <div>
                  <p className="font-semibold">
                    {ev.email} · {ev.method}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {ev.deviceLabel} · IP: {ev.ipAddress} {ev.reason ? `· ${ev.reason}` : ''}
                  </p>
                </div>
                <span
                  className={`font-mono-num text-[11px] font-bold ${
                    ev.status === 'success'
                      ? 'text-lime-600 dark:text-[#C8F35B]'
                      : 'text-red-500'
                  }`}
                >
                  {ev.status}
                </span>
              </div>
            ))}
          </div>
        </AdminPanelCard>
      </div>
    </div>
  );
}

export function GeneralSettingsModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [cookie, setCookie] = useState<CookieConsentSettings | null>(null);

  useEffect(() => {
    adminFetch<{ company: CompanySettings; cookie_consent: CookieConsentSettings }>(
      '/api/admin/settings'
    ).then((res) => {
      setCompany(res.company);
      setCookie(res.cookie_consent);
    });
  }, []);

  if (!company || !cookie) return null;

  const saveAll = async () => {
    await Promise.all([
      adminFetch('/api/admin/settings/company', {
        method: 'PUT',
        body: JSON.stringify(company),
      }),
      adminFetch('/api/admin/settings/cookie_consent', {
        method: 'PUT',
        body: JSON.stringify(cookie),
      }),
    ]);
    onPublishSuccess();
    onToast('success', 'General, maintenance, and cookie consent settings saved live.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            General Website Settings
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Control sitewide Maintenance Mode (never locks /admin), header/footer visibility, timezone, and cookie consent banner.
          </p>
        </div>
        <button
          type="button"
          onClick={saveAll}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save &amp; Publish Settings</span>
        </button>
      </div>

      <AdminPanelCard title="Maintenance Mode & Availability">
        <div className="space-y-4 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={company.maintenanceMode}
              onChange={(e) => setCompany({ ...company, maintenanceMode: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Enable Public Maintenance Mode (/admin stays accessible)</span>
          </label>
          <div>
            <label className="block text-neutral-500 mb-1">Maintenance Message Shown to Visitors</label>
            <textarea
              rows={2}
              value={company.maintenanceMessage}
              onChange={(e) => setCompany({ ...company, maintenanceMessage: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-neutral-500 mb-1">Timezone</label>
              <input
                type="text"
                value={company.timezone}
                onChange={(e) => setCompany({ ...company, timezone: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-neutral-500 mb-1">Primary Language</label>
              <input
                type="text"
                value={company.language}
                onChange={(e) => setCompany({ ...company, language: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={company.headerVisible}
                onChange={(e) => setCompany({ ...company, headerVisible: e.target.checked })}
                className="accent-lime-500"
              />
              <span>Show Global Header</span>
            </label>
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={company.footerVisible}
                onChange={(e) => setCompany({ ...company, footerVisible: e.target.checked })}
                className="accent-lime-500"
              />
              <span>Show Global Footer</span>
            </label>
          </div>
        </div>
      </AdminPanelCard>

      <AdminPanelCard title="Cookie Consent Banner Controls">
        <div className="space-y-3 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={cookie.enabled}
              onChange={(e) => setCookie({ ...cookie, enabled: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Show Cookie &amp; Analytics Consent Banner on Public Website</span>
          </label>
          <div>
            <label className="block text-neutral-500 mb-1">Banner Title</label>
            <input
              type="text"
              value={cookie.bannerTitle}
              onChange={(e) => setCookie({ ...cookie, bannerTitle: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Banner Copy</label>
            <textarea
              rows={2}
              value={cookie.bannerText}
              onChange={(e) => setCookie({ ...cookie, bannerText: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
        </div>
      </AdminPanelCard>
    </div>
  );
}
