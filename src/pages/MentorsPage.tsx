import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, GraduationCap, ImagePlus, MessageCircle, Plus, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, Textarea } from '../components/ui';
import { useAuth } from '../features/auth/useAuth';
import { trackEvent } from '../lib/analytics';
import {
  fetchApprovedMentors,
  submitMentorApplication,
  uploadMentorAvatar,
  type MentorApplicationItem,
} from '../lib/community-admin-service';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

function MentorAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="h-12 w-12 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-primary/10 text-sm font-bold text-primary">
      {getInitials(name)}
    </div>
  );
}

export function MentorsPage() {
  const { user, profile } = useAuth();
  const [mentors, setMentors] = useState<MentorApplicationItem[]>([]);
  const [requestTarget, setRequestTarget] = useState<MentorApplicationItem | null>(null);
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Apply to Become a Mentor modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [domain, setDomain] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [experienceDetails, setExperienceDetails] = useState('');
  const [featuredProjectsText, setFeaturedProjectsText] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bio, setBio] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [submittingApp, setSubmittingApp] = useState(false);

  useEffect(() => {
    fetchApprovedMentors()
      .then(setMentors)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (profile?.display_name && !fullName) {
      setFullName(profile.display_name);
    }
    if (profile?.avatar_url && !avatarUrl) {
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile?.display_name, profile?.avatar_url, fullName, avatarUrl]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setApplyError(null);
    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadMentorAvatar(file);
      setAvatarUrl(publicUrl);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Unable to upload profile photo.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  }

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
        mentor_id: requestTarget.userId,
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

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    setApplyError(null);
    setApplySuccess(null);
    setSubmittingApp(true);
    try {
      const featuredProjects = featuredProjectsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await submitMentorApplication({
        fullName,
        headline,
        domain,
        qualifications,
        experienceYears: Number.parseInt(experienceYears, 10) || 0,
        experienceDetails,
        featuredProjects,
        portfolioUrl: portfolioUrl || undefined,
        linkedinUrl: linkedinUrl || undefined,
        avatarUrl: avatarUrl || undefined,
        bio,
      });
      setApplySuccess('Application submitted! Our Admins & Sub-Admins will review your profile shortly.');
      setHeadline('');
      setDomain('');
      setQualifications('');
      setExperienceDetails('');
      setFeaturedProjectsText('');
      setPortfolioUrl('');
      setLinkedinUrl('');
      setBio('');
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmittingApp(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Mentor Connect</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Engineering &amp; Career Mentors
          </h1>
          <p className="mt-1.5 text-sm text-foreground-secondary">
            Connect with experienced engineers for project reviews, debugging guidance, and career advice.
          </p>
        </div>
        <Button
          variant="danger"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setApplyError(null);
            setApplySuccess(null);
            setApplyOpen(true);
            trackEvent('project_action', 'mentor_modal_open');
          }}
        >
          Apply to Become a Mentor
        </Button>
      </div>

      {applySuccess && !applyOpen && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-700 dark:text-green-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{applySuccess}</span>
        </div>
      )}

      <div className="mt-8">
        {mentors.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="No approved mentors published yet"
            description="Apply to become a mentor above — once approved by an Admin or Sub-Admin, your mentor card will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {mentors.map((m) => (
              <Card key={m.id} padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="success">Approved Mentor</Badge>
                    <Badge variant="primary">{m.domain}</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <MentorAvatar name={m.fullName} avatarUrl={m.avatarUrl} />
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-foreground">{m.fullName}</h2>
                      <p className="truncate text-xs font-medium text-muted">{m.headline}</p>
                    </div>
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    <span className="font-semibold text-foreground">Qualifications:</span> {m.qualifications} · {m.experienceYears} yrs exp
                  </p>
                  {m.bio && <p className="text-sm text-foreground-secondary">{m.bio}</p>}

                  {m.featuredProjects.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.featuredProjects.map((proj, idx) => (
                        <Badge key={idx} variant="neutral">{proj}</Badge>
                      ))}
                    </div>
                  )}

                  {(m.portfolioUrl || m.linkedinUrl) && (
                    <div className="flex flex-wrap gap-3 pt-1 text-xs">
                      {m.portfolioUrl && (
                        <a
                          href={m.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <span>Portfolio</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {m.linkedinUrl && (
                        <a
                          href={m.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <span>LinkedIn</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setRequestTarget(m);
                    trackEvent('project_action', 'mentor_modal_open');
                  }}
                >
                  Request Mentorship
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Request Mentorship Modal */}
      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title={`Request Mentorship: ${requestTarget?.fullName ?? ''}`}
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

      {/* Apply to Become a Mentor Modal */}
      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        size="lg"
        title="Apply to Become a Mentor"
        description="Share your engineering qualifications, experience, and notable projects for Admin / Sub-Admin review."
        footer={
          user ? (
            <>
              <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" form="mentor-apply-form" isLoading={submittingApp}>
                Submit Application
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Close
            </Button>
          )
        }
      >
        {!user ? (
          <p className="text-sm text-foreground-secondary">
            Please log in first to submit a mentor application.
          </p>
        ) : (
          <form id="mentor-apply-form" onSubmit={handleApplySubmit} className="space-y-4">
            {applyError && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
                {applyError}
              </p>
            )}
            {applySuccess && (
              <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
                {applySuccess}
              </p>
            )}

            {/* Profile Photo Upload */}
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-subtle p-3.5">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || 'Mentor preview'}
                  className="h-14 w-14 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-primary/10 text-base font-bold text-primary">
                  {getInitials(fullName || profile?.display_name || 'M')}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs font-semibold text-foreground">
                  Profile Photo (JPG, PNG, WebP · max 3 MB)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50">
                    <ImagePlus className="h-3.5 w-3.5 text-primary" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingAvatar}
                      onChange={handleAvatarUpload}
                    />
                  </label>
                  {avatarUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<X className="h-3.5 w-3.5" />}
                      onClick={() => setAvatarUrl('')}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Domain / Specialty" required value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Embedded Systems, AI, PCB..." />
            </div>

            <Input label="Headline / Role" required value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Senior Firmware Engineer at ..." />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Qualifications" required value={qualifications} onChange={(e) => setQualifications(e.target.value)} placeholder="B.Tech ECE, M.S. Robotics..." />
              <Input label="Years of Experience" type="number" min={0} required value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} />
            </div>

            <Textarea label="Experience Details" rows={2} value={experienceDetails} onChange={(e) => setExperienceDetails(e.target.value)} placeholder="Companies, teams, or hardware/software systems shipped..." />

            <Textarea label="Featured Projects (one per line)" rows={2} value={featuredProjectsText} onChange={(e) => setFeaturedProjectsText(e.target.value)} placeholder="Project name or https://... link" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Portfolio URL (https://...)" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} />
              <Input label="LinkedIn URL (https://...)" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
            </div>

            <Textarea label="Mentor Bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="How you can help builders..." />
          </form>
        )}
      </Modal>
    </div>
  );
}
