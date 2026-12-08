import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { AiAssistantPanel } from '../components/ai/AiAssistantPanel';
import { Badge, Button, Card, Input, Select, Textarea } from '../components/ui';
import { aiService } from '../features/ai/aiService';
import { useAuth } from '../features/auth/useAuth';
import {
  CollaborationStatus,
  loadLocalPortfolio,
  LocalPortfolioBundle,
  saveLocalPortfolio,
  SkillCategory,
  SkillProficiency,
} from '../features/portfolio/portfolioService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isValidHttpUrl } from '../lib/validation';

export function PortfolioEditorPage() {
  const { user, profile } = useAuth();
  const storageKey = profile?.username ?? user?.id ?? 'guest';

  const [bundle, setBundle] = useState<LocalPortfolioBundle>(() => loadLocalPortfolio(storageKey));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // New skill draft
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState<SkillCategory>('technical');
  const [skillProficiency, setSkillProficiency] = useState<SkillProficiency>('intermediate');
  const [skillEvidenceSlug, setSkillEvidenceSlug] = useState('');

  // New education draft
  const [institution, setInstitution] = useState('');
  const [degree, setDegree] = useState('');
  const [startYear, setStartYear] = useState('2023');

  // New experience draft
  const [organization, setOrganization] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [expDesc, setExpDesc] = useState('');

  function addSkill() {
    const name = skillName.trim();
    if (!name) return;
    const hasEvidence = Boolean(skillEvidenceSlug.trim());
    setBundle((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          id: crypto.randomUUID(),
          skill_name: name,
          category: skillCategory,
          proficiency: skillProficiency,
          verification_status: hasEvidence ? 'evidence_linked' : 'self_reported',
          linked_project_slug: hasEvidence ? skillEvidenceSlug.trim() : null,
        },
      ],
    }));
    setSkillName('');
    setSkillEvidenceSlug('');
  }

  function addEducation() {
    if (!institution.trim() || !degree.trim()) return;
    setBundle((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          id: crypto.randomUUID(),
          institution: institution.trim(),
          degree: degree.trim(),
          field_of_study: '',
          start_year: Number(startYear) || 2024,
          end_year: null,
          is_current: true,
        },
      ],
    }));
    setInstitution('');
    setDegree('');
  }

  function addExperience() {
    if (!organization.trim() || !roleTitle.trim()) return;
    setBundle((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: crypto.randomUUID(),
          organization: organization.trim(),
          role_title: roleTitle.trim(),
          description: expDesc.trim(),
          start_date: new Date().toISOString().slice(0, 10),
          end_date: null,
          is_current: true,
        },
      ],
    }));
    setOrganization('');
    setRoleTitle('');
    setExpDesc('');
  }

  async function handleSaveAll() {
    setErrorMsg(null);
    setSavedMsg(null);

    const { website_url, github_url, linkedin_url } = bundle.settings;
    for (const [label, url] of [
      ['Website URL', website_url],
      ['GitHub URL', github_url],
      ['LinkedIn URL', linkedin_url],
    ] as const) {
      if (url.trim() && !isValidHttpUrl(url)) {
        setErrorMsg(`${label} must start with http:// or https://.`);
        return;
      }
    }

    setSaving(true);
    saveLocalPortfolio(storageKey, bundle);

    if (isSupabaseConfigured && supabase && user) {
      const { error } = await supabase
        .from('profiles')
        .update({
          headline: bundle.settings.headline.trim() || null,
          bio: bundle.settings.bio.trim() || null,
          website_url: website_url.trim() || null,
          github_url: github_url.trim() || null,
          linkedin_url: linkedin_url.trim() || null,
          collaboration_status: bundle.settings.collaboration_status,
          open_to_opportunities: bundle.settings.open_to_opportunities,
          portfolio_visibility: {
            show_education: bundle.settings.show_education,
            show_experience: bundle.settings.show_experience,
            show_skills: bundle.settings.show_skills,
            show_certificates: true,
          },
        })
        .eq('id', user.id);

      if (error) {
        setSaving(false);
        setErrorMsg('Saved locally, but failed to sync to Supabase profile.');
        return;
      }
    }

    setSaving(false);
    setSavedMsg('Portfolio settings saved successfully.');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Dashboard
      </Link>

      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary">Personal Portfolio Builder</Badge>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Customize Your Portfolio
          </h1>
          <p className="mt-1 text-sm text-foreground-secondary">
            Manage your introduction, skills with project evidence, education, experience, and privacy controls.
          </p>
        </div>
        {profile?.username && (
          <Link to={`/profile/${profile.username}`}>
            <Button variant="outline" size="sm">
              View Public Portfolio
            </Button>
          </Link>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300" role="alert">
          {errorMsg}
        </div>
      )}

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Introduction & Links */}
      <Card padding="lg" className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Introduction & Links</h2>
        <Input
          label="Headline"
          value={bundle.settings.headline}
          onChange={(e) =>
            setBundle((p) => ({ ...p, settings: { ...p.settings, headline: e.target.value } }))
          }
          placeholder="e.g., Embedded Systems & Full-Stack Engineering Student"
        />
        <Textarea
          label="About / Introduction"
          rows={3}
          value={bundle.settings.bio}
          onChange={(e) =>
            setBundle((p) => ({ ...p, settings: { ...p.settings, bio: e.target.value } }))
          }
          placeholder="Summarize your technical focus, practical builds, and interests..."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="GitHub URL"
            type="url"
            value={bundle.settings.github_url}
            onChange={(e) =>
              setBundle((p) => ({ ...p, settings: { ...p.settings, github_url: e.target.value } }))
            }
            placeholder="https://github.com/username"
          />
          <Input
            label="LinkedIn URL"
            type="url"
            value={bundle.settings.linkedin_url}
            onChange={(e) =>
              setBundle((p) => ({ ...p, settings: { ...p.settings, linkedin_url: e.target.value } }))
            }
            placeholder="https://linkedin.com/in/username"
          />
          <Input
            label="Personal Website"
            type="url"
            value={bundle.settings.website_url}
            onChange={(e) =>
              setBundle((p) => ({ ...p, settings: { ...p.settings, website_url: e.target.value } }))
            }
            placeholder="https://yoursite.com"
          />
        </div>
      </Card>

      {/* Skills Management */}
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Skill-Based Profile</h2>
          <p className="text-xs text-muted">
            Self-reported skills are labeled clearly; link a published project slug to attach practical evidence.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input
            placeholder="Skill (e.g., ESP32, React)"
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
          />
          <Select
            value={skillCategory}
            onChange={(e) => setSkillCategory(e.target.value as SkillCategory)}
            options={[
              { value: 'technical', label: 'Technical' },
              { value: 'tool', label: 'Tool / Framework' },
              { value: 'soft', label: 'Professional / Soft' },
            ]}
          />
          <Select
            value={skillProficiency}
            onChange={(e) => setSkillProficiency(e.target.value as SkillProficiency)}
            options={[
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
              { value: 'expert', label: 'Expert' },
            ]}
          />
          <Input
            placeholder="Project slug (optional)"
            value={skillEvidenceSlug}
            onChange={(e) => setSkillEvidenceSlug(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" onClick={addSkill} leftIcon={<Plus className="h-4 w-4" />}>
          Add Skill
        </Button>

        {bundle.skills.length > 0 && (
          <div className="divide-y divide-border rounded-lg border border-border">
            {bundle.skills.map((sk) => (
              <div key={sk.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">{sk.skill_name}</span>
                  <Badge variant="neutral" className="capitalize">{sk.proficiency}</Badge>
                  <Badge variant={sk.verification_status === 'evidence_linked' ? 'primary' : 'warning'}>
                    {sk.verification_status === 'evidence_linked' ? 'Evidence Linked' : 'Self-Reported'}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBundle((p) => ({ ...p, skills: p.skills.filter((s) => s.id !== sk.id) }))
                  }
                  className="rounded p-1 text-muted hover:text-red-600"
                  aria-label="Remove skill"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Education & Experience */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Education</h2>
          <Input placeholder="Institution" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <Input placeholder="Degree / Program" value={degree} onChange={(e) => setDegree(e.target.value)} />
            </div>
            <Input type="number" placeholder="Year" value={startYear} onChange={(e) => setStartYear(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" onClick={addEducation} leftIcon={<Plus className="h-4 w-4" />}>
            Add Education
          </Button>
          {bundle.education.map((ed) => (
            <div key={ed.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
              <div>
                <p className="font-medium text-foreground">{ed.degree}</p>
                <p className="text-xs text-muted">{ed.institution} ({ed.start_year})</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBundle((p) => ({ ...p, education: p.education.filter((x) => x.id !== ed.id) }))
                }
                className="text-muted hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Experience</h2>
          <Input placeholder="Organization" value={organization} onChange={(e) => setOrganization(e.target.value)} />
          <Input placeholder="Role Title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />
          <Textarea rows={2} placeholder="Brief summary..." value={expDesc} onChange={(e) => setExpDesc(e.target.value)} />
          <Button variant="outline" size="sm" onClick={addExperience} leftIcon={<Plus className="h-4 w-4" />}>
            Add Experience
          </Button>
          {bundle.experience.map((ex) => (
            <div key={ex.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
              <div>
                <p className="font-medium text-foreground">{ex.role_title}</p>
                <p className="text-xs text-muted">{ex.organization}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBundle((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== ex.id) }))
                }
                className="text-muted hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </Card>
      </div>

      {/* Privacy & Visibility Controls */}
      <Card padding="lg" className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Collaboration & Privacy Controls</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Collaboration Availability"
            value={bundle.settings.collaboration_status}
            onChange={(e) =>
              setBundle((p) => ({
                ...p,
                settings: { ...p.settings, collaboration_status: e.target.value as CollaborationStatus },
              }))
            }
            options={[
              { value: 'open', label: 'Open to Collaborations' },
              { value: 'busy', label: 'Currently Busy' },
              { value: 'not_looking', label: 'Not Looking' },
            ]}
          />
          <div className="flex items-center gap-3 pt-6">
            <input
              id="open_to_opportunities"
              type="checkbox"
              checked={bundle.settings.open_to_opportunities}
              onChange={(e) =>
                setBundle((p) => ({
                  ...p,
                  settings: { ...p.settings, open_to_opportunities: e.target.checked },
                }))
              }
              className="h-4 w-4 rounded border-border text-btn-primary"
            />
            <label htmlFor="open_to_opportunities" className="text-sm text-foreground">
              Allow authorized recruiters to discover my public portfolio
            </label>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <AiAssistantPanel
          title="AI Portfolio Assistant"
          description="Get suggestions to sharpen your headline, introduction, and portfolio structure."
          actionLabel="Improve Intro"
          onRun={() =>
            aiService.assistPortfolio({
              headline: bundle.settings.headline,
              bio: bundle.settings.bio,
              skillsCount: bundle.skills.length,
            })
          }
        />
        <AiAssistantPanel
          title="AI Skill Analyzer"
          description="Suggest skills from your bio and experience. You choose which skills to add."
          actionLabel="Suggest Skills"
          onRun={() =>
            aiService.analyzeSkills(
              `${bundle.settings.headline} ${bundle.settings.bio} ${bundle.experience.map((e) => e.description).join(' ')}`,
            )
          }
        />
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSaveAll} isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
          Save Portfolio
        </Button>
      </div>
    </div>
  );
}
