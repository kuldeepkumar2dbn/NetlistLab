import { useEffect, useState } from 'react';
import { Badge, Card } from '../../components/ui';
import { fetchFieldsForProjectType, fetchProjectTypes } from '../../features/engine/fieldConfigs';
import { getCategories } from '../../features/projects/projectService';
import { ProjectType, ProjectTypeField } from '../../lib/types';

export function AdminCategoriesPage() {
  const categories = getCategories();
  const [projectTypes, setProjectTypes] = useState<ProjectType[]>([]);
  const [selectedType, setSelectedType] = useState<ProjectType | null>(null);
  const [fields, setFields] = useState<ProjectTypeField[]>([]);

  useEffect(() => {
    fetchProjectTypes().then((types) => {
      setProjectTypes(types);
      if (types[0]) setSelectedType(types[0]);
    });
  }, []);

  useEffect(() => {
    if (!selectedType) return;
    fetchFieldsForProjectType(selectedType).then(setFields);
  }, [selectedType]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Categories & Universal Project Engine</h1>
        <p className="mt-1 text-sm text-foreground-secondary">
          Inspect active discovery categories and configurable project-type field schemas.
        </p>
      </div>

      <Card padding="lg">
        <h2 className="text-lg font-semibold text-foreground">Discovery Categories</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {categories.map((c) => (
            <div key={c.id} className="rounded-lg border border-border p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{c.name}</span>
                <Badge variant="neutral">/{c.slug}</Badge>
              </div>
              {c.description && <p className="mt-1 text-xs text-muted">{c.description}</p>}
            </div>
          ))}
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Project Type Field Schemas</h2>
          <p className="text-xs text-muted">
            Each project type drives its submission form, Zod validation, and detail page layout.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {projectTypes.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => setSelectedType(pt)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                selectedType?.id === pt.id
                  ? 'border-primary bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle'
              }`}
            >
              {pt.name}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase text-muted">
              <tr>
                <th className="px-4 py-2.5">Key</th>
                <th className="px-4 py-2.5">Label</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Section</th>
                <th className="px-4 py-2.5">Required</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {fields.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-2.5 font-mono text-xs text-foreground-secondary">{f.field_key}</td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{f.label}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant="neutral">{f.field_type}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-foreground-secondary">{f.display_section}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={f.is_required ? 'primary' : 'neutral'}>
                      {f.is_required ? 'Required' : 'Optional'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
