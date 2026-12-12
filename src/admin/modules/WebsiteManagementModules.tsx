import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CompanySettings,
  DesignSettings,
  MediaAssetRecord,
  NavLinkItem,
  SectionBlock,
  SitePageRecord,
  SiteSectionRecord,
} from '../../shared/cmsTypes';
import { adminFetch, getAdminToken } from '../adminApi';
import { AdminPanelCard, ConfirmDialog } from '../AdminUi';

function MediaPickerButton({
  accept = 'image/*',
  folder = 'general',
  mediaKind = 'image',
  onSelect,
  onToast,
}: {
  accept?: string;
  folder?: string;
  mediaKind?: 'image' | 'video' | 'logo';
  onSelect: (url: string) => void;
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const list = await adminFetch<MediaAssetRecord[]>('/api/admin/media');
      setAssets(
        list.filter((a) =>
          mediaKind === 'video' ? a.mediaKind === 'video' : a.mediaKind !== 'video'
        )
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load media library');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      fd.append('mediaKind', mediaKind);
      const token = getAdminToken();
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'TelcaAdmin',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as Partial<MediaAssetRecord> & {
        error?: string;
      };
      if (!res.ok || !data.publicUrl) {
        throw new Error(data.error || 'Upload failed');
      }
      onSelect(data.publicUrl);
      setOpen(false);
      onToast('success', `Uploaded ${file.name} and linked.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadAssets();
        }}
        title="Choose from Media Library or Upload"
        className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-2 text-[11px] font-semibold hover:border-lime-500"
      >
        <FolderOpen className="h-3.5 w-3.5" />
        <span>Media</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-bold">Select or Upload Media</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-3 text-xs font-semibold hover:border-lime-500">
              <Upload className="h-4 w-4 text-lime-500" />
              <span>{uploading ? 'Uploading...' : 'Upload New File'}</span>
              <input
                type="file"
                accept={accept}
                disabled={uploading}
                onChange={handleUpload}
                className="sr-only"
              />
            </label>

            <div className="max-h-64 overflow-y-auto space-y-1.5">
              {loading ? (
                <p className="py-6 text-center text-xs text-neutral-500">Loading library...</p>
              ) : assets.length === 0 ? (
                <p className="py-6 text-center text-xs text-neutral-500">
                  No matching files in Media Library yet. Upload one above.
                </p>
              ) : (
                assets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset.publicUrl);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2 text-left text-xs hover:border-lime-500"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{asset.originalName}</p>
                      <p className="truncate font-mono-num text-[10px] text-neutral-500">
                        {asset.publicUrl}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono-num text-[10px] text-lime-600 dark:text-lime-400">
                      Select
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WebsitePagesModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [pages, setPages] = useState<SitePageRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newModal, setNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SitePageRecord | null>(null);

  const load = async () => {
    const list = await adminFetch<SitePageRecord[]>('/api/admin/pages');
    setPages(list);
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const active = pages.find((p) => p.id === selectedId) || null;

  const updateLocal = (patch: Partial<SitePageRecord>) => {
    if (!active) return;
    setPages((prev) => prev.map((p) => (p.id === active.id ? { ...p, ...patch } : p)));
  };

  const handleSave = async (action: 'draft' | 'publish' | 'unpublish') => {
    if (!active) return;
    try {
      await adminFetch(`/api/admin/pages/${active.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: active.title,
          slug: active.slug,
          seoTitle: active.seoTitle,
          seoDescription: active.seoDescription,
          canonicalUrl: active.canonicalUrl,
          ogTitle: active.ogTitle,
          ogDescription: active.ogDescription,
          ogImage: active.ogImage,
          noindex: active.noindex,
          draftContent: active.draftContent,
          action,
        }),
      });
      await load();
      onPublishSuccess();
      onToast(
        'success',
        action === 'publish'
          ? `Published "${active.title}" live.`
          : action === 'unpublish'
          ? `Unpublished "${active.title}".`
          : `Saved draft for "${active.title}".`
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ id: string }>('/api/admin/pages', {
        method: 'POST',
        body: JSON.stringify({ title: newTitle, slug: newSlug, status: 'draft' }),
      });
      setNewModal(false);
      setNewTitle('');
      setNewSlug('');
      await load();
      setSelectedId(res.id);
      onToast('success', 'New page created as draft.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Create failed');
    }
  };

  const handleDuplicate = async (p: SitePageRecord) => {
    try {
      const res = await adminFetch<{ id: string }>(`/api/admin/pages/${p.id}/duplicate`, {
        method: 'POST',
      });
      await load();
      setSelectedId(res.id);
      onToast('success', `Duplicated "${p.title}".`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Duplicate failed');
    }
  };

  const previewUrl = active
    ? `${active.slug === '/' ? '/' : active.slug}?preview=1&previewToken=${encodeURIComponent(getAdminToken() || '')}`
    : '/';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Page Management
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Create, edit, duplicate, preview, publish, or unpublish website pages and slugs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Page</span>
        </button>
      </div>

      {newModal && (
        <AdminPanelCard title="Create New Custom Page">
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Page Title (e.g. Lahore Services)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="URL Slug (e.g. lahore-ads)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs font-mono-num"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
              >
                Create Draft
              </button>
              <button
                type="button"
                onClick={() => setNewModal(false)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        </AdminPanelCard>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                p.id === selectedId
                  ? 'border-lime-500 bg-lime-500/5'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {p.title}
                </span>
                <span className="font-mono-num text-[11px] font-semibold text-neutral-500">
                  {p.status}
                </span>
              </div>
              <p className="mt-1 font-mono-num text-xs text-neutral-500">{p.slug}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8">
          {active ? (
            <AdminPanelCard
              title={`Editing: ${active.title}`}
              subtitle={`Route: ${active.slug} · Status: ${active.status}`}
              action={
                <div className="flex flex-wrap gap-2">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Preview Draft</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(active)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate</span>
                  </button>
                  {active.pageType !== 'system' && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(active)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1.5 text-xs font-medium text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              }
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">Page Title</label>
                    <input
                      type="text"
                      value={active.title}
                      onChange={(e) => updateLocal({ title: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-500 mb-1">URL Slug</label>
                    <input
                      type="text"
                      disabled={active.pageType === 'system'}
                      value={active.slug}
                      onChange={(e) => updateLocal({ slug: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs disabled:opacity-50"
                    />
                  </div>
                </div>

                {active.pageType !== 'system' && (
                  <div className="space-y-3 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-neutral-500 mb-1">Hero Kicker</label>
                        <input
                          type="text"
                          value={active.draftContent.heroKicker || ''}
                          onChange={(e) =>
                            updateLocal({
                              draftContent: { ...active.draftContent, heroKicker: e.target.value },
                            })
                          }
                          className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-500 mb-1">Hero Headline</label>
                        <input
                          type="text"
                          value={active.draftContent.heroTitle || ''}
                          onChange={(e) =>
                            updateLocal({
                              draftContent: { ...active.draftContent, heroTitle: e.target.value },
                            })
                          }
                          className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-500 mb-1">Page Body Content</label>
                      <textarea
                        rows={6}
                        value={active.draftContent.bodyMarkdown || ''}
                        onChange={(e) =>
                          updateLocal({
                            draftContent: { ...active.draftContent, bodyMarkdown: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-3 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                  <p className="text-xs font-semibold">SEO &amp; Social Sharing Metadata</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-neutral-500 mb-1">SEO Title</label>
                      <input
                        type="text"
                        value={active.seoTitle}
                        onChange={(e) => updateLocal({ seoTitle: e.target.value })}
                        className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-500 mb-1">Social Share Image URL</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={active.ogImage}
                          onChange={(e) => updateLocal({ ogImage: e.target.value })}
                          placeholder="/uploads/..."
                          className="min-w-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                        />
                        <MediaPickerButton
                          folder="seo"
                          mediaKind="image"
                          onSelect={(url) => updateLocal({ ogImage: url })}
                          onToast={onToast}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Meta Description</label>
                    <textarea
                      rows={2}
                      value={active.seoDescription}
                      onChange={(e) => updateLocal({ seoDescription: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={active.noindex}
                      onChange={(e) => updateLocal({ noindex: e.target.checked })}
                      className="accent-lime-500"
                    />
                    <span>Exclude from search indexing (`noindex`)</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                  <button
                    type="button"
                    onClick={() => handleSave('draft')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave('publish')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
                  >
                    <span>Publish Live</span>
                  </button>
                  {active.pageType !== 'system' && active.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => handleSave('unpublish')}
                      className="rounded-lg border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-500"
                    >
                      Unpublish
                    </button>
                  )}
                </div>
              </div>
            </AdminPanelCard>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Page"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This removes the custom route permanently.`}
        confirmLabel="Delete Page"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await adminFetch(`/api/admin/pages/${deleteTarget.id}`, { method: 'DELETE' });
          setDeleteTarget(null);
          setSelectedId(null);
          await load();
          onPublishSuccess();
          onToast('success', 'Page deleted.');
        }}
      />
    </div>
  );
}

export function WebsiteSectionsModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [sections, setSections] = useState<SiteSectionRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const load = async () => {
    const rows = await adminFetch<SiteSectionRecord[]>('/api/admin/sections');
    setSections(rows);
    if (!selectedId && rows.length > 0) setSelectedId(rows[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const active = sections.find((s) => s.id === selectedId) || null;

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setSections(copy);
    await adminFetch('/api/admin/sections/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds: copy.map((s) => s.id) }),
    });
    onPublishSuccess();
    onToast('success', 'Section order updated.');
  };

  const updateActiveDraft = (patch: Partial<SiteSectionRecord['draft']>) => {
    if (!active) return;
    setSections((prev) =>
      prev.map((s) => (s.id === active.id ? { ...s, draft: { ...s.draft, ...patch } } : s))
    );
  };

  const toggleVisibility = async (s: SiteSectionRecord) => {
    await adminFetch(`/api/admin/sections/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ visible: !s.visible, publish: true }),
    });
    await load();
    onPublishSuccess();
    onToast('success', `${s.title} is now ${!s.visible ? 'visible' : 'hidden'} on live site.`);
  };

  const saveSection = async (publish: boolean) => {
    if (!active) return;
    await adminFetch(`/api/admin/sections/${active.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: active.title,
        visible: active.visible,
        draft: active.draft,
        publish,
      }),
    });
    await load();
    onPublishSuccess();
    onToast('success', publish ? `Published "${active.title}" live.` : `Saved draft for "${active.title}".`);
  };

  const addBlock = () => {
    if (!active) return;
    const blocks: SectionBlock[] = [
      ...(active.draft.blocks || []),
      {
        id: `blk-${Date.now()}`,
        title: 'New Content Item',
        subtitle: '',
        description: 'Describe the item or client quote here.',
      },
    ];
    updateActiveDraft({ blocks });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Website Sections CMS
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Control Hero and all website sections: copy, CTAs, blocks, media, visibility, and order.
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href={`/?preview=1&previewToken=${encodeURIComponent(getAdminToken() || '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Preview Unpublished Drafts</span>
          </a>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Section</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <AdminPanelCard title="Add Custom Website Section">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Section Title (e.g. Verified Client Testimonials)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                if (!newTitle.trim()) return;
                const res = await adminFetch<{ id: string }>('/api/admin/sections', {
                  method: 'POST',
                  body: JSON.stringify({ title: newTitle }),
                });
                setNewTitle('');
                setShowAdd(false);
                await load();
                setSelectedId(res.id);
                onToast('success', 'Custom section created as draft.');
              }}
              className="rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
            >
              Create Section
            </button>
          </div>
        </AdminPanelCard>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          {sections.map((s, idx) => (
            <div
              key={s.id}
              className={`rounded-xl border p-3 transition-colors ${
                s.id === selectedId
                  ? 'border-lime-500 bg-lime-500/5'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    {idx + 1}. {s.title}
                  </p>
                  <p className="mt-0.5 font-mono-num text-[10px] text-neutral-500">
                    #{s.slug} · {s.status} · {s.visible ? 'Visible' : 'Hidden'}
                  </p>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveOrder(idx, -1)}
                    aria-label="Move up"
                    className="rounded p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOrder(idx, 1)}
                    aria-label="Move down"
                    className="rounded p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVisibility(s)}
                    aria-label="Toggle visibility"
                    className="rounded p-1 text-neutral-500 hover:text-lime-500"
                  >
                    {s.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8">
          {active && (
            <AdminPanelCard
              title={active.title}
              subtitle={`Slug: #${active.slug} · ${active.visible ? 'Visible on site' : 'Hidden'}`}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Section Kicker</label>
                    <input
                      type="text"
                      value={active.draft.kicker || ''}
                      onChange={(e) => updateActiveDraft({ kicker: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Subheading</label>
                    <input
                      type="text"
                      value={active.draft.subheading || ''}
                      onChange={(e) => updateActiveDraft({ subheading: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Main Heading</label>
                  <input
                    type="text"
                    value={active.draft.heading || ''}
                    onChange={(e) => updateActiveDraft({ heading: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-500 mb-1">Supporting Description</label>
                  <textarea
                    rows={3}
                    value={active.draft.description || ''}
                    onChange={(e) => updateActiveDraft({ description: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Primary CTA Text</label>
                    <input
                      type="text"
                      value={active.draft.ctaText || ''}
                      onChange={(e) => updateActiveDraft({ ctaText: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Primary CTA Destination</label>
                    <input
                      type="text"
                      value={active.draft.ctaHref || ''}
                      onChange={(e) => updateActiveDraft({ ctaHref: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Secondary CTA Text</label>
                    <input
                      type="text"
                      value={active.draft.secondaryCtaText || ''}
                      onChange={(e) => updateActiveDraft({ secondaryCtaText: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Secondary CTA Destination</label>
                    <input
                      type="text"
                      value={active.draft.secondaryCtaHref || ''}
                      onChange={(e) => updateActiveDraft({ secondaryCtaHref: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Background Style</label>
                    <select
                      value={active.draft.backgroundStyle || 'obsidian'}
                      onChange={(e) =>
                        updateActiveDraft({
                          backgroundStyle: e.target.value as SiteSectionRecord['draft']['backgroundStyle'],
                        })
                      }
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-2.5 py-2 text-xs"
                    >
                      <option value="obsidian">Obsidian Dark</option>
                      <option value="charcoal">Charcoal Dark</option>
                      <option value="ivory">Warm Ivory</option>
                      <option value="gradient">Subtle Gradient</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Animation</label>
                    <select
                      value={active.draft.animationMode || 'full'}
                      onChange={(e) =>
                        updateActiveDraft({
                          animationMode: e.target.value as SiteSectionRecord['draft']['animationMode'],
                        })
                      }
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-2.5 py-2 text-xs"
                    >
                      <option value="full">Full Motion</option>
                      <option value="subtle">Subtle</option>
                      <option value="none">Static</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Image URL</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={active.draft.imageUrl || ''}
                        onChange={(e) => updateActiveDraft({ imageUrl: e.target.value })}
                        placeholder="/uploads/..."
                        className="min-w-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-2 text-xs"
                      />
                      <MediaPickerButton
                        folder="sections"
                        mediaKind="image"
                        onSelect={(url) => updateActiveDraft({ imageUrl: url })}
                        onToast={onToast}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-500 mb-1">Video URL</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={active.draft.videoUrl || ''}
                        onChange={(e) => updateActiveDraft({ videoUrl: e.target.value })}
                        placeholder="/uploads/..."
                        className="min-w-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-2 text-xs"
                      />
                      <MediaPickerButton
                        accept="video/*"
                        folder="sections"
                        mediaKind="video"
                        onSelect={(url) => updateActiveDraft({ videoUrl: url })}
                        onToast={onToast}
                      />
                    </div>
                  </div>
                </div>

                {/* Content Blocks */}
                <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">Content Blocks ({active.draft.blocks?.length || 0})</p>
                    <button
                      type="button"
                      onClick={addBlock}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1 text-xs font-medium"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Content Block</span>
                    </button>
                  </div>
                  {(active.draft.blocks || []).map((blk, bIdx) => (
                    <div
                      key={blk.id}
                      className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={blk.title}
                          onChange={(e) => {
                            const next = [...active.draft.blocks];
                            next[bIdx] = { ...blk, title: e.target.value };
                            updateActiveDraft({ blocks: next });
                          }}
                          className="flex-1 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = active.draft.blocks.filter((_, i) => i !== bIdx);
                            updateActiveDraft({ blocks: next });
                          }}
                          className="rounded p-1 text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={blk.description}
                        onChange={(e) => {
                          const next = [...active.draft.blocks];
                          next[bIdx] = { ...blk, description: e.target.value };
                          updateActiveDraft({ blocks: next });
                        }}
                        className="w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2.5 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                  <button
                    type="button"
                    onClick={() => saveSection(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveSection(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
                  >
                    <span>Save &amp; Publish Live</span>
                  </button>
                </div>
              </div>
            </AdminPanelCard>
          )}
        </div>
      </div>
    </div>
  );
}

export function WebsiteNavigationModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [nav, setNav] = useState<NavLinkItem[]>([]);

  useEffect(() => {
    adminFetch<{ navigation: NavLinkItem[] }>('/api/admin/settings').then((res) =>
      setNav(res.navigation || [])
    );
  }, []);

  const save = async () => {
    await adminFetch('/api/admin/settings/navigation', {
      method: 'PUT',
      body: JSON.stringify(nav.map((n, i) => ({ ...n, orderIndex: i }))),
    });
    onPublishSuccess();
    onToast('success', 'Header navigation saved and published.');
  };

  return (
    <AdminPanelCard
      title="Header Navigation Links"
      subtitle="Add, edit, reorder, hide, or remove links shown in the top navigation bar."
      action={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setNav((prev) => [
                ...prev,
                {
                  id: `nav-${Date.now()}`,
                  label: 'New Link',
                  target: 'contact',
                  type: 'section',
                  visible: true,
                  orderIndex: prev.length,
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Link</span>
          </button>
          <button
            type="button"
            onClick={save}
            className="rounded-lg bg-[#C8F35B] px-4 py-1.5 text-xs font-bold text-[#0D0E10]"
          >
            Save &amp; Publish
          </button>
        </div>
      }
    >
      <div className="space-y-2.5">
        {nav.map((item, idx) => (
          <div
            key={item.id}
            className="grid grid-cols-1 gap-2 rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 sm:grid-cols-12 sm:items-center"
          >
            <input
              type="text"
              value={item.label}
              onChange={(e) =>
                setNav((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
              }
              className="sm:col-span-3 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 text-xs font-medium"
            />
            <select
              value={item.type}
              onChange={(e) =>
                setNav((prev) =>
                  prev.map((x, i) =>
                    i === idx ? { ...x, type: e.target.value as NavLinkItem['type'] } : x
                  )
                )
              }
              className="sm:col-span-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-2 py-1.5 text-xs"
            >
              <option value="section">Section (#)</option>
              <option value="page">Page Route (/)</option>
              <option value="external">External URL</option>
            </select>
            <input
              type="text"
              value={item.target}
              onChange={(e) =>
                setNav((prev) => prev.map((x, i) => (i === idx ? { ...x, target: e.target.value } : x)))
              }
              className="sm:col-span-4 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 font-mono-num text-xs"
            />
            <label className="sm:col-span-1 inline-flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={item.visible}
                onChange={(e) =>
                  setNav((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, visible: e.target.checked } : x))
                  )
                }
                className="accent-lime-500"
              />
              <span>Show</span>
            </label>
            <div className="sm:col-span-2 flex justify-end gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => {
                  const copy = [...nav];
                  const [m] = copy.splice(idx, 1);
                  copy.splice(idx - 1, 0, m);
                  setNav(copy);
                }}
                className="rounded p-1 text-neutral-500 disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === nav.length - 1}
                onClick={() => {
                  const copy = [...nav];
                  const [m] = copy.splice(idx, 1);
                  copy.splice(idx + 1, 0, m);
                  setNav(copy);
                }}
                className="rounded p-1 text-neutral-500 disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNav((prev) => prev.filter((_, i) => i !== idx))}
                className="rounded p-1 text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminPanelCard>
  );
}

export function WebsiteHeaderFooterModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [company, setCompany] = useState<CompanySettings | null>(null);

  useEffect(() => {
    adminFetch<{ company: CompanySettings }>('/api/admin/settings').then((res) =>
      setCompany(res.company)
    );
  }, []);

  if (!company) return null;

  const save = async () => {
    try {
      await adminFetch('/api/admin/settings/company', {
        method: 'PUT',
        body: JSON.stringify(company),
      });
      onPublishSuccess();
      onToast('success', 'Header, Footer & Global Brand Settings published.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <AdminPanelCard
      title="Header, Footer & Announcement Bar"
      subtitle="Manage branding, logo, favicon, header CTA, footer summary, copyright, and announcement banner."
      action={
        <button
          type="button"
          onClick={save}
          className="rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
        >
          Save &amp; Publish Live
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Company Name</label>
          <input
            type="text"
            value={company.companyName}
            onChange={(e) => setCompany({ ...company, companyName: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Slogan</label>
          <input
            type="text"
            value={company.slogan}
            onChange={(e) => setCompany({ ...company, slogan: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Company Logo URL</label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={company.logoUrl}
              onChange={(e) => setCompany({ ...company, logoUrl: e.target.value })}
              className="min-w-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
            />
            <MediaPickerButton
              folder="branding"
              mediaKind="logo"
              onSelect={(url) => setCompany({ ...company, logoUrl: url })}
              onToast={onToast}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Favicon URL</label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={company.faviconUrl}
              onChange={(e) => setCompany({ ...company, faviconUrl: e.target.value })}
              className="min-w-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
            />
            <MediaPickerButton
              folder="branding"
              mediaKind="logo"
              onSelect={(url) => setCompany({ ...company, faviconUrl: url })}
              onToast={onToast}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Header CTA Button Text</label>
          <input
            type="text"
            value={company.headerCtaText}
            onChange={(e) => setCompany({ ...company, headerCtaText: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Header CTA Destination</label>
          <input
            type="text"
            value={company.headerCtaTarget}
            onChange={(e) => setCompany({ ...company, headerCtaTarget: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-neutral-500 mb-1">Footer Brand Summary</label>
          <textarea
            rows={2}
            value={company.footerText}
            onChange={(e) => setCompany({ ...company, footerText: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-neutral-500 mb-1">Copyright Text</label>
          <input
            type="text"
            value={company.copyrightText}
            onChange={(e) => setCompany({ ...company, copyrightText: e.target.value })}
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
          />
        </div>
        <div className="sm:col-span-2 flex flex-wrap gap-6 pt-2 text-xs">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={company.headerVisible}
              onChange={(e) => setCompany({ ...company, headerVisible: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Show Header Navigation</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={company.footerVisible}
              onChange={(e) => setCompany({ ...company, footerVisible: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Show Footer</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={company.announcementBarEnabled}
              onChange={(e) => setCompany({ ...company, announcementBarEnabled: e.target.checked })}
              className="accent-lime-500"
            />
            <span>Enable Top Announcement Bar</span>
          </label>
        </div>
        {company.announcementBarEnabled && (
          <>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Announcement Text</label>
              <input
                type="text"
                value={company.announcementBarText}
                onChange={(e) => setCompany({ ...company, announcementBarText: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Announcement Link</label>
              <input
                type="text"
                value={company.announcementBarLink}
                onChange={(e) => setCompany({ ...company, announcementBarLink: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num text-xs"
              />
            </div>
          </>
        )}
      </div>
    </AdminPanelCard>
  );
}

export function WebsiteDesignModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [design, setDesign] = useState<DesignSettings | null>(null);

  useEffect(() => {
    adminFetch<{ design: DesignSettings }>('/api/admin/settings').then((res) =>
      setDesign(res.design)
    );
  }, []);

  if (!design) return null;

  const save = async () => {
    await adminFetch('/api/admin/settings/design', {
      method: 'PUT',
      body: JSON.stringify(design),
    });
    onPublishSuccess();
    onToast('success', 'Controlled design tokens applied to live website.');
  };

  return (
    <AdminPanelCard
      title="Controlled Website Design Settings"
      subtitle="Safe brand color tokens, typography presets, button shapes, spacing, and animation intensity."
      action={
        <button
          type="button"
          onClick={save}
          className="rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
        >
          Apply Design Settings
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Primary Accent Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={design.primaryAccent}
              onChange={(e) => setDesign({ ...design, primaryAccent: e.target.value })}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300"
            />
            <span className="font-mono-num text-xs">{design.primaryAccent}</span>
          </div>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Secondary Champagne Tone</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={design.secondaryChampagne}
              onChange={(e) => setDesign({ ...design, secondaryChampagne: e.target.value })}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300"
            />
            <span className="font-mono-num text-xs">{design.secondaryChampagne}</span>
          </div>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Display Font Family</label>
          <select
            value={design.displayFont}
            onChange={(e) =>
              setDesign({ ...design, displayFont: e.target.value as DesignSettings['displayFont'] })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="Bricolage Grotesque">Bricolage Grotesque (Default)</option>
            <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
            <option value="Outfit">Outfit</option>
            <option value="Manrope">Manrope</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Body Font Family</label>
          <select
            value={design.bodyFont}
            onChange={(e) =>
              setDesign({ ...design, bodyFont: e.target.value as DesignSettings['bodyFont'] })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="Plus Jakarta Sans">Plus Jakarta Sans (Default)</option>
            <option value="DM Sans">DM Sans</option>
            <option value="Manrope">Manrope</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">
            Base Font Scale ({design.baseFontSizePx}px)
          </label>
          <input
            type="range"
            min={14}
            max={18}
            value={design.baseFontSizePx}
            onChange={(e) => setDesign({ ...design, baseFontSizePx: Number(e.target.value) })}
            className="w-full accent-lime-500"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Animation Intensity</label>
          <select
            value={design.animationIntensity}
            onChange={(e) =>
              setDesign({
                ...design,
                animationIntensity: e.target.value as DesignSettings['animationIntensity'],
              })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="full">Full Editorial Motion</option>
            <option value="subtle">Subtle Transitions</option>
            <option value="reduced">Minimal / Reduced</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Section Spacing Preset</label>
          <select
            value={design.sectionSpacing}
            onChange={(e) =>
              setDesign({
                ...design,
                sectionSpacing: e.target.value as DesignSettings['sectionSpacing'],
              })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="editorial">Editorial (Default)</option>
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Header Layout</label>
          <select
            value={design.headerLayout}
            onChange={(e) =>
              setDesign({ ...design, headerLayout: e.target.value as DesignSettings['headerLayout'] })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="standard">Standard Agency Header</option>
            <option value="centered">Centered Navigation Header</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Footer Layout</label>
          <select
            value={design.footerLayout}
            onChange={(e) =>
              setDesign({ ...design, footerLayout: e.target.value as DesignSettings['footerLayout'] })
            }
            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="multi-column">Multi-Column Agency Footer</option>
            <option value="minimal">Minimal Compact Footer</option>
          </select>
        </div>
      </div>
    </AdminPanelCard>
  );
}
