import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Badge, Card } from '../ui';
import type { BomItem } from '../../lib/types';
import { trackEvent } from '../../lib/analytics';
import { isValidHttpUrl } from '../../lib/validation';

interface BomTableCardProps {
  items: BomItem[];
  title?: string;
}

export function BomTableCard({ items, title = 'Bill of Materials (BOM)' }: BomTableCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const validItems = items.filter(
    (item) =>
      item.name.trim().length > 0 ||
      (item.specs ?? '').trim().length > 0 ||
      (item.price ?? '').trim().length > 0,
  );

  if (validItems.length === 0) return null;

  let hasAnyPrice = false;
  const totalCost = validItems.reduce((sum, item) => {
    const raw = (item.price ?? '').replace(/[^0-9.]/g, '');
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      hasAnyPrice = true;
      return sum + parsed;
    }
    return sum;
  }, 0);

  function copyRow(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    trackEvent('project_action', 'bom_inspect');
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
  }

  return (
    <Card padding="lg" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        {hasAnyPrice && (
          <Badge variant="primary" className="font-mono">
            Estimated Total Cost: ₹{totalCost.toLocaleString()}
          </Badge>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-surface-subtle text-left text-xs font-semibold uppercase text-muted">
            <tr>
              <th className="px-4 py-2.5">Component</th>
              <th className="px-4 py-2.5">Specification</th>
              <th className="px-4 py-2.5">Qty</th>
              <th className="px-4 py-2.5">Est. Price</th>
              <th className="px-4 py-2.5">Link</th>
              <th className="px-3 py-2.5 text-right">Copy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {validItems.map((item, idx) => {
              const rowKey = `bom-row-${idx}`;
              const rowSummary = [item.name, item.specs, `Qty: ${item.qty || '1'}`, item.price]
                .filter(Boolean)
                .join(' | ');
              const link = (item.link ?? '').trim();

              return (
                <tr key={idx}>
                  <td className="px-4 py-2.5 font-medium text-foreground">
                    {item.name || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-foreground-secondary">
                    {item.specs || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-foreground-secondary">
                    {item.qty || '1'}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-foreground-secondary">
                    {item.price || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {link && isValidHttpUrl(link) ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        Link <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      aria-label="Copy BOM row"
                      onClick={() => copyRow(rowKey, rowSummary)}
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
        </table>
      </div>
    </Card>
  );
}
