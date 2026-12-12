import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type { FormConfigRecord, FormFieldConfig, FormFieldType } from '../../shared/cmsTypes';
import { adminFetch, downloadAdminFile } from '../adminApi';
import { AdminPanelCard } from '../AdminUi';

const FIELD_TYPES: FormFieldType[] = [
  'text',
  'email',
  'phone',
  'textarea',
  'select',
  'radio',
  'checkbox',
  'url',
];

export function FormManagementModule({
  onToast,
  onPublishSuccess,
  onViewFormSubmissions,
}: {
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
  onPublishSuccess: () => void;
  onViewFormSubmissions: (formSlug: string) => void;
}) {
  const [forms, setForms] = useState<FormConfigRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const list = await adminFetch<FormConfigRecord[]>('/api/admin/forms');
    setForms(list);
    if (!selectedId && list.length > 0) setSelectedId(list[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const active = forms.find((f) => f.id === selectedId) || null;

  const updateActive = (patch: Partial<FormConfigRecord>) => {
    if (!active) return;
    setForms((prev) => prev.map((f) => (f.id === active.id ? { ...f, ...patch } : f)));
  };

  const updateField = (idx: number, patch: Partial<FormFieldConfig>) => {
    if (!active) return;
    const next = [...active.fields];
    next[idx] = { ...next[idx], ...patch };
    updateActive({ fields: next });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    if (!active) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= active.fields.length) return;
    const copy = [...active.fields];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    updateActive({ fields: copy.map((f, i) => ({ ...f, orderIndex: i })) });
  };

  const addField = () => {
    if (!active) return;
    const nextField: FormFieldConfig = {
      id: `fld-${Date.now()}`,
      name: `customField${active.fields.length + 1}`,
      label: 'New Field',
      type: 'text',
      placeholder: 'Enter details...',
      required: false,
      orderIndex: active.fields.length,
    };
    updateActive({ fields: [...active.fields, nextField] });
  };

  const handleSave = async () => {
    if (!active) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/forms/${active.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: active.title,
          description: active.description,
          submitLabel: active.submitLabel,
          successMessage: active.successMessage,
          destinationType: active.destinationType,
          destinationValue: active.destinationValue,
          enabled: active.enabled,
          fields: active.fields.map((f, i) => ({ ...f, orderIndex: i })),
        }),
      });
      await load();
      onPublishSuccess();
      onToast('success', `Saved and published "${active.title}".`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-neutral-900 dark:text-neutral-100">
            Form Management
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Configure Contact, Free Business Audit, Free Consultation, and Custom Inquiry forms, fields, validation, and destinations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadAdminFile('/api/admin/inquiries/export', 'telca-all-form-submissions.csv')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A] px-3.5 py-2 text-xs font-semibold hover:border-lime-500"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export All Submissions</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2.5">
          {forms.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedId(f.id)}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                f.id === selectedId
                  ? 'border-lime-500 bg-lime-500/5'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  {f.title}
                </span>
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    f.enabled ? 'text-lime-600 dark:text-[#C8F35B]' : 'text-amber-500'
                  }`}
                >
                  {f.enabled ? 'Active' : 'Paused'}
                </span>
              </div>
              <p className="mt-1 font-mono-num text-[11px] text-neutral-500">
                /{f.slug} · {f.fields.length} fields · {f.submissionCount ?? 0} submissions
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8">
          {active && (
            <AdminPanelCard
              title={active.title}
              subtitle={`Endpoint slug: ${active.slug} · ${active.submissionCount ?? 0} saved submissions`}
              action={
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onViewFormSubmissions(active.slug)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold hover:border-lime-500"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View Submissions</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F35B] px-4 py-1.5 text-xs font-bold text-[#0D0E10]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
                  </button>
                </div>
              }
            >
              <div className="space-y-5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-neutral-500 mb-1">Form Title</label>
                    <input
                      type="text"
                      value={active.title}
                      onChange={(e) => updateActive({ title: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1">Submit Button Label</label>
                    <input
                      type="text"
                      value={active.submitLabel}
                      onChange={(e) => updateActive({ submitLabel: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-neutral-500 mb-1">Description</label>
                    <input
                      type="text"
                      value={active.description}
                      onChange={(e) => updateActive({ description: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-neutral-500 mb-1">Success Confirmation Message</label>
                    <textarea
                      rows={2}
                      value={active.successMessage}
                      onChange={(e) => updateActive({ successMessage: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1">Submission Destination</label>
                    <select
                      value={active.destinationType}
                      onChange={(e) =>
                        updateActive({
                          destinationType: e.target.value as FormConfigRecord['destinationType'],
                        })
                      }
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-3 py-2"
                    >
                      <option value="database">Database CRM Only</option>
                      <option value="database_and_email">Database CRM + Configured Email Webhook</option>
                      <option value="database_and_whatsapp">Database CRM + WhatsApp Redirect Prompt</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1">Notification Target / Label</label>
                    <input
                      type="text"
                      value={active.destinationValue}
                      onChange={(e) => updateActive({ destinationValue: e.target.value })}
                      className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={active.enabled}
                    onChange={(e) => updateActive({ enabled: e.target.checked })}
                    className="accent-lime-500"
                  />
                  <span>Enable this form on the public website</span>
                </label>

                <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold">Form Fields ({active.fields.length})</p>
                    <button
                      type="button"
                      onClick={addField}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-1.5 text-xs font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Field</span>
                    </button>
                  </div>

                  {active.fields.map((fld, idx) => (
                    <div
                      key={fld.id}
                      className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                        <input
                          type="text"
                          value={fld.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                          placeholder="Field Label"
                          className="sm:col-span-4 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 font-semibold"
                        />
                        <input
                          type="text"
                          value={fld.name}
                          onChange={(e) =>
                            updateField(idx, {
                              name: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
                            })
                          }
                          placeholder="fieldKey"
                          className="sm:col-span-3 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5 font-mono-num"
                        />
                        <select
                          value={fld.type}
                          onChange={(e) =>
                            updateField(idx, { type: e.target.value as FormFieldType })
                          }
                          className="sm:col-span-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D0E10] px-2 py-1.5"
                        >
                          {FIELD_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <label className="sm:col-span-1 inline-flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={fld.required}
                            onChange={(e) => updateField(idx, { required: e.target.checked })}
                            className="accent-lime-500"
                          />
                          <span>Req</span>
                        </label>
                        <div className="sm:col-span-2 flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveField(idx, -1)}
                            className="rounded p-1 text-neutral-500 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === active.fields.length - 1}
                            onClick={() => moveField(idx, 1)}
                            className="rounded p-1 text-neutral-500 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActive({
                                fields: active.fields.filter((_, i) => i !== idx),
                              })
                            }
                            className="rounded p-1 text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={fld.placeholder || ''}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                          placeholder="Placeholder text"
                          className="rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                        />
                        {(fld.type === 'select' || fld.type === 'radio') && (
                          <input
                            type="text"
                            value={(fld.options || []).join(', ')}
                            onChange={(e) =>
                              updateField(idx, {
                                options: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Comma-separated options"
                            className="rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2.5 py-1.5"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </AdminPanelCard>
          )}
        </div>
      </div>
    </div>
  );
}
