import { useEffect, useState } from 'react';
import {
  Archive,
  CheckSquare,
  CloudUpload,
  Download,
  Edit3,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteInquiryInFirestore,
  isFirebaseAdminReady,
  listInquiriesFromFirestore,
  syncInquiriesToFirestore,
  updateInquiryInFirestore,
} from '../../lib/firestoreDataset';
import type { InquiryRecord, InquirySourceType, InquiryStatus } from '../../shared/cmsTypes';
import { adminFetch, downloadAdminFile } from '../adminApi';
import { AdminPanelCard, ConfirmDialog } from '../AdminUi';

const STATUS_LIST: InquiryStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Meeting Scheduled',
  'Converted',
  'Not Interested',
  'Spam',
];

const SOURCE_LABELS: Record<InquirySourceType, string> = {
  contact_form: 'Contact Form',
  free_audit: 'Free Audit',
  free_consultation: 'Free Consultation',
  custom_inquiry: 'Custom Scope',
  other_form: 'Other Form',
};

export function InquiriesCrmModule({
  onToast,
  initialFormFilter,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  initialFormFilter?: string;
}) {
  const [items, setItems] = useState<InquiryRecord[]>([]);
  const [statusCounts, setStatusCounts] = useState<Array<{ status: string; count: number }>>([]);
  const [sourceCounts, setSourceCounts] = useState<Array<{ sourceType: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [archivedTab, setArchivedTab] = useState<'0' | '1'>('0');
  const [sortBy, setSortBy] = useState('date_desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeRecord, setActiveRecord] = useState<InquiryRecord | null>(null);
  const [editingFields, setEditingFields] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ item: InquiryRecord; permanent: boolean } | null>(null);

  const [syncingFirebase, setSyncingFirebase] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        source: sourceFilter,
        archived: archivedTab,
        sort: sortBy,
      });
      if (search.trim()) qs.set('search', search.trim());
      const res = await adminFetch<{
        items: InquiryRecord[];
        statusCounts: Array<{ status: string; count: number }>;
        sourceCounts: Array<{ sourceType: string; count: number }>;
      }>(`/api/admin/inquiries?${qs.toString()}`);

      let mergedItems = res.items;
      try {
        if (await isFirebaseAdminReady()) {
          const fbItems = await listInquiriesFromFirestore(100);
          const localRefs = new Set(res.items.map((x) => x.referenceId.toUpperCase()));
          const fbExtras = fbItems.filter((f) => {
            if (localRefs.has(f.referenceId.toUpperCase())) return false;
            if (archivedTab === '1' && !f.archived) return false;
            if (archivedTab === '0' && f.archived) return false;
            if (statusFilter !== 'all' && f.status !== statusFilter) return false;
            if (sourceFilter !== 'all' && f.sourceType !== sourceFilter) return false;
            return true;
          });
          if (fbExtras.length > 0) {
            mergedItems = [...fbExtras, ...res.items];
          }
        }
      } catch {
        // Keep local server items if Firestore read is unavailable
      }

      const filtered = initialFormFilter
        ? mergedItems.filter((i) => i.formSlug === initialFormFilter)
        : mergedItems;

      setItems(filtered);
      setStatusCounts(res.statusCounts);
      setSourceCounts(res.sourceCounts);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, sourceFilter, archivedTab, sortBy, initialFormFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const handleSaveInquiry = async () => {
    if (!activeRecord) return;
    try {
      await adminFetch(`/api/admin/inquiries/${activeRecord.id}`, {
        method: 'PUT',
        body: JSON.stringify(activeRecord),
      });
      if (await isFirebaseAdminReady()) {
        await updateInquiryInFirestore(activeRecord).catch(() => {});
      }
      setEditingFields(false);
      await load();
      onToast('success', `Saved changes for ${activeRecord.referenceId}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleStatusQuickChange = async (item: InquiryRecord, nextStatus: InquiryStatus) => {
    try {
      await adminFetch(`/api/admin/inquiries/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (await isFirebaseAdminReady()) {
        await updateInquiryInFirestore({ referenceId: item.referenceId, status: nextStatus }).catch(() => {});
      }
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x)));
      if (activeRecord?.id === item.id) {
        setActiveRecord({ ...activeRecord, status: nextStatus });
      }
      onToast('success', `${item.referenceId} marked ${nextStatus}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleArchiveToggle = async (item: InquiryRecord) => {
    const endpoint = item.archived
      ? `/api/admin/inquiries/${item.id}/restore`
      : `/api/admin/inquiries/${item.id}/archive`;
    await adminFetch(endpoint, { method: 'POST' });
    if (await isFirebaseAdminReady()) {
      await updateInquiryInFirestore({
        referenceId: item.referenceId,
        archived: !item.archived,
      }).catch(() => {});
    }
    if (activeRecord?.id === item.id) setActiveRecord(null);
    await load();
    onToast('success', item.archived ? 'Inquiry restored from archive.' : 'Inquiry archived.');
  };

  const handleSyncToFirebase = async () => {
    setSyncingFirebase(true);
    try {
      if (!(await isFirebaseAdminReady())) {
        onToast(
          'info',
          'Sign in with your authorized Google account in /admin or Backup & Restore to sync inquiries to Firebase Firestore.'
        );
        return;
      }
      const count = await syncInquiriesToFirestore(items);
      onToast('success', `Synced ${count} inquiry record${count === 1 ? '' : 's'} to Firebase Firestore.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Firebase sync failed');
    } finally {
      setSyncingFirebase(false);
    }
  };

  const exportCsv = () => {
    const qs = selectedIds.length > 0 ? `?ids=${encodeURIComponent(selectedIds.join(','))}` : '';
    downloadAdminFile(`/api/admin/inquiries/export${qs}`, 'telca-inquiries.csv');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Inquiries &amp; Leads CRM
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Real-time inbox for Contact, Free Business Audit, Free Consultation, and Custom Scope forms.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingFirebase}
            onClick={handleSyncToFirebase}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] px-3 py-2 text-xs font-semibold hover:border-lime-500 disabled:opacity-60"
          >
            <CloudUpload className="h-3.5 w-3.5 text-lime-600 dark:text-[#C8F35B]" />
            <span>{syncingFirebase ? 'Syncing...' : 'Sync to Firebase'}</span>
          </button>
          <button
            type="button"
            onClick={() => setArchivedTab((v) => (v === '0' ? '1' : '0'))}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              archivedTab === '1'
                ? 'border-amber-500 text-amber-500 bg-amber-500/10'
                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
            }`}
          >
            {archivedTab === '1' ? 'Viewing Archived' : 'View Archived'}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-3.5 py-2 text-xs font-bold text-[#0D0E10]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{selectedIds.length > 0 ? `Export (${selectedIds.length})` : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {STATUS_LIST.map((st) => {
          const cnt = statusCounts.find((s) => s.status === st)?.count || 0;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(statusFilter === st ? 'all' : st)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                statusFilter === st
                  ? 'border-lime-500 bg-lime-500/10'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
              }`}
            >
              <p className="truncate text-[11px] font-medium text-neutral-500">{st}</p>
              <p className="mt-1 font-mono-num text-lg font-bold text-neutral-900 dark:text-neutral-100">
                {cnt}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <AdminPanelCard>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-5">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search name, business, WhatsApp, city, ref ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="all">All Sources ({sourceCounts.reduce((a, b) => a + b.count, 0)})</option>
            {Object.entries(SOURCE_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="status">Sort by Status</option>
            <option value="source">Sort by Source</option>
            <option value="service">Sort by Service</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold hover:border-lime-500"
          >
            Search
          </button>
        </form>
      </AdminPanelCard>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={activeRecord ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <AdminPanelCard>
            {loading ? (
              <p className="py-10 text-center text-xs text-neutral-500">Loading inquiries...</p>
            ) : items.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  No matching inquiries recorded yet
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  All real submissions from Contact, Free Audit, Free Consultation, and Custom Scope forms appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500">
                      <th className="pb-2.5 pr-2">
                        <button type="button" onClick={toggleAll} aria-label="Select all inquiries">
                          {selectedIds.length === items.length ? (
                            <CheckSquare className="h-4 w-4 text-lime-500" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </th>
                      <th className="pb-2.5 pr-3">Lead / Business</th>
                      <th className="pb-2.5 pr-3">Source &amp; Service</th>
                      <th className="pb-2.5 pr-3">Status</th>
                      <th className="pb-2.5 pr-3">Date</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-neutral-50 dark:hover:bg-white/[0.02] ${
                          activeRecord?.id === item.id ? 'bg-lime-500/5' : ''
                        }`}
                      >
                        <td className="py-3 pr-2">
                          <button type="button" onClick={() => toggleSelect(item.id)}>
                            {selectedIds.includes(item.id) ? (
                              <CheckSquare className="h-4 w-4 text-lime-500" />
                            ) : (
                              <Square className="h-4 w-4 text-neutral-400" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveRecord(item);
                              setEditingFields(false);
                            }}
                            className="text-left"
                          >
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                              {item.fullName}
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              {item.businessName || '—'} · {item.city || 'Pakistan'}
                            </p>
                            <p className="font-mono-num text-[10px] text-neutral-400">
                              {item.referenceId}
                            </p>
                          </button>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-neutral-800 dark:text-neutral-200">
                            {SOURCE_LABELS[item.sourceType] || item.sourceType}
                          </p>
                          <p className="text-[11px] text-neutral-500">{item.service || 'General'}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <select
                            value={item.status}
                            onChange={(e) =>
                              handleStatusQuickChange(item, e.target.value as InquiryStatus)
                            }
                            aria-label={`Change status for ${item.fullName}`}
                            className="rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-2 py-1 text-[11px] font-semibold"
                          >
                            {STATUS_LIST.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 pr-3 font-mono-num text-[11px] text-neutral-500 whitespace-nowrap">
                          {item.createdAt.split('T')[0]}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveRecord(item);
                              setEditingFields(false);
                            }}
                            className="rounded border border-neutral-200 dark:border-neutral-700 px-2 py-1 text-[11px] font-semibold hover:border-lime-500"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchiveToggle(item)}
                            title={item.archived ? 'Restore from archive' : 'Archive'}
                            className="rounded p-1 text-neutral-500 hover:text-amber-500"
                          >
                            {item.archived ? (
                              <RotateCcw className="h-3.5 w-3.5 inline" />
                            ) : (
                              <Archive className="h-3.5 w-3.5 inline" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({ item, permanent: item.archived })
                            }
                            title="Delete"
                            className="rounded p-1 text-neutral-500 hover:text-red-500"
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
        </div>

        {/* Detail Drawer / Column */}
        {activeRecord && (
          <div className="lg:col-span-5">
            <AdminPanelCard
              title={activeRecord.fullName}
              subtitle={`${activeRecord.referenceId} · Submitted ${new Date(
                activeRecord.createdAt
              ).toLocaleString()}`}
              action={
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingFields((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1 text-xs font-medium"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{editingFields ? 'Done Editing' : 'Edit Fields'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRecord(null)}
                    aria-label="Close inquiry details"
                    className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              }
            >
              <div className="space-y-4 text-xs">
                {editingFields ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] text-neutral-500">Full Name</label>
                      <input
                        type="text"
                        value={activeRecord.fullName}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, fullName: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">Business Name</label>
                      <input
                        type="text"
                        value={activeRecord.businessName}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, businessName: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">WhatsApp Number</label>
                      <input
                        type="text"
                        value={activeRecord.whatsappNumber}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, whatsappNumber: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">Email</label>
                      <input
                        type="email"
                        value={activeRecord.email}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, email: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">City</label>
                      <input
                        type="text"
                        value={activeRecord.city}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, city: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-500">Industry</label>
                      <input
                        type="text"
                        value={activeRecord.industry}
                        onChange={(e) =>
                          setActiveRecord({ ...activeRecord, industry: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                ) : (
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-b border-neutral-200 dark:border-neutral-800 pb-4">
                    <div>
                      <dt className="text-[11px] text-neutral-500">Business</dt>
                      <dd className="font-semibold">{activeRecord.businessName || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">Industry</dt>
                      <dd>{activeRecord.industry || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">WhatsApp / Phone</dt>
                      <dd className="font-mono-num font-semibold">{activeRecord.whatsappNumber || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">Email</dt>
                      <dd className="break-all">{activeRecord.email || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">City &amp; Country</dt>
                      <dd>
                        {activeRecord.city || '—'}, {activeRecord.country}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">Service &amp; Budget</dt>
                      <dd>
                        {activeRecord.service || '—'}{' '}
                        {activeRecord.monthlyBudget ? `· ${activeRecord.monthlyBudget}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">Landing Page</dt>
                      <dd className="font-mono-num">{activeRecord.landingPage || '/'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-neutral-500">UTM Attribution</dt>
                      <dd className="font-mono-num">
                        {[activeRecord.utmSource, activeRecord.utmMedium, activeRecord.utmCampaign]
                          .filter(Boolean)
                          .join(' / ') || 'Direct / Organic'}
                      </dd>
                    </div>
                  </dl>
                )}

                <div>
                  <p className="text-[11px] font-semibold text-neutral-500 mb-1">
                    Submitted Message / Challenge
                  </p>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0D0E10] p-3 leading-relaxed">
                    {activeRecord.message || activeRecord.challenge || 'No additional message provided.'}
                  </div>
                </div>

                {activeRecord.extraFields &&
                  Object.keys(activeRecord.extraFields).length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold text-neutral-500 mb-1">
                        Additional Form Fields
                      </p>
                      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 space-y-1">
                        {Object.entries(activeRecord.extraFields).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <span className="text-neutral-500">{k}</span>
                            <span className="font-medium text-right break-all">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Pipeline Status
                  </label>
                  <select
                    value={activeRecord.status}
                    onChange={(e) =>
                      setActiveRecord({
                        ...activeRecord,
                        status: e.target.value as InquiryStatus,
                      })
                    }
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2 text-xs font-semibold"
                  >
                    {STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Internal Notes &amp; Follow-up Log
                  </label>
                  <textarea
                    rows={4}
                    value={activeRecord.notes}
                    onChange={(e) =>
                      setActiveRecord({ ...activeRecord, notes: e.target.value })
                    }
                    placeholder="Add internal discovery notes, WhatsApp call summary, or next action..."
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveInquiry}
                    className="rounded-lg bg-[#C8F35B] px-4 py-2 text-xs font-bold text-[#0D0E10]"
                  >
                    Save Status &amp; Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchiveToggle(activeRecord)}
                    className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-semibold"
                  >
                    {activeRecord.archived ? 'Restore Inquiry' : 'Archive'}
                  </button>
                </div>
              </div>
            </AdminPanelCard>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={deleteConfirm?.permanent ? 'Permanently Delete Inquiry' : 'Delete Inquiry'}
        message={
          deleteConfirm?.permanent
            ? `Permanently delete inquiry ${deleteConfirm.item.referenceId}? This cannot be undone.`
            : `Delete inquiry ${deleteConfirm?.item.referenceId} from active lists?`
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={async () => {
          if (!deleteConfirm) return;
          const qs = deleteConfirm.permanent ? '?permanent=1' : '';
          await adminFetch(`/api/admin/inquiries/${deleteConfirm.item.id}${qs}`, {
            method: 'DELETE',
          });
          if (deleteConfirm.permanent && (await isFirebaseAdminReady())) {
            await deleteInquiryInFirestore(deleteConfirm.item.referenceId).catch(() => {});
          }
          if (activeRecord?.id === deleteConfirm.item.id) setActiveRecord(null);
          setDeleteConfirm(null);
          await load();
          onToast('success', 'Inquiry deleted.');
        }}
      />
    </div>
  );
}
