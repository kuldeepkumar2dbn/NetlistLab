import { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Monitor,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import type { EngineBlockConfig } from '../../config/project-engine.ts';
import { isValidHttpUrl } from '../../lib/validation.ts';

interface BlockDetailViewProps {
  blocks: EngineBlockConfig[];
  values: Record<string, unknown>;
}

function toSafeEmbedUrl(rawUrl: string): string | null {
  if (!isValidHttpUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtube.com') && parsed.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${parsed.searchParams.get('v')}`;
    }
    if (parsed.hostname === 'youtu.be' && parsed.pathname.length > 1) {
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function BlockDetailView({ blocks, values }: BlockDetailViewProps) {
  const [embedViewport, setEmbedViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
  }

  return (
    <div className="space-y-6">
      {blocks.map((block) => {
        const val = values[block.id];
        if (val === undefined || val === null || val === '') return null;
        if (Array.isArray(val) && val.length === 0) return null;

        // AI Transparency & Human Engineering Card
        if (block.id === 'what_i_architected' && typeof val === 'string') {
          return (
            <Card key={block.id} padding="lg" className="space-y-3 border-l-4 border-l-btn-primary">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
                <Badge variant="primary">Human Engineering</Badge>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">
                {val}
              </p>
            </Card>
          );
        }

        if (block.type === 'markdown_field' && typeof val === 'string') {
          return (
            <Card key={block.id} padding="lg" className="space-y-2">
              <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground-secondary">
                {val}
              </p>
            </Card>
          );
        }

        if (block.type === 'key_value_specs' && Array.isArray(val)) {
          const rows = (val as Array<{ key: string; value: string }>).filter(
            (r) => r.key.trim() && r.value.trim(),
          );
          if (rows.length === 0) return null;
          const isAiBlock = block.id === 'ai_stack_specs';
          return (
            <Card key={block.id} padding="lg" className="space-y-3">
              <div className="flex items-center gap-2">
                {isAiBlock && <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />}
                <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
                {isAiBlock && <Badge variant="neutral">AI Transparency</Badge>}
              </div>
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="min-w-full divide-y divide-border text-sm">
                  <tbody className="divide-y divide-border bg-card">
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td className="w-1/3 px-4 py-2.5 font-medium text-foreground">{r.key}</td>
                        <td className="px-4 py-2.5 text-foreground-secondary">{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        }

        if (block.type === 'structured_table' && Array.isArray(val)) {
          const cols = block.columns ?? [];
          const rows = val as Array<Record<string, string>>;
          const totalSum = block.sumColumnKey
            ? rows.reduce((acc, r) => {
                const n = Number(r[block.sumColumnKey!] ?? 0);
                const qty = Number(r.qty ?? 1);
                if (Number.isNaN(n)) return acc;
                return acc + (r.qty !== undefined && !Number.isNaN(qty) ? n * qty : n);
              }, 0)
            : null;

          return (
            <Card key={block.id} padding="lg" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
                {totalSum !== null && (
                  <Badge variant="primary">
                    {block.sumLabel ?? 'Total'}: ₹{totalSum.toLocaleString()}
                  </Badge>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="min-w-full divide-y divide-border text-sm">
                  <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase text-muted">
                    <tr>
                      {cols.map((c) => (
                        <th key={c.key} className="px-4 py-2.5">{c.label}</th>
                      ))}
                      <th className="px-3 py-2.5 text-right">Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {rows.map((row, idx) => {
                      const rowKey = `${block.id}-row-${idx}`;
                      const rowSummary = cols.map((c) => row[c.key] ?? '').filter(Boolean).join(' | ');
                      return (
                        <tr key={idx}>
                          {cols.map((c) => {
                            const cell = row[c.key] ?? '';
                            return (
                              <td key={c.key} className="px-4 py-2.5 text-foreground-secondary">
                                {c.type === 'url' && isValidHttpUrl(cell) ? (
                                  <a
                                    href={cell}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-primary hover:underline"
                                  >
                                    Link <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  cell || '—'
                                )}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              aria-label="Copy row"
                              onClick={() => copyText(rowKey, rowSummary)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-muted hover:bg-surface-subtle hover:text-foreground"
                            >
                              {copiedKey === rowKey ? (
                                <Check className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {totalSum !== null && (
                    <tfoot className="bg-surface-subtle text-sm font-semibold text-foreground">
                      <tr>
                        <td colSpan={cols.length + 1} className="px-4 py-2.5 text-right">
                          {block.sumLabel ?? 'Estimated Total Cost'}:{' '}
                          <span className="text-primary">₹{totalSum.toLocaleString()}</span>
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </Card>
          );
        }

        if (block.type === 'embed_viewer' && typeof val === 'object') {
          const obj = val as { mode?: string; url?: string };
          const safeUrl = obj.url ? toSafeEmbedUrl(obj.url) : null;
          if (!safeUrl || !obj.url) return null;
          const isWebsiteMode = !obj.mode || obj.mode === 'desktop' || obj.mode === 'mobile';
          return (
            <Card key={block.id} padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
                  <Badge variant="neutral" className="capitalize">{obj.mode ?? 'embed'}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isWebsiteMode && (
                    <>
                      <Button
                        size="sm"
                        variant={embedViewport === 'desktop' ? 'primary' : 'outline'}
                        leftIcon={<Monitor className="h-3.5 w-3.5" />}
                        onClick={() => setEmbedViewport('desktop')}
                      >
                        Desktop
                      </Button>
                      <Button
                        size="sm"
                        variant={embedViewport === 'mobile' ? 'primary' : 'outline'}
                        leftIcon={<Smartphone className="h-3.5 w-3.5" />}
                        onClick={() => setEmbedViewport('mobile')}
                      >
                        Mobile
                      </Button>
                    </>
                  )}
                  <a href={obj.url} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                      Open in New Tab
                    </Button>
                  </a>
                </div>
              </div>
              <div className="flex justify-center rounded-xl border border-border bg-surface-subtle p-4">
                <iframe
                  title={block.label}
                  src={safeUrl}
                  sandbox="allow-scripts allow-same-origin allow-popups"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className={`h-80 rounded-lg border border-border bg-white transition-all ${
                    isWebsiteMode && embedViewport === 'mobile' ? 'w-80' : 'w-full'
                  }`}
                />
              </div>
            </Card>
          );
        }

        if (block.type === 'file_vault' && Array.isArray(val)) {
          const files = (val as Array<{ name: string; kind: string; size?: string; url: string }>).filter(
            (f) => f.name.trim(),
          );
          if (files.length === 0) return null;
          return (
            <Card key={block.id} padding="lg" className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
              <div className="divide-y divide-border rounded-lg border border-border">
                {files.map((f, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span className="font-medium text-foreground">{f.name}</span>
                      {f.kind && <Badge variant="neutral">{f.kind}</Badge>}
                      {f.size && <Badge variant="neutral">{f.size}</Badge>}
                    </div>
                    {isValidHttpUrl(f.url) && (
                      <a href={f.url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" leftIcon={<Download className="h-3.5 w-3.5" />}>
                          Download
                        </Button>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          );
        }

        if (block.type === 'accordion_list' && Array.isArray(val)) {
          const items = (val as Array<{ title: string; content: string }>).filter(
            (i) => i.title.trim() && i.content.trim(),
          );
          if (items.length === 0) return null;
          return (
            <Card key={block.id} padding="lg" className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
              <div className="space-y-2">
                {items.map((item, idx) => {
                  const k = `${block.id}-${idx}`;
                  const isOpen = Boolean(openAccordions[k]);
                  return (
                    <div key={k} className="rounded-lg border border-border bg-surface-subtle">
                      <button
                        type="button"
                        onClick={() => setOpenAccordions((p) => ({ ...p, [k]: !isOpen }))}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-foreground"
                      >
                        <span>{item.title}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-muted transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="space-y-2 border-t border-border px-4 py-3 text-sm text-foreground-secondary">
                          <p className="whitespace-pre-line">{item.content}</p>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={
                                copiedKey === k ? (
                                  <Check className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )
                              }
                              onClick={() => copyText(k, item.content)}
                            >
                              {copiedKey === k ? 'Copied' : 'Copy'}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        }

        if (block.type === 'timeline_log' && Array.isArray(val)) {
          const logs = (val as Array<{ version: string; date: string; notes: string }>).filter(
            (l) => l.version.trim() || l.notes.trim(),
          );
          if (logs.length === 0) return null;
          return (
            <Card key={block.id} padding="lg" className="space-y-3">
              <h3 className="text-lg font-semibold text-foreground">{block.label}</h3>
              <div className="space-y-4 border-l-2 border-border pl-4">
                {logs.map((entry, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{entry.version || `Milestone ${idx + 1}`}</Badge>
                      {entry.date && <span className="text-xs text-muted">{entry.date}</span>}
                    </div>
                    <p className="text-sm text-foreground-secondary">{entry.notes}</p>
                  </div>
                ))}
              </div>
            </Card>
          );
        }

        return null;
      })}
    </div>
  );
}
