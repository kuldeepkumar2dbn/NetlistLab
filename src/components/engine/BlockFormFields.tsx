import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Textarea } from '../ui';
import type { EngineBlockConfig } from '../../config/project-engine.ts';
import { parseEmbedUrl } from '../../lib/embed-parser';

interface BlockFormFieldsProps {
  blocks: EngineBlockConfig[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  onChange: (blockId: string, value: unknown) => void;
}

export function BlockFormFields({ blocks, values, errors, onChange }: BlockFormFieldsProps) {
  return (
    <div className="space-y-6">
      {blocks.map((block) => {
        const val = values[block.id];
        const error = errors[block.id];

        return (
          <Card key={block.id} padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {block.label}
                  {block.required && <span className="ml-1 text-red-600 dark:text-red-400">*</span>}
                </h3>
                {block.description && (
                  <p className="mt-0.5 text-xs text-muted">{block.description}</p>
                )}
              </div>
              <Badge variant="neutral" className="font-mono text-[11px]">
                {block.type}
              </Badge>
            </div>

            {block.type === 'markdown_field' && (
              <Textarea
                rows={4}
                value={typeof val === 'string' ? val : ''}
                onChange={(e) => onChange(block.id, e.target.value)}
                placeholder={block.description ?? 'Enter details...'}
                error={error}
              />
            )}

            {block.type === 'key_value_specs' && (() => {
              const rows = Array.isArray(val)
                ? (val as Array<{ key: string; value: string }>)
                : [];
              return (
                <div className="space-y-2.5">
                  {rows.map((row, idx) => {
                    const preset = block.presetKeys?.find((p) => p.key === row.key);
                    return (
                      <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <Input
                            value={row.key}
                            placeholder="Spec Name"
                            onChange={(e) => {
                              const next = [...rows];
                              next[idx] = { ...row, key: e.target.value };
                              onChange(block.id, next);
                            }}
                          />
                        </div>
                        <div className="sm:col-span-7">
                          <Input
                            value={row.value}
                            placeholder={preset?.placeholder ?? 'Value / Specification'}
                            onChange={(e) => {
                              const next = [...rows];
                              next[idx] = { ...row, value: e.target.value };
                              onChange(block.id, next);
                            }}
                          />
                        </div>
                        <div className="flex items-center sm:col-span-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Remove spec row"
                            onClick={() => onChange(block.id, rows.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="h-4 w-4 text-muted" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => onChange(block.id, [...rows, { key: '', value: '' }])}
                  >
                    Add Spec
                  </Button>
                </div>
              );
            })()}

            {block.type === 'structured_table' && (() => {
              const cols = block.columns ?? [];
              const rows = Array.isArray(val) ? (val as Array<Record<string, string>>) : [];
              const totalSum = block.sumColumnKey
                ? rows.reduce((acc, r) => {
                    const n = Number(r[block.sumColumnKey!] ?? 0);
                    const qty = Number(r.qty ?? 1);
                    if (Number.isNaN(n)) return acc;
                    return acc + (r.qty !== undefined && !Number.isNaN(qty) ? n * qty : n);
                  }, 0)
                : null;

              return (
                <div className="space-y-3">
                  {rows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-subtle p-3 sm:grid-cols-12">
                      {cols.map((col) => (
                        <div
                          key={col.key}
                          className={cols.length >= 4 ? 'sm:col-span-2' : 'sm:col-span-3'}
                        >
                          <Input
                            label={idx === 0 ? col.label : undefined}
                            type={col.type === 'number' ? 'number' : col.type === 'url' ? 'url' : 'text'}
                            placeholder={col.placeholder ?? col.label}
                            value={row[col.key] ?? ''}
                            onChange={(e) => {
                              const next = [...rows];
                              next[idx] = { ...row, [col.key]: e.target.value };
                              onChange(block.id, next);
                            }}
                          />
                        </div>
                      ))}
                      <div className="flex items-end justify-end sm:col-span-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Remove table row"
                          onClick={() => onChange(block.id, rows.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-muted" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => {
                        const emptyRow: Record<string, string> = {};
                        for (const c of cols) emptyRow[c.key] = '';
                        onChange(block.id, [...rows, emptyRow]);
                      }}
                    >
                      Add Row
                    </Button>
                    {totalSum !== null && rows.length > 0 && (
                      <div className="text-sm font-semibold text-foreground">
                        {block.sumLabel ?? 'Total'}:{' '}
                        <span className="text-primary">₹{totalSum.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {block.type === 'embed_viewer' && (() => {
              const obj =
                val && typeof val === 'object'
                  ? (val as { mode?: string; url?: string })
                  : { mode: block.embedModes?.[0] ?? 'desktop', url: '' };
              const modes = block.embedModes ?? ['desktop', 'mobile'];
              const detected = obj.url ? parseEmbedUrl(obj.url) : null;
              return (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Select
                      label="Preview Mode"
                      value={obj.mode ?? modes[0]}
                      onChange={(e) => onChange(block.id, { ...obj, mode: e.target.value })}
                      options={modes.map((m) => ({
                        value: m,
                        label: m.charAt(0).toUpperCase() + m.slice(1),
                      }))}
                    />
                    <div className="sm:col-span-2">
                      <Input
                        label="Embed / Live URL"
                        type="url"
                        placeholder="https://wokwi.com/projects/... or https://..."
                        value={obj.url ?? ''}
                        onChange={(e) => onChange(block.id, { ...obj, url: e.target.value })}
                      />
                    </div>
                  </div>
                  {detected && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant={detected.isEmbeddable ? 'success' : 'neutral'}>
                        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                        {detected.label} Detected
                      </Badge>
                      {(detected.provider === 'wokwi' || detected.provider === 'tinkercad') && (
                        <span className="text-muted">
                          Make sure your Wokwi/Tinkercad project is set to Public so visitors can run it.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {block.type === 'file_vault' && (() => {
              const files = Array.isArray(val)
                ? (val as Array<{ name: string; kind: string; url: string }>)
                : [];
              return (
                <div className="space-y-2.5">
                  {block.acceptedExtensions && (
                    <p className="text-xs text-muted">
                      Supported: {block.acceptedExtensions.join(', ')}
                    </p>
                  )}
                  {files.map((file, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <Input
                          placeholder="File Name (e.g., gerbers_v1.zip)"
                          value={file.name}
                          onChange={(e) => {
                            const next = [...files];
                            next[idx] = { ...file, name: e.target.value };
                            onChange(block.id, next);
                          }}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          placeholder="Type (Schematic, STL, PDF)"
                          value={file.kind}
                          onChange={(e) => {
                            const next = [...files];
                            next[idx] = { ...file, kind: e.target.value };
                            onChange(block.id, next);
                          }}
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <Input
                          type="url"
                          placeholder="Download URL (https://...)"
                          value={file.url}
                          onChange={(e) => {
                            const next = [...files];
                            next[idx] = { ...file, url: e.target.value };
                            onChange(block.id, next);
                          }}
                        />
                      </div>
                      <div className="flex items-center sm:col-span-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onChange(block.id, files.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-muted" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => onChange(block.id, [...files, { name: '', kind: '', url: '' }])}
                  >
                    Add File Entry
                  </Button>
                </div>
              );
            })()}

            {block.type === 'accordion_list' && (() => {
              const items = Array.isArray(val)
                ? (val as Array<{ title: string; content: string }>)
                : [];
              return (
                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div key={idx} className="space-y-2 rounded-lg border border-border bg-surface-subtle p-3">
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder={block.itemLabels?.title ?? 'Title'}
                          value={item.title}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, title: e.target.value };
                            onChange(block.id, next);
                          }}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onChange(block.id, items.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-muted" />
                        </Button>
                      </div>
                      <Textarea
                        rows={3}
                        placeholder={block.itemLabels?.content ?? 'Details'}
                        value={item.content}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, content: e.target.value };
                          onChange(block.id, next);
                        }}
                      />
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => onChange(block.id, [...items, { title: '', content: '' }])}
                  >
                    Add Entry
                  </Button>
                </div>
              );
            })()}

            {block.type === 'timeline_log' && (() => {
              const logs = Array.isArray(val)
                ? (val as Array<{ version: string; date: string; notes: string }>)
                : [];
              return (
                <div className="space-y-3">
                  {logs.map((entry, idx) => (
                    <div key={idx} className="space-y-2 rounded-lg border border-border bg-surface-subtle p-3">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <Input
                            placeholder="Version (e.g., v1.0)"
                            value={entry.version}
                            onChange={(e) => {
                              const next = [...logs];
                              next[idx] = { ...entry, version: e.target.value };
                              onChange(block.id, next);
                            }}
                          />
                        </div>
                        <div className="sm:col-span-7">
                          <Input
                            type="date"
                            value={entry.date}
                            onChange={(e) => {
                              const next = [...logs];
                              next[idx] = { ...entry, date: e.target.value };
                              onChange(block.id, next);
                            }}
                          />
                        </div>
                        <div className="flex items-center sm:col-span-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onChange(block.id, logs.filter((_, i) => i !== idx))}
                          >
                            <Trash2 className="h-4 w-4 text-muted" />
                          </Button>
                        </div>
                      </div>
                      <Textarea
                        rows={2}
                        placeholder="Milestone notes..."
                        value={entry.notes}
                        onChange={(e) => {
                          const next = [...logs];
                          next[idx] = { ...entry, notes: e.target.value };
                          onChange(block.id, next);
                        }}
                      />
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() =>
                      onChange(block.id, [
                        ...logs,
                        { version: '', date: new Date().toISOString().slice(0, 10), notes: '' },
                      ])
                    }
                  >
                    Add Milestone
                  </Button>
                </div>
              );
            })()}

            {error && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
