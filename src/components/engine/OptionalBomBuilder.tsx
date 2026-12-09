import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input } from '../ui';
import { sanitizeBomRows } from '../../features/engine/schemaBuilder';
import type { BomItem } from '../../lib/types';

interface OptionalBomBuilderProps {
  rows: BomItem[];
  onChange: (rows: BomItem[]) => void;
  autoExpand?: boolean;
  error?: string;
}

function createEmptyRow(): BomItem {
  return { name: '', specs: '', qty: '1', price: '', link: '' };
}

export function OptionalBomBuilder({
  rows,
  onChange,
  autoExpand = false,
  error,
}: OptionalBomBuilderProps) {
  const nonEmptyCount = sanitizeBomRows(rows).length;
  const [expanded, setExpanded] = useState(() => autoExpand || nonEmptyCount > 0);

  useEffect(() => {
    if (autoExpand) {
      setExpanded(true);
    }
  }, [autoExpand]);

  function handleExpand() {
    setExpanded(true);
    if (rows.length === 0) {
      onChange([createEmptyRow()]);
    }
  }

  function handleClearBom() {
    onChange([]);
    setExpanded(false);
  }

  if (!expanded) {
    return (
      <Card padding="md" className="dark:border-zinc-800 dark:bg-[#111113]">
        <button
          type="button"
          onClick={handleExpand}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-subtle text-primary dark:border-zinc-800 dark:bg-zinc-900">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                + Add Bill of Materials (BOM) — Optional
              </p>
              <p className="text-xs text-muted">
                List hardware components, specs, quantities, prices, and datasheet links.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {nonEmptyCount > 0 && (
              <Badge variant="primary" className="font-mono">
                {nonEmptyCount} items
              </Badge>
            )}
            <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>
        </button>
      </Card>
    );
  }

  const displayRows = rows.length > 0 ? rows : [createEmptyRow()];

  return (
    <Card padding="lg" className="space-y-4 dark:border-zinc-800 dark:bg-[#111113]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Bill of Materials (BOM) <span className="text-xs font-normal text-muted">(Optional)</span>
            </h3>
            <p className="text-xs text-muted">
              Leave empty or remove anytime—BOM is never required to publish.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={handleClearBom}>
            Clear BOM
          </Button>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Collapse BOM section"
            className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle hover:text-foreground"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="space-y-3">
        {displayRows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3 dark:border-zinc-800 dark:bg-zinc-950/60 sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <Input
                label={idx === 0 ? 'Component Name' : undefined}
                placeholder="ESP32-S3-N16R8"
                value={row.name}
                onChange={(e) => {
                  const next = [...displayRows];
                  next[idx] = { ...row, name: e.target.value };
                  onChange(next);
                }}
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                label={idx === 0 ? 'Specification / Value' : undefined}
                placeholder="220Ω 1/4W or 5V Relay"
                value={row.specs ?? ''}
                onChange={(e) => {
                  const next = [...displayRows];
                  next[idx] = { ...row, specs: e.target.value };
                  onChange(next);
                }}
              />
            </div>
            <div className="sm:col-span-1">
              <Input
                label={idx === 0 ? 'Qty' : undefined}
                type="number"
                min={1}
                placeholder="1"
                value={row.qty}
                onChange={(e) => {
                  const next = [...displayRows];
                  next[idx] = { ...row, qty: e.target.value };
                  onChange(next);
                }}
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                label={idx === 0 ? 'Est. Price (₹/$)' : undefined}
                placeholder="450"
                value={row.price ?? ''}
                onChange={(e) => {
                  const next = [...displayRows];
                  next[idx] = { ...row, price: e.target.value };
                  onChange(next);
                }}
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                label={idx === 0 ? 'Buy / Datasheet Link' : undefined}
                type="url"
                placeholder="https://..."
                value={row.link ?? ''}
                onChange={(e) => {
                  const next = [...displayRows];
                  next[idx] = { ...row, link: e.target.value };
                  onChange(next);
                }}
              />
            </div>
            <div className="flex items-end justify-end sm:col-span-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Remove component row"
                onClick={() => onChange(displayRows.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4 text-muted hover:text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={() => onChange([...displayRows, createEmptyRow()])}
      >
        + Add Component Row
      </Button>
    </Card>
  );
}
