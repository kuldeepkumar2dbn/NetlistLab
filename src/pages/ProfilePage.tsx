import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Code2,
  ExternalLink,
  GitFork,
  GraduationCap,
  Layers,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { useAuth } from '../features/auth/useAuth';
import {
  getBookmarkedIds,
  getFollowingIds,
  getSavedBookmarkLists,
  loadLocalPortfolio,
  LocalPortfolioBundle,
  toggleFollowCreator,
} from '../features/portfolio/portfolioService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PublicProject } from '../lib/types';
import { isValidHttpUrl } from '../lib/validation';

interface PublicProfileData {
  id: string;
  username: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  website_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  collaboration_status: string;
  skills: string[];
}

export function ProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [localPortfolio, setLocalPortfolio] = useState<LocalPortfolioBundle | null>(null);
  const [following, setFollowing] = useState(false);
  const [openToOpportunities, setOpenToOpportunities] = useState(true);
  const [activeTab, setActiveTab] = useState<'published' | 'replications' | 'saved'>('published');
  const [savedProjectsByList, setSavedProjectsByList] = useState<
    Array<{ listName: string; projects: PublicProject[] }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const cleanUsername = username.toLowerCase();
    const localData = loadLocalPortfolio(cleanUsername);
    setLocalPortfolio(localData);

    if (!isSupabaseConfigured || !supabase) {
      const matchingProjects = SAMPLE_PROJECTS.filter(
        (p) => p.status === 'published' && p.author.username === cleanUsername,
      );
      if (matchingProjects.length > 0) {
        const author = matchingProjects[0]!.author;
        setProfile({
          id: author.id,
          username: author.username,
          display_name: author.display_name,
          headline: localData.settings.headline || 'Engineering & Software Builder',
          bio: localData.settings.bio || 'Builder sharing practical engineering and software projects.',
          website_url: localData.settings.website_url || null,
          github_url: localData.settings.github_url || null,
          linkedin_url: localData.settings.linkedin_url || null,
          collaboration_status: localData.settings.collaboration_status || 'open',
          skills: Array.from(new Set(matchingProjects.flatMap((p) => p.technologies))),
        });
        setProjects(matchingProjects);
      } else {
        setProfile(null);
        setProjects([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    supabase
      .from('profiles')
      .select('id, username, display_name, headline, bio, website_url, github_url, linkedin_url, collaboration_status, skills')
      .eq('username', cleanUsername)
      .eq('is_suspended', false)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load this profile right now.');
        } else {
          setProfile((data as PublicProfileData) ?? null);
        }
        setLoading(false);
      });
  }, [username]);

  useEffect(() => {
    if (!profile) return;
    setOpenToOpportunities(profile.collaboration_status === 'open');
    getFollowingIds(user?.id).then((ids) => {
      setFollowing(ids.includes(profile.id));
    });
    getBookmarkedIds(user?.id).then((ids) => {
      const listMap = new Map<string, PublicProject[]>();
      for (const id of ids) {
        const proj = SAMPLE_PROJECTS.find((p) => p.id === id && p.status === 'published');
        if (!proj) continue;
        const lists = getSavedBookmarkLists(id);
        const targetLists = lists.length > 0 ? lists : ['Ideas to Build'];
        for (const listName of targetLists) {
          const arr = listMap.get(listName) ?? [];
          arr.push(proj);
          listMap.set(listName, arr);
        }
      }
      setSavedProjectsByList(
        Array.from(listMap.entries()).map(([listName, listProjects]) => ({
          listName,
          projects: listProjects,
        })),
      );
    });
  }, [profile, user?.id]);

  const coBuilderProjects = useMemo(() => {
    if (!profile) return [];
    const targetName = profile.display_name.toLowerCase();
    const targetUser = profile.username.toLowerCase();
    return SAMPLE_PROJECTS.filter(
      (p) =>
        p.status === 'published' &&
        p.author.username !== profile.username &&
        (p.universal_metadata?.coBuilders ?? []).some(
          (cb) =>
            cb.name.toLowerCase() === targetName || cb.name.toLowerCase() === targetUser,
        ),
    );
  }, [profile]);

  const allCreditedProjects = useMemo(
    () => [...projects, ...coBuilderProjects],
    [projects, coBuilderProjects],
  );

  const skillBreakdown = useMemo(() => {
    const categoryCounts = new Map<string, number>();
    const toolCounts = new Map<string, number>();
    for (const p of allCreditedProjects) {
      categoryCounts.set(p.category.name, (categoryCounts.get(p.category.name) ?? 0) + 1);
      for (const tech of p.technologies) {
        toolCounts.set(tech, (toolCounts.get(tech) ?? 0) + 1);
      }
    }
    return {
      categories: Array.from(categoryCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      topTools: Array.from(toolCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    };
  }, [allCreditedProjects]);

  const replicatedProjects = useMemo(
    () =>
      allCreditedProjects.filter((p) => Boolean(p.universal_metadata?.remixedFrom)),
    [allCreditedProjects],
  );

  async function handleToggleFollow() {
    if (!profile) return;
    const next = await toggleFollowCreator(profile.id, following, user?.id);
    setFollowing(next);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState title="Failed to load profile" description={loadError} />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Profile not found"
          description="This user profile does not exist or is currently unavailable."
          action={
            <Link to="/projects">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Explore Projects
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const safeWebsite = profile.website_url && isValidHttpUrl(profile.website_url) ? profile.website_url : null;
  const safeGithub = profile.github_url && isValidHttpUrl(profile.github_url) ? profile.github_url : null;
  const safeLinkedin = profile.linkedin_url && isValidHttpUrl(profile.linkedin_url) ? profile.linkedin_url : null;
  const structuredSkills = localPortfolio?.skills ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Card padding="lg">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <User className="h-8 w-8" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">{profile.display_name}</h1>
                {openToOpportunities && (
                  <Badge variant="success">Open to Internships / Freelance</Badge>
                )}
                {user?.id === profile.id && (
                  <button
                    type="button"
                    onClick={() => setOpenToOpportunities((prev) => !prev)}
                    className="rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                  >
                    {openToOpportunities ? 'Set Unavailable' : 'Mark Open to Work'}
                  </button>
                )}
              </div>
              <p className="text-sm text-muted">@{profile.username}</p>
              {profile.headline && (
                <p className="mt-1 text-sm font-medium text-foreground-secondary">{profile.headline}</p>
              )}
              {profile.bio && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground-secondary">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user?.id !== profile.id && (
              <Button
                variant={following ? 'outline' : 'primary'}
                size="sm"
                onClick={handleToggleFollow}
                leftIcon={following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              >
                {following ? 'Following' : 'Follow'}
              </Button>
            )}
            {safeWebsite && (
              <a href={safeWebsite} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                  Website
                </Button>
              </a>
            )}
            {safeGithub && (
              <a href={safeGithub} target="_blank" rel="noopener noreferrer">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Code2 className="h-3.5 w-3.5" />}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                >
                  GitHub
                </Button>
              </a>
            )}
            {safeLinkedin && (
              <a href={safeLinkedin} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                  LinkedIn
                </Button>
              </a>
            )}
          </div>
        </div>
      </Card>

      {/* Auto-Generated Skill Breakdown from Published Projects */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-foreground">
              Auto-Generated Skill & Stack Breakdown
            </h2>
          </div>
          <span className="text-xs text-muted">
            Computed from {allCreditedProjects.length} published{' '}
            {allCreditedProjects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>

        {allCreditedProjects.length === 0 ? (
          <p className="text-sm text-muted">
            Publish or co-build a project to generate verified category and stack stats.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-foreground-secondary">
              {skillBreakdown.categories.map((cat) => (
                <Badge key={cat.name} variant="primary">
                  {cat.count} {cat.name} {cat.count === 1 ? 'Project' : 'Projects'}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">Top Tools:</span>
              {skillBreakdown.topTools.map((tool) => (
                <span
                  key={tool.name}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  <span>{tool.name}</span>
                  <span className="text-[10px] text-muted">×{tool.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {structuredSkills.length > 0 && (
          <div className="border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium text-muted">Portfolio Evidence</p>
            <div className="flex flex-wrap gap-2">
              {structuredSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm"
                >
                  <span className="font-medium text-foreground">{sk.skill_name}</span>
                  <span className="text-xs capitalize text-muted">({sk.proficiency})</span>
                  <Badge variant={sk.verification_status === 'evidence_linked' ? 'primary' : 'neutral'}>
                    {sk.verification_status === 'evidence_linked' ? 'Evidence Linked' : 'Self-Reported'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Education & Experience */}
      {((localPortfolio?.education.length ?? 0) > 0 || (localPortfolio?.experience.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {(localPortfolio?.education.length ?? 0) > 0 && (
            <Card padding="lg" className="space-y-3">
              <div className="flex items-center gap-2 text-foreground">
                <GraduationCap className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Education</h2>
              </div>
              {localPortfolio!.education.map((ed) => (
                <div key={ed.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
                  <p className="font-medium text-foreground">{ed.degree}</p>
                  <p className="text-sm text-foreground-secondary">{ed.institution}</p>
                  <p className="text-xs text-muted">{ed.start_year} – {ed.is_current ? 'Present' : ed.end_year}</p>
                </div>
              ))}
            </Card>
          )}
          {(localPortfolio?.experience.length ?? 0) > 0 && (
            <Card padding="lg" className="space-y-3">
              <div className="flex items-center gap-2 text-foreground">
                <Briefcase className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Experience</h2>
              </div>
              {localPortfolio!.experience.map((ex) => (
                <div key={ex.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
                  <p className="font-medium text-foreground">{ex.role_title}</p>
                  <p className="text-sm text-foreground-secondary">{ex.organization}</p>
                  {ex.description && <p className="mt-1 text-xs text-muted">{ex.description}</p>}
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* Profile Tabs: Published Projects | Replications | Saved Lists */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('published')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'published'
                ? 'bg-primary text-white'
                : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Published Projects ({allCreditedProjects.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('replications')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'replications'
                ? 'bg-primary text-white'
                : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            <GitFork className="h-4 w-4" aria-hidden="true" />
            <span>Replications ("I Built This") ({replicatedProjects.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'saved'
                ? 'bg-primary text-white'
                : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
            }`}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            <span>Saved Lists ({savedProjectsByList.reduce((acc, l) => acc + l.projects.length, 0)})</span>
          </button>
        </div>

        {activeTab === 'published' && (
          allCreditedProjects.length === 0 ? (
            <EmptyState
              title="No published projects yet"
              description="This builder has not published any public projects yet."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
              {coBuilderProjects.map((p) => (
                <div key={`cobuild-${p.id}`} className="relative">
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    Co-Builder Credited
                  </div>
                  <ProjectCard project={p} />
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === 'replications' && (
          replicatedProjects.length === 0 ? (
            <EmptyState
              title="No replications logged yet"
              description="Projects replicated or remixed with 'I Built This' will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {replicatedProjects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          )
        )}

        {activeTab === 'saved' && (
          savedProjectsByList.length === 0 ? (
            <EmptyState
              title="No saved project lists yet"
              description="Bookmark projects into Ideas to Build, Reference Circuits, or UI Inspiration to see them here."
            />
          ) : (
            <div className="space-y-8">
              {savedProjectsByList.map((group) => (
                <div key={group.listName} className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground">{group.listName}</h3>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {group.projects.map((p) => (
                      <ProjectCard key={`${group.listName}-${p.id}`} project={p} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </section>
    </div>
  );
}
