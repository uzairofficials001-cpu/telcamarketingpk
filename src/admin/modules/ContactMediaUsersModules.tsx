import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Copy,
  FileText,
  Film,
  LogOut,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CompanySettings, MediaAssetRecord } from '../../shared/cmsTypes';
import { adminFetch, AdminApiError, getAdminToken } from '../adminApi';
import { AdminPanelCard, ConfirmDialog } from '../AdminUi';

export function ContactInfoModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch<{ company: CompanySettings }>('/api/admin/settings').then((res) =>
      setCompany(res.company)
    );
  }, []);

  if (!company) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch('/api/admin/settings/company', {
        method: 'PUT',
        body: JSON.stringify(company),
      });
      onPublishSuccess();
      onToast('success', 'Business contact information saved and published live.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Validation failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Contact Information Management
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Updates official email, WhatsApp routing number, phone, Pakistan office address, and contact section copy across the site.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save & Publish Live'}</span>
        </button>
      </div>

      <AdminPanelCard title="Official Business Channels">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block text-neutral-500 mb-1">Official Email Address</label>
            <input
              type="email"
              required
              value={company.email}
              onChange={(e) => setCompany({ ...company, email: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Website URL</label>
            <input
              type="url"
              value={company.websiteUrl}
              onChange={(e) => setCompany({ ...company, websiteUrl: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">WhatsApp Routing Digits (e.g. 923374738403)</label>
            <input
              type="text"
              required
              value={company.whatsappNumber}
              onChange={(e) => setCompany({ ...company, whatsappNumber: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">WhatsApp Display Label</label>
            <input
              type="text"
              required
              value={company.whatsappDisplay}
              onChange={(e) => setCompany({ ...company, whatsappDisplay: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Direct Phone Number</label>
            <input
              type="text"
              value={company.phoneNumber}
              onChange={(e) => setCompany({ ...company, phoneNumber: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Primary Market / Location</label>
            <input
              type="text"
              value={company.location}
              onChange={(e) => setCompany({ ...company, location: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-500 mb-1">Business Address</label>
            <input
              type="text"
              value={company.address}
              onChange={(e) => setCompany({ ...company, address: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Contact Section Headline</label>
            <input
              type="text"
              value={company.contactPageHeadline}
              onChange={(e) => setCompany({ ...company, contactPageHeadline: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-neutral-500 mb-1">Contact Section Subtext</label>
            <input
              type="text"
              value={company.contactPageSubtext}
              onChange={(e) => setCompany({ ...company, contactPageSubtext: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
        </div>
      </AdminPanelCard>
    </form>
  );
}

export function MediaLibraryModule({
  onToast,
  onPublishSuccess,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
}) {
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [folderFilter, setFolderFilter] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadKind, setUploadKind] = useState<'image' | 'logo' | 'video' | 'document'>('image');
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<MediaAssetRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    asset: MediaAssetRecord;
    locations: string[];
  } | null>(null);

  const load = async () => {
    const rows = await adminFetch<MediaAssetRecord[]>('/api/admin/media');
    setAssets(rows);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', uploadFolder);
      fd.append('altText', uploadAlt);
      fd.append('mediaKind', uploadKind);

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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setUploadAlt('');
      await load();
      onToast('success', `Uploaded ${file.name}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplace = async (asset: MediaAssetRecord, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const token = getAdminToken();
    const res = await fetch(`/api/admin/media/${asset.id}/replace`, {
      method: 'POST',
      headers: {
        'X-Requested-With': 'TelcaAdmin',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onToast('error', data.error || 'Replace failed');
      return;
    }
    await load();
    onPublishSuccess();
    onToast('success', `Replaced file for ${asset.originalName}.`);
  };

  const handleDelete = async (asset: MediaAssetRecord, force = false) => {
    try {
      await adminFetch(`/api/admin/media/${asset.id}${force ? '?force=1' : ''}`, {
        method: 'DELETE',
      });
      setDeleteConfirm(null);
      await load();
      onToast('success', `Deleted ${asset.originalName}.`);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 409) {
        setDeleteConfirm({
          asset,
          locations: (err.data.inUseLocations as string[]) || ['Live website'],
        });
        return;
      }
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const folders = Array.from(new Set(assets.map((a) => a.folder)));
  const visibleAssets =
    folderFilter === 'all' ? assets : assets.filter((a) => a.folder === folderFilter);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
          Media &amp; Asset Library
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Upload images, logos, videos, and documents. Tracks live usage before deleting assets.
        </p>
      </div>

      <AdminPanelCard title="Upload New Media Asset">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end text-xs">
          <div className="sm:col-span-3">
            <label className="block text-neutral-500 mb-1">Folder</label>
            <input
              type="text"
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              placeholder="general, branding, services"
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-500 mb-1">Asset Type</label>
            <select
              value={uploadKind}
              onChange={(e) => setUploadKind(e.target.value as typeof uploadKind)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2"
            >
              <option value="image">Image</option>
              <option value="logo">Logo / Icon</option>
              <option value="video">Video</option>
              <option value="document">Document (PDF)</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-neutral-500 mb-1">Alt Text (Recommended for SEO)</label>
            <input
              type="text"
              value={uploadAlt}
              onChange={(e) => setUploadAlt(e.target.value)}
              placeholder="Describe the visual cleanly..."
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C8F35B] px-4 py-2 font-bold text-[#0D0E10] hover:bg-[#d8fa7d]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Select File to Upload'}</span>
              <input
                type="file"
                disabled={uploading}
                onChange={handleUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </AdminPanelCard>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFolderFilter('all')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
            folderFilter === 'all'
              ? 'border-lime-500 text-lime-600 dark:text-[#C8F35B]'
              : 'border-neutral-200 dark:border-neutral-800'
          }`}
        >
          All ({assets.length})
        </button>
        {folders.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolderFilter(f)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              folderFilter === f
                ? 'border-lime-500 text-lime-600 dark:text-[#C8F35B]'
                : 'border-neutral-200 dark:border-neutral-800'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {visibleAssets.length === 0 ? (
        <AdminPanelCard>
          <p className="py-10 text-center text-xs text-neutral-500">
            No uploaded media files yet. Upload images, logos, videos, or PDFs above.
          </p>
        </AdminPanelCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAssets.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] p-4 space-y-3"
            >
              <div>
                <div className="mb-3 flex h-36 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#0D0E10]">
                  {a.mimeType.startsWith('image/') ? (
                    <img
                      src={a.publicUrl}
                      alt={a.altText || a.originalName}
                      className="h-full w-full object-contain"
                    />
                  ) : a.mimeType.startsWith('video/') ? (
                    <Film className="h-8 w-8 text-neutral-500" />
                  ) : (
                    <FileText className="h-8 w-8 text-neutral-500" />
                  )}
                </div>
                <p className="truncate text-xs font-bold">{a.originalName}</p>
                <p className="font-mono-num text-[11px] text-neutral-500">
                  {a.folder} · {(a.sizeBytes / 1024).toFixed(1)} KB · {a.mediaKind}
                </p>
                {a.inUseLocations && a.inUseLocations.length > 0 && (
                  <p className="mt-1 text-[11px] text-lime-600 dark:text-[#C8F35B]">
                    In use: {a.inUseLocations.join(', ')}
                  </p>
                )}
              </div>

              {editing?.id === a.id ? (
                <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-2 text-xs">
                  <input
                    type="text"
                    value={editing.originalName}
                    onChange={(e) => setEditing({ ...editing, originalName: e.target.value })}
                    className="w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2 py-1"
                  />
                  <input
                    type="text"
                    value={editing.altText}
                    onChange={(e) => setEditing({ ...editing, altText: e.target.value })}
                    placeholder="Alt text..."
                    className="w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2 py-1"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminFetch(`/api/admin/media/${a.id}`, {
                          method: 'PUT',
                          body: JSON.stringify(editing),
                        });
                        setEditing(null);
                        await load();
                        onToast('success', 'Asset metadata saved.');
                      }}
                      className="rounded bg-[#C8F35B] px-2.5 py-1 font-bold text-[#0D0E10]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="rounded border border-neutral-300 dark:border-neutral-700 px-2.5 py-1"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-neutral-200 dark:border-neutral-800 pt-2.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(a.publicUrl);
                      onToast('info', `Copied URL: ${a.publicUrl}`);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-neutral-700 px-2 py-1 font-medium"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(a)}
                    className="rounded border border-neutral-200 dark:border-neutral-700 px-2 py-1 font-medium"
                  >
                    Edit
                  </button>
                  <label className="cursor-pointer rounded border border-neutral-200 dark:border-neutral-700 px-2 py-1 font-medium">
                    <span>Replace</span>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleReplace(a, file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(a, false)}
                    className="rounded p-1 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title="Asset Currently In Use"
        message={`"${deleteConfirm?.asset.originalName}" is referenced in: ${deleteConfirm?.locations.join(
          ', '
        )}. Deleting it may leave broken media on your website. Delete anyway?`}
        confirmLabel="Force Delete Asset"
        destructive
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={() => {
          if (deleteConfirm) handleDelete(deleteConfirm.asset, true);
        }}
      />
    </div>
  );
}

interface PublicUserRow {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  businessName: string;
  provider: string;
  status: string;
  createdAt: string;
  lastLoginAt: string;
}

export function WebsiteUsersModule({
  onToast,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
}) {
  const [users, setUsers] = useState<PublicUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PublicUserRow | null>(null);

  const load = async () => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const rows = await adminFetch<PublicUserRow[]>(`/api/admin/users${qs}`);
    setUsers(rows);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
          Public Website Users
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Registered visitor accounts created via the public website popup. Strictly isolated with zero Super Admin privileges.
        </p>
      </div>

      <AdminPanelCard>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search visitor name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-semibold"
          >
            Search
          </button>
        </form>
      </AdminPanelCard>

      <AdminPanelCard>
        {users.length === 0 ? (
          <p className="py-10 text-center text-xs text-neutral-500">
            No public visitor accounts registered yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500">
                  <th className="pb-2 pr-3">Name &amp; Email</th>
                  <th className="pb-2 pr-3">Method</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2 pr-3">Joined / Last Login</th>
                  <th className="pb-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-[11px] text-neutral-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-3 uppercase font-mono-num text-[11px]">{u.provider}</td>
                    <td className="py-3 pr-3 font-semibold">
                      <span
                        className={
                          u.status === 'active'
                            ? 'text-lime-600 dark:text-[#C8F35B]'
                            : 'text-red-500'
                        }
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono-num text-[11px] text-neutral-500">
                      {u.createdAt.split('T')[0]} · Last: {u.lastLoginAt.split('T')[0]}
                    </td>
                    <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                          await adminFetch(`/api/admin/users/${u.id}/status`, {
                            method: 'POST',
                            body: JSON.stringify({ status: nextStatus }),
                          });
                          await load();
                          onToast('success', `${u.email} marked ${nextStatus}.`);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-[11px]"
                      >
                        {u.status === 'active' ? (
                          <>
                            <Ban className="h-3 w-3 text-amber-500" />
                            <span>Suspend</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-lime-500" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFetch(`/api/admin/users/${u.id}/revoke-sessions`, {
                            method: 'POST',
                          });
                          onToast('info', `Revoked active sessions for ${u.email}.`);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-[11px]"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>Revoke Sessions</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        className="rounded p-1 text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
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
        open={Boolean(deleteTarget)}
        title="Delete Public User Account"
        message={`Permanently delete visitor account for ${deleteTarget?.email}?`}
        confirmLabel="Delete Account"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await adminFetch(`/api/admin/users/${deleteTarget.id}`, { method: 'DELETE' });
          setDeleteTarget(null);
          await load();
          onToast('success', 'User deleted.');
        }}
      />
    </div>
  );
}
