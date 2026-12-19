import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { trackEvent } from '../lib/analytics';
import { fetchActiveOpportunities, type OpportunityItem } from '../lib/community-admin-service';
import {
  fetchPublicOrganizationBadges,
  type PublicOrgBadge,
} from '../lib/organization-service';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isValidHttpUrl } from '../lib/validation';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'job', label: 'Jobs' },
  { id: 'internship', label: 'Internships' },
  { id: 'freelancing', label: 'Freelancing' },
] as const;

function getOpportunityTypeBadgeClass(type: string): string {
  if (type === 'job') {
    return 'border-[#0069FD]/30 bg-[#0069FD]/10 text-[#0069FD] dark:border-[#0069FD]/35 dark:bg-[#0069FD]/15 dark:text-[#60A5FA]';
  }
  if (type === 'internship') {
    return 'border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]';
  }
  return 'border-[#0069FD]/40 bg-gradient-to-r from-[#0069FD]/10 to-[#DC2626]/10 text-foreground dark:from-[#0069FD]/15 dark:to-[#F43F5E]/15';
}

export function OpportunitiesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [orgBadges, setOrgBadges] = useState<Record<string, PublicOrgBadge>>({});
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'job' | 'internship' | 'freelancing'>('all');
  const [applyTarget, setApplyTarget] = useState<OpportunityItem | null>(null);
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchActiveOpportunities(), fetchPublicOrganizationBadges()])
      .then(([oppRows, badges]) => {
        setItems(oppRows);
        setOrgBadges(badges);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((op) => {
      if (typeFilter !== 'all' && op.opportunityType !== typeFilter) return false;
      if (q) {
        const hay = `${op.title} ${op.organization} ${op.description} ${op.skills.join(' ')}`.toLowerCase();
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
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Career &amp; Opportunity Ecosystem</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Jobs, Internships &amp; Freelancing
          </h1>
          <p className="mt-1.5 text-sm text-foreground-secondary">
            Discover verified engineering jobs, internships, and freelancing gigs curated on NetlistLab.
          </p>
        </div>
        <Link to="/opportunities/post" className="shrink-0">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Building2 className="h-4 w-4" />}
          >
            Post an Opportunity / For Companies
          </Button>
        </Link>
      </div>

      <Card padding="md" className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="tablist">
            {FILTER_TABS.map((t) => (
              <Button
                key={t.id}
                size="sm"
                variant={typeFilter === t.id ? 'primary' : 'outline'}
                onClick={() => setTypeFilter(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <Input
              aria-label="Search opportunities"
              placeholder="Search role, org, or skill..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </Card>

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No opportunities published yet"
            description="Once administrators post Jobs, Internships, or Freelancing listings, they will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filtered.map((op) => {
              const safeApplyUrl = op.applyUrl && isValidHttpUrl(op.applyUrl) ? op.applyUrl : null;
              return (
                <Card key={op.id} padding="lg" className="flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getOpportunityTypeBadgeClass(
                            op.opportunityType,
                          )}`}
                        >
                          {op.opportunityType.replace('_', ' ')}
                        </span>
                        <Badge variant="neutral" className="capitalize">
                          {op.locationMode}
                        </Badge>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5" />
                        {op.location}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl font-semibold text-foreground">{op.title}</h2>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
                        <span>
                          {op.organization}
                          {op.compensation ? ` · ${op.compensation}` : ''}
                        </span>
                        {op.organizationId &&
                          orgBadges[op.organizationId]?.verificationStatus ===
                            'verified_company' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#0069FD]/30 bg-[#0069FD]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0069FD] dark:text-[#60A5FA]">
                              <BadgeCheck className="h-3 w-3" />
                              <span>Verified Company</span>
                            </span>
                          )}
                        {op.organizationId &&
                          orgBadges[op.organizationId]?.verificationStatus ===
                            'emerging_startup' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <Sparkles className="h-3 w-3" />
                              <span>Emerging Team</span>
                            </span>
                          )}
                      </div>
                    </div>

                    <p className="text-sm text-foreground-secondary">{op.description}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {op.skills.map((s) => (
                        <Badge key={s} variant="neutral">{s}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
                    {op.deadline ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Calendar className="h-3.5 w-3.5" />
                        Apply by {new Date(op.deadline).toLocaleDateString()}
                      </span>
                    ) : (
                      <span />
                    )}

                    {safeApplyUrl ? (
                      <a
                        href={safeApplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('project_action', 'opportunity_click')}
                      >
                        <Button variant="danger" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                          Apply Now
                        </Button>
                      </a>
                    ) : op.applyEmail ? (
                      <a
                        href={`mailto:${op.applyEmail}?subject=${encodeURIComponent(`Application: ${op.title}`)}`}
                        onClick={() => trackEvent('project_action', 'opportunity_click')}
                      >
                        <Button variant="danger" size="sm" leftIcon={<Mail className="h-3.5 w-3.5" />}>
                          Apply via Email
                        </Button>
                      </a>
                    ) : (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          trackEvent('project_action', 'opportunity_click');
                          setApplyTarget(op);
                        }}
                      >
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
            <Button variant="danger" onClick={handleApply}>Submit Application</Button>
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
