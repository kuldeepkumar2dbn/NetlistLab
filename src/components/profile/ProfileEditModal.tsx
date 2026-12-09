import { useEffect, useState } from 'react';
import { Button, Input, Modal, Textarea } from '../ui';
import { isValidHttpUrl } from '../../lib/validation';

export interface ProfileEditFormValues {
  display_name: string;
  avatar_url: string;
  institute: string;
  bio: string;
  github_url: string;
  linkedin_url: string;
  website_url: string;
  open_to_opportunities: boolean;
}

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialValues: ProfileEditFormValues;
  onSave: (values: ProfileEditFormValues) => Promise<void>;
}

export function ProfileEditModal({
  isOpen,
  onClose,
  initialValues,
  onSave,
}: ProfileEditModalProps) {
  const [form, setForm] = useState<ProfileEditFormValues>(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(initialValues);
      setError(null);
    }
  }, [isOpen, initialValues]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.display_name.trim()) {
      setError('Display name is required.');
      return;
    }

    for (const [label, url] of [
      ['Avatar URL', form.avatar_url],
      ['GitHub URL', form.github_url],
      ['LinkedIn URL', form.linkedin_url],
      ['Portfolio URL', form.website_url],
    ] as const) {
      if (url.trim() && !isValidHttpUrl(url.trim())) {
        setError(`${label} must start with http:// or https://.`);
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        display_name: form.display_name.trim(),
        avatar_url: form.avatar_url.trim(),
        institute: form.institute.trim(),
        bio: form.bio.trim(),
        github_url: form.github_url.trim(),
        linkedin_url: form.linkedin_url.trim(),
        website_url: form.website_url.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Profile">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <Input
          label="Display Name"
          value={form.display_name}
          onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
          placeholder="e.g. Aarav Mehta"
          required
        />

        <Input
          label="Institute / Organization"
          value={form.institute}
          onChange={(e) => setForm((p) => ({ ...p, institute: e.target.value }))}
          placeholder="e.g. IIT Bombay, NIT Trichy, Acme Labs"
        />

        <Input
          label="Avatar Image URL"
          value={form.avatar_url}
          onChange={(e) => setForm((p) => ({ ...p, avatar_url: e.target.value }))}
          placeholder="https://..."
        />

        <Textarea
          label="Short Bio (1–2 lines)"
          value={form.bio}
          onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
          rows={2}
          maxLength={160}
          placeholder="Embedded systems & AI builder..."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="GitHub"
            value={form.github_url}
            onChange={(e) => setForm((p) => ({ ...p, github_url: e.target.value }))}
            placeholder="https://github.com/..."
          />
          <Input
            label="LinkedIn"
            value={form.linkedin_url}
            onChange={(e) => setForm((p) => ({ ...p, linkedin_url: e.target.value }))}
            placeholder="https://linkedin.com/in/..."
          />
          <Input
            label="Portfolio"
            value={form.website_url}
            onChange={(e) => setForm((p) => ({ ...p, website_url: e.target.value }))}
            placeholder="https://..."
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-subtle/60 px-3 py-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            checked={form.open_to_opportunities}
            onChange={(e) =>
              setForm((p) => ({ ...p, open_to_opportunities: e.target.checked }))
            }
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span>Open to Internships / Freelance</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
