import { CheckCircle2, ExternalLink } from 'lucide-react';
import { Badge, Card } from '../../components/ui';
import { FieldType, ProjectTypeField } from '../../lib/types';
import { isValidHttpUrl } from '../../lib/validation';
import { ENGINE_SECTION_TITLES } from './fieldConfigs';
import { DynamicFieldValue, DynamicValuesMap } from './schemaBuilder';

interface DynamicDetailRendererProps {
  fields: ProjectTypeField[];
  values: DynamicValuesMap;
}

export function DynamicFieldValueDisplay({
  fieldType,
  value,
  fieldKey,
}: {
  fieldType: FieldType;
  value: DynamicFieldValue;
  fieldKey?: string;
}) {
  if (fieldType === 'boolean') {
    return <Badge variant={value ? 'primary' : 'neutral'}>{value ? 'Yes' : 'No'}</Badge>;
  }

  if (fieldType === 'url' && typeof value === 'string' && isValidHttpUrl(value)) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <span className="break-all">{value}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </a>
    );
  }

  if (fieldType === 'list' && Array.isArray(value)) {
    return (
      <ul className="space-y-1.5 text-sm text-foreground-secondary">
        {(value as string[]).map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (fieldType === 'key_value_list' && Array.isArray(value)) {
    const rows = value as Array<{ key: string; value: string }>;
    return (
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border text-sm">
          <tbody className="divide-y divide-border bg-card">
            {rows.map((row, idx) => (
              <tr key={idx}>
                <td className="px-4 py-2.5 font-medium text-foreground">{row.key}</td>
                <td className="px-4 py-2.5 text-foreground-secondary">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (fieldType === 'code_snippet') {
    return (
      <pre className="overflow-x-auto rounded-lg border border-border bg-slate-900 p-4 font-mono text-xs text-slate-100">
        <code>{String(value)}</code>
      </pre>
    );
  }

  if (fieldKey === 'input_output_examples' && typeof value === 'string') {
    return (
      <div className="whitespace-pre-line rounded-lg border border-border bg-surface-subtle p-4 font-mono text-xs leading-relaxed text-foreground">
        {value}
      </div>
    );
  }

  return <p className="whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">{String(value)}</p>;
}

export function DynamicDetailRenderer({ fields, values }: DynamicDetailRendererProps) {
  const populatedFields = fields.filter((f) => {
    const val = values[f.field_key];
    if (val === undefined || val === null || val === '') return false;
    if (Array.isArray(val) && val.length === 0) return false;
    return true;
  });

  if (populatedFields.length === 0) return null;

  const sections = Array.from(new Set(populatedFields.map((f) => f.display_section || 'details')));

  return (
    <div className="space-y-6">
      {sections.map((sectionKey) => {
        const sectionFields = populatedFields
          .filter((f) => (f.display_section || 'details') === sectionKey)
          .sort((a, b) => a.display_order - b.display_order);

        return (
          <Card key={sectionKey} padding="lg" className="space-y-5">
            <h2 className="text-xl font-semibold text-foreground">
              {ENGINE_SECTION_TITLES[sectionKey] ?? sectionKey}
            </h2>
            {sectionFields.map((field) => (
              <div
                key={field.id}
                className="space-y-2 border-t border-border pt-4 first:border-t-0 first:pt-0"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {field.label}
                </h3>
                <DynamicFieldValueDisplay
                  fieldType={field.field_type}
                  value={values[field.field_key]!}
                  fieldKey={field.field_key}
                />
              </div>
            ))}
          </Card>
        );
      })}
    </div>
  );
}
