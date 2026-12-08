import { useEffect, useState } from 'react';
import { GraduationCap, MessageCircle, Plus } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface MentorRow {
  user_id: string;
  headline: string;
  expertise_areas: string[];
  bio: string;
  availability: string;
}

export function MentorsPage() {
  const { user } = useAuth();
  const [mentors, setMentors] = useState<MentorRow[]>([]);
  const [requestTarget, setRequestTarget] = useState<MentorRow | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('mentor_profiles')
      .select('user_id, headline, expertise_areas, bio, availability')
      .eq('is_active', true)
      .then(({ data }) => {
        if (data) setMentors(data as MentorRow[]);
      });
  }, []);

  async function handleSendRequest() {
    setFeedback(null);
    if (!user) {
      setFeedback('Please log in to send a mentorship request.');
      return;
    }
    if (topic.trim().length < 5 || message.trim().length < 10) {
      setFeedback('Please enter a topic (min 5 chars) and message (min 10 chars).');
      return;
    }
    if (isSupabaseConfigured && supabase && requestTarget) {
      const { error } = await supabase.from('mentorship_requests').insert({
        mentor_id: requestTarget.user_id,
        mentee_id: user.id,
        topic: topic.trim(),
        message: message.trim(),
      });
      if (error) {
        setFeedback('Unable to send mentorship request right now.');
        return;
      }
    }
    setTopic('');
    setMessage('');
    setRequestTarget(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Mentor Connect</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Engineering & Career Mentors
          </h1>
          <p className="mt-1.5 text-sm text-foreground-secondary">
            Connect with experienced engineers for project reviews, debugging guidance, and career advice.
          </p>
        </div>
        <Button variant="outline" leftIcon={<Plus className="h-4 w-4" />} disabled={!user}>
          Become a Mentor
        </Button>
      </div>

      <div className="mt-8">
        {mentors.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="No mentor profiles published yet"
            description="Once Supabase is connected and experienced builders opt in as mentors, their profiles will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {mentors.map((m) => (
              <Card key={m.user_id} padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <Badge variant={m.availability === 'available' ? 'success' : 'neutral'} className="capitalize">
                    {m.availability}
                  </Badge>
                  <h2 className="text-lg font-semibold text-foreground">{m.headline}</h2>
                  <p className="text-sm text-foreground-secondary">{m.bio}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {m.expertise_areas.map((area) => (
                      <Badge key={area} variant="primary">{area}</Badge>
                    ))}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                  onClick={() => setRequestTarget(m)}
                >
                  Request Mentorship
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title="Request Mentorship"
        description={requestTarget?.headline}
        footer={
          <>
            <Button variant="outline" onClick={() => setRequestTarget(null)}>Cancel</Button>
            <Button onClick={handleSendRequest}>Send Request</Button>
          </>
        }
      >
        <div className="space-y-4">
          {feedback && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
              {feedback}
            </p>
          )}
          <Input label="Topic" required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., ESP32 PCB power layout review" />
          <Textarea label="Message" required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Share what you're building and what guidance you need..." />
        </div>
      </Modal>
    </div>
  );
}
