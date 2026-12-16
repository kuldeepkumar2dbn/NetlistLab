import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Code2,
  Eye,
  EyeOff,
  FileText,
  GitFork,
  Globe,
  Layers,
  Linkedin,
  Pencil,
  Pin,
  Plus,
  Search,
  Star,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { ProfileEditFormValues, ProfileEditModal } from '../components/profile/ProfileEditModal';
import { ProfileProjectCard } from '../components/profile/ProfileProjectCard';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton } from '../components/ui';
import { SEED_CREATOR_PROFILES } from '../data/curated-projects';
import { getUserSolutionsCount } from '../lib/community';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { useAuth } from '../features/auth/useAuth';
import {
  deleteOwnerProject,
  getBookmarkedIds,
  getDeletedProjectIds,
  getFollowingIds,
  getPinnedProjectIds,
  getProjectStatusOverrides,
  getSavedBookmarkLists,
  loadLocalPortfolio,
  LocalPortfolioBundle,
  setProjectStatusOverride,
  toggleFollowCreator,
  togglePinProject,
  updateOwnerProfileSettings,
} from '../features/portfolio/portfolioService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PublicProject } from '../lib/types';
import { isValidHttpUrl } from '../lib/validation';

interface PublicProfileData {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  institute: string | null;
  bio: string | null;
  website_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  collaboration_status: string;
  open_to_opportunities: boolean;
}

type ProfileTab = 'projects' | 'replications' | 'drafts' | 'saved';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NL';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function ProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const { user, profile: authProfile } = useAuth();

  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [rawProjects, setRawProjects] = useState<PublicProject[]>([]);
  const [localPortfolio, setLocalPortfolio] = useState<LocalPortfolioBundle | null>(null);

  const [following, setFollowing] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<ProfileTab>('projects');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, 'published' | 'draft'>>({});
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [savedProjectsByList, setSavedProjectsByList] = useState<
    Array<{ listName: string; projects: PublicProject[] }>
  >([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const cleanUsername = username.toLowerCase();
    const localData = loadLocalPortfolio(cleanUsername);
    const seedProfile = SEED_CREATOR_PROFILES[cleanUsername];
    const savedPins = getPinnedProjectIds(cleanUsername);
    setLocalPortfolio(localData);
    setPinnedIds(savedPins.length > 0 ? savedPins : (seedProfile?.pinnedProjectIds ?? []));
    setStatusOverrides(getProjectStatusOverrides(cleanUsername));
    setDeletedIds(getDeletedProjectIds(cleanUsername));
    setIsPreviewMode(false);
    setActiveTab('projects');

    if (!isSupabaseConfigured || !supabase) {
      const matchingProjects = SAMPLE_PROJECTS.filter(
        (p) => p.status === 'published' && p.author.username.toLowerCase() === cleanUsername,
      );
      if (matchingProjects.length > 0 || seedProfile) {
        const author = matchingProjects[0]?.author;
        setProfile({
          id: seedProfile?.id ?? author!.id,
          username: seedProfile?.username ?? author!.username,
          display_name:
            localData.settings.display_name || seedProfile?.display_name || author!.display_name,
          avatar_url: localData.settings.avatar_url || author?.avatar_url || null,
          institute:
            localData.settings.institute || seedProfile?.institute || author?.institute || null,
          bio:
            localData.settings.bio ||
            seedProfile?.bio ||
            'Builder sharing practical hardware, software, and AI projects.',
          website_url: localData.settings.website_url || seedProfile?.website_url || null,
          github_url: localData.settings.github_url || seedProfile?.github_url || null,
          linkedin_url: localData.settings.linkedin_url || seedProfile?.linkedin_url || null,
          collaboration_status: localData.settings.collaboration_status || 'open',
          open_to_opportunities:
            localData.settings.open_to_opportunities ||
            (seedProfile?.open_to_opportunities ??
              (localData.settings.collaboration_status || 'open') === 'open'),
        });
        setRawProjects(matchingProjects);
      } else if (authProfile && authProfile.username.toLowerCase() === cleanUsername) {
        setProfile({
          id: authProfile.id,
          username: authProfile.username,
          display_name: localData.settings.display_name || authProfile.display_name,
          avatar_url: localData.settings.avatar_url || authProfile.avatar_url,
          institute: localData.settings.institute || null,
          bio: localData.settings.bio || '',
          website_url: localData.settings.website_url || null,
          github_url: localData.settings.github_url || null,
          linkedin_url: localData.settings.linkedin_url || null,
          collaboration_status: localData.settings.collaboration_status || 'open',
          open_to_opportunities: localData.settings.open_to_opportunities,
        });
        setRawProjects([]);
      } else {
        setProfile(null);
        setRawProjects([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    async function loadSupabaseProfile() {
      if (!supabase) return;

      const { data, error } = await supabase
        .from('public_profiles')
        .select(
          'id, username, full_name, display_name, avatar_url, bio, institute, website_url, github_url, linkedin_url, collaboration_status',
        )
        .eq('username', cleanUsername)
        .maybeSingle();

      let row: Record<string, unknown> | null = data as Record<string, unknown> | null;

      // Fallback minimal query if public_profiles view isn't migrated yet
      if (error) {
        const minimal = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .eq('username', cleanUsername)
          .maybeSingle();
        if (!minimal.error && minimal.data) {
          row = minimal.data as Record<string, unknown>;
        }
      }

      if (row) {
        setProfile({
          id: row.id as string,
          username: row.username as string,
          display_name:
            (localData.settings.display_name ||
              (row.display_name as string | null) ||
              (row.full_name as string | null) ||
              (row.username as string)) as string,
          avatar_url: (localData.settings.avatar_url || row.avatar_url || null) as string | null,
          institute: (localData.settings.institute || row.institute || null) as string | null,
          bio: (localData.settings.bio || row.bio || '') as string | null,
          website_url: (localData.settings.website_url || row.website_url || null) as string | null,
          github_url: (localData.settings.github_url || row.github_url || null) as string | null,
          linkedin_url: (localData.settings.linkedin_url || row.linkedin_url || null) as string | null,
          collaboration_status: (row.collaboration_status as string) || 'open',
          open_to_opportunities:
            localData.settings.open_to_opportunities ||
            ((row.collaboration_status as string) || 'open') === 'open',
        });
        setLoading(false);
        return;
      }

      // Fallback to authenticated user's profile or curated creator profile
      const matchingProjects = SAMPLE_PROJECTS.filter(
        (p) => p.status === 'published' && p.author.username.toLowerCase() === cleanUsername,
      );
      if (matchingProjects.length > 0 || seedProfile) {
        const author = matchingProjects[0]?.author;
        setProfile({
          id: seedProfile?.id ?? author!.id,
          username: seedProfile?.username ?? author!.username,
          display_name:
            localData.settings.display_name || seedProfile?.display_name || author!.display_name,
          avatar_url: localData.settings.avatar_url || author?.avatar_url || null,
          institute:
            localData.settings.institute || seedProfile?.institute || author?.institute || null,
          bio:
            localData.settings.bio ||
            seedProfile?.bio ||
            'Builder sharing practical hardware, software, and AI projects.',
          website_url: localData.settings.website_url || seedProfile?.website_url || null,
          github_url: localData.settings.github_url || seedProfile?.github_url || null,
          linkedin_url: localData.settings.linkedin_url || seedProfile?.linkedin_url || null,
          collaboration_status: localData.settings.collaboration_status || 'open',
          open_to_opportunities:
            localData.settings.open_to_opportunities ||
            (seedProfile?.open_to_opportunities ??
              (localData.settings.collaboration_status || 'open') === 'open'),
        });
        setRawProjects(matchingProjects);
      } else if (authProfile && authProfile.username.toLowerCase() === cleanUsername) {
        setProfile({
          id: authProfile.id,
          username: authProfile.username,
          display_name: localData.settings.display_name || authProfile.display_name,
          avatar_url: localData.settings.avatar_url || authProfile.avatar_url,
          institute: localData.settings.institute || null,
          bio: localData.settings.bio || '',
          website_url: localData.settings.website_url || null,
          github_url: localData.settings.github_url || null,
          linkedin_url: localData.settings.linkedin_url || null,
          collaboration_status: localData.settings.collaboration_status || 'open',
          open_to_opportunities: localData.settings.open_to_opportunities,
        });
        setRawProjects([]);
      } else {
        setProfile(null);
      }
      setLoading(false);
    }

    void loadSupabaseProfile();
  }, [username, authProfile]);

  useEffect(() => {
    if (!profile) return;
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

  const isOwner = Boolean(user && profile && user.id === profile.id);
  const showOwnerControls = isOwner && !isPreviewMode;

  useEffect(() => {
    if (!showOwnerControls && (activeTab === 'drafts' || activeTab === 'saved')) {
      setActiveTab('projects');
    }
  }, [showOwnerControls, activeTab]);

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  }

  async function handleToggleFollow() {
    if (!profile) return;
    const next = await toggleFollowCreator(profile.id, following, user?.id);
    setFollowing(next);
  }

  const coBuilderProjects = useMemo(() => {
    if (!profile) return [];
    const targetName = profile.display_name.toLowerCase();
    const targetUser = profile.username.toLowerCase();
    return SAMPLE_PROJECTS.filter(
      (p) =>
        p.status === 'published' &&
        !deletedIds.includes(p.id) &&
        p.author.username.toLowerCase() !== targetUser &&
        (p.universal_metadata?.coBuilders ?? []).some(
          (cb) => cb.name.toLowerCase() === targetName || cb.name.toLowerCase() === targetUser,
        ),
    );
  }, [profile, deletedIds]);

  const activeProjects = useMemo(() => {
    return rawProjects
      .filter((p) => !deletedIds.includes(p.id))
      .map((p) => ({
        ...p,
        effectiveStatus: statusOverrides[p.id] ?? (p.status === 'draft' ? 'draft' : 'published'),
      }));
  }, [rawProjects, deletedIds, statusOverrides]);

  const publishedProjects = useMemo(
    () => [
      ...activeProjects.filter((p) => p.effectiveStatus === 'published'),
      ...coBuilderProjects.map((p) => ({ ...p, effectiveStatus: 'published' as const })),
    ],
    [activeProjects, coBuilderProjects],
  );

  const draftProjects = useMemo(
    () => activeProjects.filter((p) => p.effectiveStatus === 'draft'),
    [activeProjects],
  );

  const replicatedProjects = useMemo(
    () => publishedProjects.filter((p) => Boolean(p.universal_metadata?.remixedFrom)),
    [publishedProjects],
  );

  const pinnedProjects = useMemo(
    () =>
      publishedProjects
        .filter((p) => pinnedIds.includes(p.id))
        .slice(0, 3),
    [publishedProjects, pinnedIds],
  );

  const topSkills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of publishedProjects) {
      for (const tech of p.technologies) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
  }, [publishedProjects]);

  const totalStars = useMemo(
    () => publishedProjects.reduce((sum, p) => sum + p.rating_count, 0),
    [publishedProjects],
  );

  const userCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of activeProjects) {
      map.set(p.category.slug, p.category.name);
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [activeProjects]);

  const filteredPublished = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedProjects.filter((p) => {
      if (categoryFilter && p.category.slug !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.summary} ${p.technologies.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publishedProjects, searchQuery, categoryFilter]);

  async function handleSaveProfile(values: ProfileEditFormValues) {
    if (!profile) return;
    const updated = await updateOwnerProfileSettings(
      profile.id,
      user?.id,
      profile.username,
      {
        display_name: values.display_name,
        avatar_url: values.avatar_url,
        institute: values.institute,
        bio: values.bio,
        github_url: values.github_url,
        linkedin_url: values.linkedin_url,
        website_url: values.website_url,
        open_to_opportunities: values.open_to_opportunities,
        collaboration_status: values.open_to_opportunities ? 'open' : 'busy',
      },
    );
    setLocalPortfolio(updated);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            display_name: values.display_name,
            avatar_url: values.avatar_url || null,
            institute: values.institute || null,
            bio: values.bio || null,
            github_url: values.github_url || null,
            linkedin_url: values.linkedin_url || null,
            website_url: values.website_url || null,
            open_to_opportunities: values.open_to_opportunities,
            collaboration_status: values.open_to_opportunities ? 'open' : 'busy',
          }
        : prev,
    );
    showToast('Profile updated.');
  }

  async function handleTogglePin(project: PublicProject) {
    if (!profile) return;
    try {
      const res = await togglePinProject(project.id, profile.id, user?.id, profile.username);
      if (res.error) {
        showToast(res.error);
        return;
      }
      setPinnedIds(res.pinnedIds);
      showToast(res.pinnedIds.includes(project.id) ? 'Pinned to profile.' : 'Unpinned from profile.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update pin.');
    }
  }

  async function handleToggleDraft(project: PublicProject) {
    if (!profile) return;
    const current = statusOverrides[project.id] ?? 'published';
    const next = current === 'draft' ? 'published' : 'draft';
    try {
      const updated = await setProjectStatusOverride(
        project.id,
        next,
        profile.id,
        user?.id,
        profile.username,
      );
      setStatusOverrides(updated);
      showToast(next === 'draft' ? 'Moved to drafts.' : 'Project published.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update project status.');
    }
  }

  async function handleDeleteProject(project: PublicProject) {
    if (!profile) return;
    try {
      const updatedDeleted = await deleteOwnerProject(
        project.id,
        profile.id,
        user?.id,
        profile.username,
      );
      setDeletedIds(updatedDeleted);
      setPinnedIds((prev) => prev.filter((id) => id !== project.id));
      showToast(`Deleted "${project.title}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete project.');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_1fr]">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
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
            <Link to="/explore">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Explore Projects
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const safeAvatar = profile.avatar_url && isValidHttpUrl(profile.avatar_url) ? profile.avatar_url : null;
  const safeWebsite = profile.website_url && isValidHttpUrl(profile.website_url) ? profile.website_url : null;
  const safeGithub = profile.github_url && isValidHttpUrl(profile.github_url) ? profile.github_url : null;
  const safeLinkedin = profile.linkedin_url && isValidHttpUrl(profile.linkedin_url) ? profile.linkedin_url : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {toastMsg && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm"
        >
          {toastMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_1fr] lg:items-start">
        {/* LEFT COLUMN — Sticky Compact Person Details Card */}
        <aside className="lg:sticky lg:top-20">
          <Card padding="lg" className="space-y-5">
            {/* Avatar + Identity */}
            <div className="flex flex-col items-start gap-3">
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={profile.display_name}
                  className="h-20 w-20 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-border bg-surface-subtle text-xl font-bold text-foreground">
                  {getInitials(profile.display_name)}
                </div>
              )}

              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  {profile.display_name}
                </h1>
                <p className="font-mono text-xs text-muted">@{profile.username}</p>
              </div>

              {profile.institute && (
                <Link
                  to={`/explore?institute=${encodeURIComponent(profile.institute)}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground-secondary transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>{profile.institute}</span>
                </Link>
              )}

              {profile.open_to_opportunities && (
                <Badge variant="success">Open to Internships / Freelance</Badge>
              )}
            </div>

            {/* Short Bio */}
            {profile.bio && (
              <p className="line-clamp-2 text-xs leading-relaxed text-foreground-secondary">
                {profile.bio}
              </p>
            )}

            {/* External Links */}
            {(safeGithub || safeLinkedin || safeWebsite) && (
              <div className="flex flex-wrap gap-2">
                {safeGithub && (
                  <a href={safeGithub} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" leftIcon={<Code2 className="h-3.5 w-3.5" />}>
                      GitHub
                    </Button>
                  </a>
                )}
                {safeLinkedin && (
                  <a href={safeLinkedin} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" leftIcon={<Linkedin className="h-3.5 w-3.5" />}>
                      LinkedIn
                    </Button>
                  </a>
                )}
                {safeWebsite && (
                  <a href={safeWebsite} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" leftIcon={<Globe className="h-3.5 w-3.5" />}>
                      Portfolio
                    </Button>
                  </a>
                )}
              </div>
            )}

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-2 border-y border-border py-3">
              <div>
                <p className="font-mono text-lg font-bold text-foreground">
                  {publishedProjects.length}
                </p>
                <p className="text-[11px] text-muted">Builds</p>
              </div>
              <div>
                <p className="flex items-center gap-1 font-mono text-lg font-bold text-foreground">
                  <Star className="h-4 w-4 text-[#DC2626] dark:text-[#F43F5E]" aria-hidden="true" />
                  {totalStars}
                </p>
                <p className="text-[11px] text-muted">Stars</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#0069FD] dark:text-[#60A5FA]">
                  {getUserSolutionsCount(profile.username)}
                </p>
                <p className="text-[11px] text-muted">Solutions</p>
              </div>
            </div>

            {/* Top 3-5 Auto-Generated Skills */}
            {topSkills.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Top Stack
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-foreground"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Owner Edit Profile OR Visitor Follow */}
            <div className="pt-1">
              {showOwnerControls ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setEditModalOpen(true)}
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                >
                  Edit Profile
                </Button>
              ) : (
                !isOwner && (
                  <Button
                    variant={following ? 'outline' : 'primary'}
                    size="sm"
                    className="w-full"
                    onClick={handleToggleFollow}
                    leftIcon={
                      following ? (
                        <UserCheck className="h-4 w-4" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )
                    }
                  >
                    {following ? 'Following' : 'Follow'}
                  </Button>
                )
              )}
            </div>
          </Card>
        </aside>

        {/* RIGHT COLUMN — Pinned & Uploaded Projects */}
        <main className="min-w-0 space-y-6">
          {/* Top Action & Filter Bar */}
          <div className="space-y-4 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('projects')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'projects'
                      ? 'bg-primary text-white'
                      : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Projects ({publishedProjects.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('replications')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'replications'
                      ? 'bg-primary text-white'
                      : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                  }`}
                >
                  <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replications ({replicatedProjects.length})</span>
                </button>
                {showOwnerControls && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab('drafts')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === 'drafts'
                          ? 'bg-primary text-white'
                          : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Drafts ({draftProjects.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('saved')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeTab === 'saved'
                          ? 'bg-primary text-white'
                          : 'text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Saved ({savedProjectsByList.reduce((acc, l) => acc + l.projects.length, 0)})
                      </span>
                    </button>
                  </>
                )}
              </div>

              {/* Owner Controls */}
              {isOwner && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant={isPreviewMode ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setIsPreviewMode((prev) => !prev)}
                    leftIcon={
                      isPreviewMode ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {isPreviewMode ? 'Exit Visitor Preview' : 'Preview as Visitor'}
                  </Button>
                  {!isPreviewMode && (
                    <Link to="/submit">
                      <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                        Upload Project
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Compact Search & Category Filter */}
            {activeTab === 'projects' && publishedProjects.length > 0 && (
              <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-[1fr_200px]">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label="Filter user projects"
                    placeholder="Filter builds by title or stack..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  options={[
                    { value: '', label: 'All Categories' },
                    ...userCategories.map((c) => ({ value: c.slug, label: c.name })),
                  ]}
                />
              </div>
            )}
          </div>

          {/* Pinned Projects Section (Hidden if 0 pinned) */}
          {activeTab === 'projects' && pinnedProjects.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <Pin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Pinned Builds</span>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {pinnedProjects.map((p) => (
                  <ProfileProjectCard
                    key={`pinned-${p.id}`}
                    project={p}
                    isPinned
                    isDraft={false}
                    showOwnerActions={showOwnerControls && p.author.id === profile.id}
                    onTogglePin={handleTogglePin}
                    onToggleDraft={handleToggleDraft}
                    onDelete={handleDeleteProject}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Tab Content */}
          {activeTab === 'projects' && (
            filteredPublished.length === 0 ? (
              showOwnerControls ? (
                <EmptyState
                  title="You haven't uploaded any projects yet"
                  description="Share your hardware, software, or AI builds with the NetlistLab community."
                  action={
                    <Link to="/submit">
                      <Button leftIcon={<Plus className="h-4 w-4" />}>
                        + Upload Your First Project
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <EmptyState
                  title="No published projects yet."
                  description="Check back later to see new builds from this creator."
                />
              )
            ) : (
              <section className="space-y-3">
                {pinnedProjects.length > 0 && (
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    All Projects
                  </h2>
                )}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {filteredPublished.map((p) => (
                    <ProfileProjectCard
                      key={p.id}
                      project={p}
                      isPinned={pinnedIds.includes(p.id)}
                      isDraft={false}
                      showOwnerActions={showOwnerControls && p.author.id === profile.id}
                      onTogglePin={handleTogglePin}
                      onToggleDraft={handleToggleDraft}
                      onDelete={handleDeleteProject}
                    />
                  ))}
                </div>
              </section>
            )
          )}

          {activeTab === 'replications' && (
            replicatedProjects.length === 0 ? (
              <EmptyState
                title="No replications logged yet"
                description="Builds replicated or remixed with 'I Built This' will appear here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {replicatedProjects.map((p) => (
                  <ProfileProjectCard
                    key={p.id}
                    project={p}
                    isPinned={pinnedIds.includes(p.id)}
                    isDraft={false}
                    showOwnerActions={showOwnerControls && p.author.id === profile.id}
                    onTogglePin={handleTogglePin}
                    onToggleDraft={handleToggleDraft}
                    onDelete={handleDeleteProject}
                  />
                ))}
              </div>
            )
          )}

          {activeTab === 'drafts' && showOwnerControls && (
            draftProjects.length === 0 ? (
              <EmptyState
                title="No drafts"
                description="Projects you move to drafts will appear here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {draftProjects.map((p) => (
                  <ProfileProjectCard
                    key={p.id}
                    project={p}
                    isPinned={false}
                    isDraft
                    showOwnerActions
                    onTogglePin={handleTogglePin}
                    onToggleDraft={handleToggleDraft}
                    onDelete={handleDeleteProject}
                  />
                ))}
              </div>
            )
          )}

          {activeTab === 'saved' && showOwnerControls && (
            savedProjectsByList.length === 0 ? (
              <EmptyState
                title="No saved project lists yet"
                description="Bookmark projects into Ideas to Build, Reference Circuits, or UI Inspiration to see them here."
              />
            ) : (
              <div className="space-y-6">
                {savedProjectsByList.map((group) => (
                  <div key={group.listName} className="space-y-3">
                    <h3 className="text-sm font-semibold text-foreground">{group.listName}</h3>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      {group.projects.map((p) => (
                        <ProfileProjectCard
                          key={`${group.listName}-${p.id}`}
                          project={p}
                          isPinned={false}
                          isDraft={false}
                          showOwnerActions={false}
                          onTogglePin={handleTogglePin}
                          onToggleDraft={handleToggleDraft}
                          onDelete={handleDeleteProject}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </main>
      </div>

      {showOwnerControls && (
        <ProfileEditModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          initialValues={{
            display_name: profile.display_name,
            avatar_url: profile.avatar_url ?? '',
            institute: profile.institute ?? localPortfolio?.settings.institute ?? '',
            bio: profile.bio ?? '',
            github_url: profile.github_url ?? '',
            linkedin_url: profile.linkedin_url ?? '',
            website_url: profile.website_url ?? '',
            open_to_opportunities: profile.open_to_opportunities,
          }}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
