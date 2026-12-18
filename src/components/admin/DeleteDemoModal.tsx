import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Input } from '../ui';

interface DeleteDemoModalProps {
  open: boolean;
  demoCount: number;
  entityLabel: 'projects' | 'news articles';
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteDemoModal({
  open,
  demoCount,
  entityLabel,
  busy = false,
  onCancel,
  onConfirm,
}: DeleteDemoModalProps) {
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    if (!open) setConfirmText('');
  }, [open]);

  if (!open) return null;

  const isConfirmed = confirmText.trim() === 'DELETE DEMO';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Delete all demo ${entityLabel}`}
      onClick={() => !busy && onCancel()}
    >
      <div
        className="w-full max-w-md space-y-4 rounded-2xl border border-[#DC2626]/35 bg-card p-6 shadow-2xl dark:border-[#F43F5E]/40"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626] dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Delete {demoCount} Demo {entityLabel}?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-foreground-secondary">
              Real user submissions (<code className="font-mono">is_demo = false</code>) will{' '}
              <strong className="text-foreground">NOT</strong> be touched. Only items marked as{' '}
              <strong className="text-[#0069FD] dark:text-[#60A5FA]">DEMO</strong> will be
              permanently deleted.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-foreground-secondary">
            Type <span className="font-mono font-bold text-[#DC2626] dark:text-[#F43F5E]">DELETE DEMO</span> to confirm:
          </label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE DEMO"
            autoFocus
            disabled={busy}
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button size="sm" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={!isConfirmed || busy}
            isLoading={busy}
            onClick={onConfirm}
            className="bg-[#DC2626] text-white hover:bg-[#BE123C] dark:bg-[#E11D48] dark:hover:bg-[#BE123C]"
          >
            Delete All Demo ({demoCount})
          </Button>
        </div>
      </div>
    </div>
  );
}
