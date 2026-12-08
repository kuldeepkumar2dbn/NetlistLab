import { useEffect, useMemo, useState } from 'react';
import { Briefcase, ExternalLink, MapPin, Search } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Select, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isValidHttpUrl } from '../lib/validation';

interface OpportunityRow {
  id: string;
  title: string;
  opportunity_type: 'internship' | 'entry_level' | 'collaboration' | 'competition' | 'hackathon';
  description: string;
  location: string;
  required_skills: string[];
  apply_url: string | null;
}

export function OpportunitiesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<OpportunityRow[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [applyTarget, setApplyTarget] = useState<OpportunityRow | null>(null);
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase
      .from('opportunities')
      .select('id, title, opportunity_type, description, location, required_skills, apply_url')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setItems(data as OpportunityRow[]);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((op) => {
      if (typeFilter && op.opportunity_type !== typeFilter) return false;
      if (q) {
        const hay = `${op.title} ${op.description} ${op.required_skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, query, typeFilter]);

  async function handleApply() {
    setFeedback(null);
    if (!user) {
      setFeedback('Please log in to apply.');
      return;
    }
    if (!consent) {
      setFeedback('Please confirm consent to share your public portfolio with the organizer.');
      return;
    }
    if (isSupabaseConfigured && supabase && applyTarget) {
      const { error } = await supabase.from('opportunity_applications').insert({
        opportunity_id: applyTarget.id,
        applicant_id: user.id,
        note: note.trim() || null,
        consent_shared: true,
      });
      if (error) {
        setFeedback('Unable to submit application (you may have already applied).');
        return;
      }
    }
    setNote('');
    setConsent(false);
    setApplyTarget(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <Badge variant="primary">Career & Opportunity Ecosystem</Badge>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Internships, Competitions & Collaborations
        </h1>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Discover verified internships, entry-level roles, hackathons, and open engineering collaborations.
        </p>
      </div>

      <Card padding="md" className="mt-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              aria-label="Search opportunities"
              placeholder="Search by role, title, or skill..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by opportunity type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              { value: 'internship', label: 'Internship' },
              { value: 'entry_level', label: 'Entry-Level Role' },
              { value: 'collaboration', label: 'Project Collaboration' },
              { value: 'competition', label: 'Competition' },
              { value: 'hackathon', label: 'Hackathon' },
            ]}
          />
        </div>
      </Card>

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No opportunities published yet"
            description="Once authorized organizations or administrators publish opportunities in Supabase, they will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filtered.map((op) => {
              const safeApplyUrl = op.apply_url && isValidHttpUrl(op.apply_url) ? op.apply_url : null;
              return (
                <Card key={op.id} padding="lg" className="flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary" className="capitalize">
                        {op.opportunity_type.replace('_', ' ')}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5" />
                        {op.location}
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold text-foreground">{op.title}</h2>
                    <p className="text-sm text-foreground-secondary">{op.description}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {op.required_skills.map((s) => (
                        <Badge key={s} variant="neutral">{s}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                    {safeApplyUrl ? (
                      <a href={safeApplyUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                          External Apply
                        </Button>
                      </a>
                    ) : (
                      <Button size="sm" onClick={() => setApplyTarget(op)}>
                        Apply with Portfolio
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        title={`Apply: ${applyTarget?.title ?? ''}`}
        description="Your public portfolio and selected project evidence will be shared only with your explicit consent."
        footer={
          <>
            <Button variant="outline" onClick={() => setApplyTarget(null)}>Cancel</Button>
            <Button onClick={handleApply}>Submit Application</Button>
          </>
        }
      >
        <div className="space-y-4">
          {feedback && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
              {feedback}
            </p>
          )}
          <Textarea
            label="Note to Organizer (Optional)"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Highlight relevant projects or experience..."
          />
          <div className="flex items-start gap-2.5">
            <input
              id="apply-consent"
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-border text-btn-primary"
            />
            <label htmlFor="apply-consent" className="text-xs text-foreground-secondary">
              I consent to share my public portfolio and skills with this opportunity&apos;s organizer.
            </label>
          </div>
        </div>
      </Modal>
    </div>
  );
}
