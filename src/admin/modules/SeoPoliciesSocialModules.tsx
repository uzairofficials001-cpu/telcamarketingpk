import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  History,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type { PolicyRecord, SocialLinkRecord } from '../../shared/cmsTypes';
import { SocialChannelIcon } from '../../components/SocialChannelIcon';
import { adminFetch } from '../adminApi';
import { AdminPanelCard, ConfirmDialog } from '../AdminUi';

interface SeoConfigState {
  siteUrl: string;
  sitemapEnabled: boolean;
  sitemapFrequency: 'daily' | 'weekly' | 'monthly';
  robotsTxt: string;
  globalSchemaJson: string;
}

interface SeoAuditState {
  totalPages: number;
  publishedPages: number;
  missingMetadataWarnings: string[];
  duplicateTitleWarnings: string[];
  missingAltWarnings: string[];
  brokenLinkWarnings: string[];
  googleIndexingVerified: boolean;
  indexingHonestyNote: string;
}

export function SeoManagementModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [config, setConfig] = useState<SeoConfigState>({
    siteUrl: '',
    sitemapEnabled: true,
    sitemapFrequency: 'monthly',
    robotsTxt: '',
    globalSchemaJson: '',
  });
  const [audit, setAudit] = useState<SeoAuditState | null>(null);

  const load = async () => {
    const [seoRes, auditRes] = await Promise.all([
      adminFetch<{ config: SeoConfigState }>('/api/admin/seo'),
      adminFetch<SeoAuditState>('/api/admin/seo/audit'),
    ]);
    if (seoRes.config) setConfig(seoRes.config);
    setAudit(auditRes);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    await adminFetch('/api/admin/seo', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    await load();
    onPublishSuccess();
    onToast('success', 'SEO, robots.txt, and sitemap settings published.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            SEO &amp; Technical Indexing Management
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Manage canonical domain, sitemap generation, robots.txt directives, structured schema, and automated SEO health checks.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save &amp; Publish SEO</span>
        </button>
      </div>

      {audit && (
        <AdminPanelCard
          title="Live Technical SEO Audit"
          subtitle={`${audit.publishedPages} of ${audit.totalPages} pages currently published`}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 p-3">
              {audit.googleIndexingVerified ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-lime-500 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">
                  Google Indexing Status:{' '}
                  {audit.googleIndexingVerified ? 'Verification Token Configured' : 'Unverified / Not Connected'}
                </p>
                <p className="mt-0.5 text-neutral-500">{audit.indexingHonestyNote}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                { label: 'Missing SEO Metadata', list: audit.missingMetadataWarnings },
                { label: 'Duplicate Titles', list: audit.duplicateTitleWarnings },
                { label: 'Missing Image Alt Text', list: audit.missingAltWarnings },
                { label: 'Broken Media / Asset Links', list: audit.brokenLinkWarnings },
              ].map((grp) => (
                <div
                  key={grp.label}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold">{grp.label}</span>
                    <span className="font-mono-num text-[11px] font-bold">
                      {grp.list.length}
                    </span>
                  </div>
                  {grp.list.length === 0 ? (
                    <p className="text-[11px] text-lime-600 dark:text-[#C8F35B]">No issues detected.</p>
                  ) : (
                    <ul className="space-y-1 text-[11px] text-amber-600 dark:text-amber-300">
                      {grp.list.map((msg, i) => (
                        <li key={i}>• {msg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </AdminPanelCard>
      )}

      <AdminPanelCard title="Global Sitemap, Robots & Structured Schema">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block text-neutral-500 mb-1">Canonical Production Site URL</label>
            <input
              type="url"
              value={config.siteUrl}
              onChange={(e) => setConfig({ ...config, siteUrl: e.target.value })}
              placeholder="https://telcamarketing.com"
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Sitemap Crawl Frequency</label>
            <select
              value={config.sitemapFrequency}
              onChange={(e) =>
                setConfig({
                  ...config,
                  sitemapFrequency: e.target.value as SeoConfigState['sitemapFrequency'],
                })
              }
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={config.sitemapEnabled}
                onChange={(e) => setConfig({ ...config, sitemapEnabled: e.target.checked })}
                className="accent-lime-500"
              />
              <span>Generate live XML Sitemap at /sitemap.xml</span>
            </label>
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">robots.txt Content (/robots.txt)</label>
            <textarea
              rows={6}
              value={config.robotsTxt}
              onChange={(e) => setConfig({ ...config, robotsTxt: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Organization JSON-LD Schema</label>
            <textarea
              rows={6}
              value={config.globalSchemaJson}
              onChange={(e) => setConfig({ ...config, globalSchemaJson: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
        </div>
      </AdminPanelCard>
    </div>
  );
}

interface PolicyVersionItem {
  id: string;
  policyId: string;
  version: number;
  title: string;
  contentMarkdown: string;
  effectiveDate: string;
  savedBy: string;
  createdAt: string;
}

export function PoliciesLegalModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [versions, setVersions] = useState<PolicyVersionItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');

  const load = async () => {
    const res = await adminFetch<{ policies: PolicyRecord[]; versions: PolicyVersionItem[] }>(
      '/api/admin/policies'
    );
    setPolicies(res.policies);
    setVersions(res.versions);
    if (!selectedId && res.policies.length > 0) setSelectedId(res.policies[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const active = policies.find((p) => p.id === selectedId) || null;
  const activeVersions = versions.filter((v) => v.policyId === active?.id);

  const savePolicy = async (status: 'published' | 'draft' | 'unpublished') => {
    if (!active) return;
    await adminFetch(`/api/admin/policies/${active.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: active.title,
        contentMarkdown: active.contentMarkdown,
        effectiveDate: active.effectiveDate,
        lastUpdatedDate: active.lastUpdatedDate,
        status,
      }),
    });
    await load();
    onPublishSuccess();
    onToast('success', `Saved "${active.title}" (${status}).`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Policies &amp; Legal Pages
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Edit legal policies with version history. Note: starter drafts are editable templates for owner review before publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Policy</span>
        </button>
      </div>

      {newOpen && (
        <AdminPanelCard title="Create Custom Policy Document">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <input
              type="text"
              placeholder="Title (e.g. Service Level Terms)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
            <input
              type="text"
              placeholder="Slug (e.g. service-terms)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
            <button
              type="button"
              onClick={async () => {
                if (!newTitle.trim()) return;
                const res = await adminFetch<{ id: string }>('/api/admin/policies', {
                  method: 'POST',
                  body: JSON.stringify({
                    title: newTitle,
                    slug: newSlug || newTitle,
                    contentMarkdown: `# ${newTitle}\n\nEditable template draft. Review before publishing.`,
                  }),
                });
                setNewOpen(false);
                setNewTitle('');
                setNewSlug('');
                await load();
                setSelectedId(res.id);
                onToast('success', 'Created new policy draft.');
              }}
              className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
            >
              Create Draft
            </button>
          </div>
        </AdminPanelCard>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2">
          {policies.map((pol) => (
            <button
              key={pol.id}
              type="button"
              onClick={() => setSelectedId(pol.id)}
              className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                pol.id === selectedId
                  ? 'border-lime-500 bg-lime-500/5'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">{pol.title}</span>
                <span className="font-mono-num text-[11px] text-neutral-500">
                  v{pol.version} · {pol.status}
                </span>
              </div>
              <p className="mt-1 font-mono-num text-[11px] text-neutral-500">/{pol.slug}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 space-y-5">
          {active && (
            <>
              <AdminPanelCard
                title={active.title}
                subtitle={`Route: /${active.slug} · Version ${active.version} (${active.status})`}
                action={
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => savePolicy('draft')}
                      className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => savePolicy('published')}
                      className="rounded-lg bg-[#C8F35B] px-3.5 py-1.5 text-xs font-bold text-[#0D0E10]"
                    >
                      Publish Live
                    </button>
                    {active.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => savePolicy('unpublished')}
                        className="rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-500"
                      >
                        Unpublish
                      </button>
                    )}
                  </div>
                }
              >
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="block text-neutral-500 mb-1">Policy Title</label>
                      <input
                        type="text"
                        value={active.title}
                        onChange={(e) =>
                          setPolicies((prev) =>
                            prev.map((x) =>
                              x.id === active.id ? { ...x, title: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-500 mb-1">Effective Date</label>
                      <input
                        type="date"
                        value={active.effectiveDate}
                        onChange={(e) =>
                          setPolicies((prev) =>
                            prev.map((x) =>
                              x.id === active.id ? { ...x, effectiveDate: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-500 mb-1">Last Updated</label>
                      <input
                        type="date"
                        value={active.lastUpdatedDate}
                        onChange={(e) =>
                          setPolicies((prev) =>
                            prev.map((x) =>
                              x.id === active.id ? { ...x, lastUpdatedDate: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1">Policy Body (Markdown / Plain Text)</label>
                    <textarea
                      rows={11}
                      value={active.contentMarkdown}
                      onChange={(e) =>
                        setPolicies((prev) =>
                          prev.map((x) =>
                            x.id === active.id ? { ...x, contentMarkdown: e.target.value } : x
                          )
                        )
                      }
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num leading-relaxed"
                    />
                  </div>
                </div>
              </AdminPanelCard>

              <AdminPanelCard
                title="Version History"
                subtitle="Restore any prior saved version of this policy"
              >
                {activeVersions.length === 0 ? (
                  <p className="text-xs text-neutral-500">No historical versions recorded yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {activeVersions.map((ver) => (
                      <div
                        key={ver.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2"
                      >
                        <div>
                          <span className="font-mono-num font-bold">v{ver.version}</span> ·{' '}
                          <span>{ver.title}</span>
                          <p className="text-[11px] text-neutral-500">
                            Saved by {ver.savedBy} on {new Date(ver.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminFetch(
                              `/api/admin/policies/${active.id}/restore-version/${ver.id}`,
                              { method: 'POST' }
                            );
                            await load();
                            onToast('success', `Restored v${ver.version} into draft.`);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-neutral-300 dark:border-neutral-700 px-2.5 py-1 text-[11px] font-semibold hover:border-lime-500"
                        >
                          <History className="h-3 w-3" />
                          <span>Restore</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </AdminPanelCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function SocialMediaModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [links, setLinks] = useState<SocialLinkRecord[]>([]);
  const [newPlatform, setNewPlatform] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SocialLinkRecord | null>(null);

  const load = async () => {
    const rows = await adminFetch<SocialLinkRecord[]>('/api/admin/social');
    setLinks(rows);
  };

  useEffect(() => {
    load();
  }, []);

  const saveRow = async (item: SocialLinkRecord) => {
    try {
      await adminFetch(`/api/admin/social/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify(item),
      });
      await load();
      onPublishSuccess();
      onToast('success', `Updated ${item.platform} social link.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    }
  };

  const reorder = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= links.length) return;
    const copy = [...links];
    const [m] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, m);
    setLinks(copy);
    await adminFetch('/api/admin/social/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds: copy.map((l) => l.id) }),
    });
    onPublishSuccess();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
          Social Media Profiles
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Add official Telca Marketing social links. Only enabled profiles with valid URLs appear on the live footer.
        </p>
      </div>

      <AdminPanelCard title="Add Custom Social Profile">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 text-xs">
          <input
            type="text"
            placeholder="Platform (e.g. Threads)"
            value={newPlatform}
            onChange={(e) => setNewPlatform(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
          />
          <input
            type="text"
            placeholder="Handle / Username"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
          />
          <input
            type="url"
            placeholder="https://..."
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                await adminFetch('/api/admin/social', {
                  method: 'POST',
                  body: JSON.stringify({
                    platform: newPlatform,
                    username: newUsername,
                    url: newUrl,
                    enabled: true,
                    showIcon: true,
                  }),
                });
                setNewPlatform('');
                setNewUsername('');
                setNewUrl('');
                await load();
                onPublishSuccess();
                onToast('success', 'Social link added.');
              } catch (err) {
                onToast('error', err instanceof Error ? err.message : 'Unable to add link');
              }
            }}
            className="rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10]"
          >
            Add Social Link
          </button>
        </div>
      </AdminPanelCard>

      <AdminPanelCard title="Configured Social Profiles">
        <div className="space-y-3 text-xs">
          {links.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-2 flex items-center gap-2">
                <SocialChannelIcon platform={item.platform} iconKey={item.iconKey} size="sm" />
                <input
                  type="text"
                  value={item.platform}
                  onChange={(e) =>
                    setLinks((prev) =>
                      prev.map((x) => (x.id === item.id ? { ...x, platform: e.target.value } : x))
                    )
                  }
                  className="w-full min-w-0 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 font-semibold"
                />
              </div>
              <input
                type="text"
                value={item.username}
                onChange={(e) =>
                  setLinks((prev) =>
                    prev.map((x) => (x.id === item.id ? { ...x, username: e.target.value } : x))
                  )
                }
                placeholder="@telcamarketing"
                className="sm:col-span-2 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
              />
              <input
                type="url"
                value={item.url}
                onChange={(e) =>
                  setLinks((prev) =>
                    prev.map((x) => (x.id === item.id ? { ...x, url: e.target.value } : x))
                  )
                }
                className="sm:col-span-4 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 font-mono-num"
              />
              <label className="sm:col-span-1 inline-flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) =>
                    setLinks((prev) =>
                      prev.map((x) => (x.id === item.id ? { ...x, enabled: e.target.checked } : x))
                    )
                  }
                  className="accent-lime-500"
                />
                <span>Live</span>
              </label>
              <div className="sm:col-span-3 flex items-center justify-end gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => reorder(idx, -1)}
                  className="rounded p-1 text-neutral-500 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === links.length - 1}
                  onClick={() => reorder(idx, 1)}
                  className="rounded p-1 text-neutral-500 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => saveRow(item)}
                  className="rounded bg-[#C8F35B] px-2.5 py-1 font-bold text-[#0D0E10]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="rounded p-1 text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminPanelCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Social Link"
        message={`Remove ${deleteTarget?.platform} from social media links?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await adminFetch(`/api/admin/social/${deleteTarget.id}`, { method: 'DELETE' });
          setDeleteTarget(null);
          await load();
          onPublishSuccess();
          onToast('success', 'Social link removed.');
        }}
      />
    </div>
  );
}
