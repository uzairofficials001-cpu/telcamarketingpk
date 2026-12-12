import type { FormConfigRecord, FormFieldConfig } from '../shared/cmsTypes';

export function getCustomFieldsForForm(
  formConfig: FormConfigRecord | undefined,
  builtInFieldNames: string[]
): FormFieldConfig[] {
  if (!formConfig?.fields || !Array.isArray(formConfig.fields)) return [];
  const builtIn = new Set(builtInFieldNames);
  return [...formConfig.fields]
    .filter((f) => f && f.name && !builtIn.has(f.name))
    .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function validateCustomFormFields(
  customFields: FormFieldConfig[],
  values: Record<string, string>
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of customFields) {
    const val = (values[field.name] || '').trim();
    if (field.required && (!val || (field.type === 'checkbox' && val !== 'Yes'))) {
      errors[`extra_${field.name}`] = `${field.label} is required.`;
      continue;
    }
    if (val && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errors[`extra_${field.name}`] = `Please enter a valid email for ${field.label}.`;
    }
    if (val && field.type === 'phone' && !/^\+?[0-9]{7,18}$/.test(val.replace(/[\s\-()]/g, ''))) {
      errors[`extra_${field.name}`] = `Please enter a valid phone number for ${field.label}.`;
    }
  }
  return errors;
}

export function DynamicExtraFields({
  fields,
  values,
  errors,
  onChange,
  idPrefix,
}: {
  fields: FormFieldConfig[];
  values: Record<string, string>;
  errors: Record<string, string>;
  onChange: (fieldName: string, value: string) => void;
  idPrefix: string;
}) {
  if (fields.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const inputId = `${idPrefix}-extra-${field.name}`;
        const val = values[field.name] || '';
        const err = errors[`extra_${field.name}`];
        const isFull = field.type === 'textarea' || field.type === 'checkbox' || field.type === 'radio';

        return (
          <div key={field.id} className={isFull ? 'sm:col-span-2' : undefined}>
            {field.type !== 'checkbox' && (
              <label htmlFor={inputId} className="block text-xs font-semibold text-[#CFCAC0]">
                {field.label}
                {field.required && <span className="ml-1 text-[#C8F35B]">*</span>}
              </label>
            )}

            {field.type === 'textarea' ? (
              <textarea
                id={inputId}
                rows={3}
                placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                value={val}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
              />
            ) : field.type === 'select' ? (
              <select
                id={inputId}
                value={val}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] focus:border-[#C8F35B] focus:outline-none"
              >
                <option value="">Select {field.label}...</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === 'radio' ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {(field.options || []).map((opt) => (
                  <label
                    key={opt}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      val === opt
                        ? 'border-[#C8F35B] bg-[#C8F35B]/10 text-[#C8F35B]'
                        : 'border-[#2A2D32] bg-[#15171A] text-[#CFCAC0]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={inputId}
                      value={opt}
                      checked={val === opt}
                      onChange={() => onChange(field.name, opt)}
                      className="accent-[#C8F35B]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : field.type === 'checkbox' ? (
              <label className="mt-1 flex items-center gap-2.5 text-xs text-[#CFCAC0] cursor-pointer">
                <input
                  id={inputId}
                  type="checkbox"
                  checked={val === 'Yes'}
                  onChange={(e) => onChange(field.name, e.target.checked ? 'Yes' : '')}
                  className="h-4 w-4 rounded border-[#2E3238] bg-[#15171A] accent-[#C8F35B]"
                />
                <span>
                  {field.label}
                  {field.required && <span className="ml-1 text-[#C8F35B]">*</span>}
                </span>
              </label>
            ) : (
              <input
                id={inputId}
                type={field.type === 'phone' ? 'tel' : field.type === 'url' ? 'url' : field.type === 'email' ? 'email' : 'text'}
                placeholder={field.placeholder || ''}
                value={val}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#2A2D32] bg-[#15171A] px-3.5 py-2.5 text-sm text-[#F3EFE7] placeholder:text-[#68645D] focus:border-[#C8F35B] focus:outline-none"
              />
            )}

            {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}
