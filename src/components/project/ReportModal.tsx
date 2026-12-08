import { useState } from 'react';
import { Button, Modal, Select, Textarea } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import { supabase } from '../../lib/supabase';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'project' | 'comment' | 'profile';
  targetId: string;
}

export function ReportModal({ isOpen, onClose, targetType, targetId }: ReportModalProps) {
  const { user, isConfigured } = useAuth();
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setStatusMsg(null);
    if (!user) {
      setStatusMsg('Please log in to submit a report.');
      return;
    }
    if (!isConfigured || !supabase) {
      setStatusMsg('Connect Supabase in .env to submit moderation reports.');
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from('reports').insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason,
      details: details.trim() || null,
    });
    setIsSubmitting(false);

    if (error) {
      setStatusMsg('Unable to submit report. Please try again.');
      return;
    }

    setDetails('');
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Report Content"
      description="Help keep the community safe and constructive. Reports are reviewed by administrators."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={isSubmitting} onClick={handleSubmit}>
            Submit Report
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {statusMsg && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            {statusMsg}
          </p>
        )}

        <Select
          label="Reason"
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          options={[
            { value: 'spam', label: 'Spam or misleading promotion' },
            { value: 'malicious_link', label: 'Malicious or unsafe link' },
            { value: 'inappropriate', label: 'Inappropriate content' },
            { value: 'copyright', label: 'Copyright / plagiarism' },
            { value: 'harassment', label: 'Harassment or abuse' },
            { value: 'other', label: 'Other' },
          ]}
        />

        <Textarea
          label="Additional Details (Optional)"
          name="details"
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Provide context for the moderation team..."
        />
      </div>
    </Modal>
  );
}
