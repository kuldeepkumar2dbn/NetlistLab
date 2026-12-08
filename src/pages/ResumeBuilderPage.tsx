import { Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button, Card } from '../components/ui';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { useAuth } from '../features/auth/useAuth';
import { loadLocalPortfolio } from '../features/portfolio/portfolioService';

export function ResumeBuilderPage() {
  const { user, profile } = useAuth();
  const storageKey = profile?.username ?? user?.id ?? 'guest';
  const bundle = loadLocalPortfolio(storageKey);

  const userProjects = SAMPLE_PROJECTS.filter((p) => p.status === 'published').slice(0, 3);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <div className="flex gap-2">
          <Link to="/dashboard/portfolio">
            <Button variant="outline" size="sm">
              Edit Portfolio Data
            </Button>
          </Link>
          <Button size="sm" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
            Print / Export PDF
          </Button>
        </div>
      </div>

      {/* Printable Resume Sheet */}
      <Card padding="lg" className="space-y-6 bg-white text-slate-900 print:border-none print:p-0 print:shadow-none">
        <header className="border-b border-slate-200 pb-4">
          <h1 className="text-3xl font-bold text-slate-900">
            {profile?.display_name ?? 'Builder Name'}
          </h1>
          <p className="mt-1 text-base font-medium text-slate-700">
            {bundle.settings.headline || 'Engineering & Software Portfolio'}
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
            {profile?.username && <span>showcase/@{profile.username}</span>}
            {bundle.settings.github_url && <span>{bundle.settings.github_url}</span>}
            {bundle.settings.linkedin_url && <span>{bundle.settings.linkedin_url}</span>}
            {bundle.settings.website_url && <span>{bundle.settings.website_url}</span>}
          </div>
        </header>

        {bundle.settings.bio && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Summary</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{bundle.settings.bio}</p>
          </section>
        )}

        {bundle.skills.length > 0 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Skills</h2>
            <p className="mt-1.5 text-sm text-slate-700">
              {bundle.skills.map((s) => `${s.skill_name} (${s.proficiency})`).join(' • ')}
            </p>
          </section>
        )}

        {bundle.experience.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Experience</h2>
            {bundle.experience.map((ex) => (
              <div key={ex.id}>
                <p className="text-sm font-semibold text-slate-900">
                  {ex.role_title} — {ex.organization}
                </p>
                {ex.description && <p className="text-xs text-slate-600">{ex.description}</p>}
              </div>
            ))}
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
            Selected Projects
          </h2>
          {userProjects.map((proj) => (
            <div key={proj.id}>
              <p className="text-sm font-semibold text-slate-900">
                {proj.title}{' '}
                <span className="font-normal text-slate-600">
                  ({proj.technologies.join(', ')})
                </span>
              </p>
              <p className="text-xs text-slate-700">{proj.summary}</p>
            </div>
          ))}
        </section>

        {bundle.education.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Education</h2>
            {bundle.education.map((ed) => (
              <div key={ed.id}>
                <p className="text-sm font-semibold text-slate-900">{ed.degree}</p>
                <p className="text-xs text-slate-600">
                  {ed.institution} ({ed.start_year} – {ed.is_current ? 'Present' : ed.end_year})
                </p>
              </div>
            ))}
          </section>
        )}
      </Card>
    </div>
  );
}
