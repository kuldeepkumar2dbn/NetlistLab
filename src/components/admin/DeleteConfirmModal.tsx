import { Button } from '../ui';

interface DeleteConfirmModalProps {
  open: boolean;
  itemTitle: string;
  entityLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  open,
  itemTitle,
  entityLabel = 'item',
  busy = false,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Confirm delete ${entityLabel}`}
      onClick={() => !busy && onCancel()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold text-foreground">Confirm Permanent Deletion</h3>
        <p className="mt-2 text-sm text-foreground-secondary">
          Are you sure you want to permanently delete{' '}
          <strong className="text-foreground">&ldquo;{itemTitle}&rdquo;</strong>? This action
          cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            isLoading={busy}
            onClick={onConfirm}
            className="bg-[#DC2626] text-white hover:bg-[#BE123C] dark:bg-[#E11D48] dark:hover:bg-[#BE123C]"
          >
            Confirm Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
