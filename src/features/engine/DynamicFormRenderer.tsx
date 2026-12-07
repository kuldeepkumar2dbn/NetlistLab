import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Select, Textarea } from '../../components/ui';
import { ProjectTypeField } from '../../lib/types';
import { DynamicFieldValue, DynamicValuesMap } from './schemaBuilder';

interface DynamicFormRendererProps {
  fields: ProjectTypeField[];
  values: DynamicValuesMap;
  errors: Record<string, string>;
  onChange: (fieldKey: string, value: DynamicFieldValue) => void;
}

const SECTION_TITLES: Record<string, string> = {
  overview: 'Project Overview',
  technical: 'Technical Specifications',
  media: 'Media & Demonstrations',
  outcomes: 'Challenges & Learning Outcomes',
  details: 'Additional Details',
};

export function DynamicFormRenderer({
  fields,
  values,
  errors,
  onChange,
}: DynamicFormRendererProps) {
  if (fields.length === 0) {
    return null;
  }

  const sections = Array.from(new Set(fields.map((f) => f.display_section || 'details')));

  return (
    <div className="space-y-6">
      {sections.map((sectionKey) => {
        const sectionFields = fields
          .filter((f) => (f.display_section || 'details') === sectionKey)
          .sort((a, b) => a.display_order - b.display_order);

        return (
          <Card key={sectionKey} padding="lg" className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">
              {SECTION_TITLES[sectionKey] ?? sectionKey}
            </h2>

            {sectionFields.map((field) => {
              const val = values[field.field_key];
              const error = errors[field.field_key];

              if (field.field_type === 'boolean') {
                return (
                  <div key={field.id} className="flex items-start gap-3">
                    <input
                      id={field.field_key}
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => onChange(field.field_key, e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <div>
                      <label
                        htmlFor={field.field_key}
                        className="text-sm font-medium text-slate-800"
                      >
                        {field.label}
                      </label>
                      {field.help_text && (
                        <p className="text-xs text-slate-500">{field.help_text}</p>
                      )}
                    </div>
                  </div>
                );
              }

              if (field.field_type === 'select') {
                const options = (field.validation_rules?.options ?? []).map((o) => ({
                  value: o,
                  label: o,
                }));
                return (
                  <Select
                    key={field.id}
                    label={field.label}
                    name={field.field_key}
                    required={field.is_required}
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onChange(field.field_key, e.target.value)}
                    options={options}
                    placeholder={field.placeholder ?? 'Select an option'}
                    error={error}
                    helperText={field.help_text ?? undefined}
                  />
                );
              }

              if (field.field_type === 'list') {
                const items = Array.isArray(val) ? (val as string[]) : [];
                return (
                  <div key={field.id} className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">
                      {field.label}
                      {field.is_required && <span className="ml-1 text-red-600">*</span>}
                    </label>
                    {field.help_text && <p className="text-xs text-slate-500">{field.help_text}</p>}

                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Input
                            value={item}
                            placeholder={field.placeholder ?? 'Enter item...'}
                            onChange={(e) => {
                              const next = [...items];
                              next[idx] = e.target.value;
                              onChange(field.field_key, next);
                            }}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Remove item"
                            onClick={() => {
                              const next = items.filter((_, i) => i !== idx);
                              onChange(field.field_key, next);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-slate-500" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => onChange(field.field_key, [...items, ''])}
                    >
                      Add Item
                    </Button>
                    {error && (
                      <p className="text-sm text-red-600" role="alert">
                        {error}
                      </p>
                    )}
                  </div>
                );
              }

              if (field.field_type === 'key_value_list') {
                const rows = Array.isArray(val)
                  ? (val as Array<{ key: string; value: string }>)
                  : [];
                return (
                  <div key={field.id} className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">
                      {field.label}
                      {field.is_required && <span className="ml-1 text-red-600">*</span>}
                    </label>
                    {field.help_text && <p className="text-xs text-slate-500">{field.help_text}</p>}

                    <div className="space-y-2">
                      {rows.map((row, idx) => (
                        <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-5">
                            <Input
                              value={row.key}
                              placeholder="Item / Component"
                              onChange={(e) => {
                                const next = [...rows];
                                next[idx] = { ...row, key: e.target.value };
                                onChange(field.field_key, next);
                              }}
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <Input
                              value={row.value}
                              placeholder="Quantity / Specification"
                              onChange={(e) => {
                                const next = [...rows];
                                next[idx] = { ...row, value: e.target.value };
                                onChange(field.field_key, next);
                              }}
                            />
                          </div>
                          <div className="flex items-center sm:col-span-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Remove row"
                              onClick={() => {
                                const next = rows.filter((_, i) => i !== idx);
                                onChange(field.field_key, next);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-slate-500" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => onChange(field.field_key, [...rows, { key: '', value: '' }])}
                    >
                      Add Row
                    </Button>
                    {error && (
                      <p className="text-sm text-red-600" role="alert">
                        {error}
                      </p>
                    )}
                  </div>
                );
              }

              if (
                field.field_type === 'textarea' ||
                field.field_type === 'markdown' ||
                field.field_type === 'code_snippet'
              ) {
                return (
                  <Textarea
                    key={field.id}
                    label={field.label}
                    name={field.field_key}
                    required={field.is_required}
                    rows={field.field_type === 'code_snippet' ? 6 : 4}
                    className={field.field_type === 'code_snippet' ? 'font-mono text-xs' : ''}
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onChange(field.field_key, e.target.value)}
                    placeholder={field.placeholder ?? undefined}
                    helperText={field.help_text ?? undefined}
                    error={error}
                  />
                );
              }

              return (
                <Input
                  key={field.id}
                  label={field.label}
                  name={field.field_key}
                  type={
                    field.field_type === 'number'
                      ? 'number'
                      : field.field_type === 'url'
                        ? 'url'
                        : 'text'
                  }
                  required={field.is_required}
                  value={val !== undefined ? String(val) : ''}
                  onChange={(e) =>
                    onChange(
                      field.field_key,
                      field.field_type === 'number' ? Number(e.target.value) : e.target.value,
                    )
                  }
                  placeholder={field.placeholder ?? undefined}
                  helperText={field.help_text ?? undefined}
                  error={error}
                />
              );
            })}
          </Card>
        );
      })}
    </div>
  );
}
