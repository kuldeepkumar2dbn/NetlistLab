import { isSupabaseConfigured, supabase } from '../../lib/supabase';

export type SkillCategory = 'technical' | 'soft' | 'tool';
export type SkillProficiency = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type SkillVerification = 'self_reported' | 'evidence_linked' | 'admin_reviewed';
export type CollaborationStatus = 'open' | 'busy' | 'not_looking';

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string;
  start_year: number;
  end_year: number | null;
  is_current: boolean;
}

export interface ExperienceItem {
  id: string;
  organization: string;
  role_title: string;
  description: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
}

export interface UserSkillItem {
  id: string;
  skill_name: string;
  category: SkillCategory;
  proficiency: SkillProficiency;
  verification_status: SkillVerification;
  linked_project_slug?: string | null;
}

export interface PortfolioSettings {
  display_name?: string;
  avatar_url?: string;
  institute?: string;
  headline: string;
  bio: string;
  website_url: string;
  github_url: string;
  linkedin_url: string;
  collaboration_status: CollaborationStatus;
  open_to_opportunities: boolean;
  show_education: boolean;
  show_experience: boolean;
  show_skills: boolean;
}

const BOOKMARKS_KEY = 'showcase_bookmarks';
const FOLLOWS_KEY = 'showcase_follows';
const PORTFOLIO_PREFIX = 'showcase_portfolio_';

function readJsonArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export const BOOKMARK_LISTS = ['Ideas to Build', 'Reference Circuits', 'UI Inspiration'] as const;

export function getSavedBookmarkLists(projectId: string): string[] {
  try {
    const raw = localStorage.getItem(`showcase_bookmark_lists_${projectId}`);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function getBookmarkedIds(userId?: string): Promise<string[]> {
  if (isSupabaseConfigured && supabase && userId) {
    const { data } = await supabase
      .from('project_bookmarks')
      .select('project_id')
      .eq('user_id', userId);
    return (data ?? []).map((r) => r.project_id as string);
  }
  return readJsonArray(BOOKMARKS_KEY);
}

export async function toggleProjectBookmark(
  projectId: string,
  currentlyBookmarked: boolean,
  userId?: string,
): Promise<boolean> {
  if (isSupabaseConfigured && supabase && userId) {
    if (currentlyBookmarked) {
      await supabase
        .from('project_bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('project_id', projectId);
      return false;
    }
    await supabase
      .from('project_bookmarks')
      .insert({ user_id: userId, project_id: projectId });
    return true;
  }

  const current = readJsonArray(BOOKMARKS_KEY);
  const next = currentlyBookmarked
    ? current.filter((id) => id !== projectId)
    : Array.from(new Set([...current, projectId]));
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  return !currentlyBookmarked;
}

export async function getFollowingIds(userId?: string): Promise<string[]> {
  if (isSupabaseConfigured && supabase && userId) {
    const { data } = await supabase
      .from('user_follows')
      .select('following_id')
      .eq('follower_id', userId);
    return (data ?? []).map((r) => r.following_id as string);
  }
  return readJsonArray(FOLLOWS_KEY);
}

export async function toggleFollowCreator(
  targetUserId: string,
  currentlyFollowing: boolean,
  userId?: string,
): Promise<boolean> {
  if (isSupabaseConfigured && supabase && userId) {
    if (currentlyFollowing) {
      await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', userId)
        .eq('following_id', targetUserId);
      return false;
    }
    await supabase
      .from('user_follows')
      .insert({ follower_id: userId, following_id: targetUserId });
    return true;
  }

  const current = readJsonArray(FOLLOWS_KEY);
  const next = currentlyFollowing
    ? current.filter((id) => id !== targetUserId)
    : Array.from(new Set([...current, targetUserId]));
  localStorage.setItem(FOLLOWS_KEY, JSON.stringify(next));
  return !currentlyFollowing;
}

export interface LocalPortfolioBundle {
  settings: PortfolioSettings;
  education: EducationItem[];
  experience: ExperienceItem[];
  skills: UserSkillItem[];
}

export const DEFAULT_PORTFOLIO_BUNDLE: LocalPortfolioBundle = {
  settings: {
    display_name: '',
    avatar_url: '',
    institute: '',
    headline: '',
    bio: '',
    website_url: '',
    github_url: '',
    linkedin_url: '',
    collaboration_status: 'open',
    open_to_opportunities: false,
    show_education: true,
    show_experience: true,
    show_skills: true,
  },
  education: [],
  experience: [],
  skills: [],
};

export function loadLocalPortfolio(keySuffix: string): LocalPortfolioBundle {
  try {
    const raw = localStorage.getItem(`${PORTFOLIO_PREFIX}${keySuffix}`);
    if (!raw) return DEFAULT_PORTFOLIO_BUNDLE;
    return { ...DEFAULT_PORTFOLIO_BUNDLE, ...(JSON.parse(raw) as Partial<LocalPortfolioBundle>) };
  } catch {
    return DEFAULT_PORTFOLIO_BUNDLE;
  }
}

export function saveLocalPortfolio(keySuffix: string, bundle: LocalPortfolioBundle) {
  try {
    localStorage.setItem(`${PORTFOLIO_PREFIX}${keySuffix}`, JSON.stringify(bundle));
  } catch {
    // Ignore storage errors
  }
}

export function computeProfileCompletion(bundle: LocalPortfolioBundle): number {
  let score = 20; // Base account
  if (bundle.settings.headline.trim()) score += 15;
  if (bundle.settings.bio.trim()) score += 15;
  if (bundle.settings.github_url.trim() || bundle.settings.linkedin_url.trim()) score += 15;
  if (bundle.education.length > 0) score += 15;
  if (bundle.skills.length > 0) score += 20;
  return Math.min(100, score);
}

const PINNED_PREFIX = 'netlistlab_pinned_';
const STATUS_OVERRIDE_PREFIX = 'netlistlab_status_';
const DELETED_PREFIX = 'netlistlab_deleted_';
export const MAX_PINNED_PROJECTS = 3;

function assertOwnerAuthorization(ownerId: string, actorUserId?: string | null) {
  if (!actorUserId || actorUserId !== ownerId) {
    throw new Error('Unauthorized: only the profile owner can perform this action.');
  }
}

export function getPinnedProjectIds(username: string): string[] {
  return readJsonArray(`${PINNED_PREFIX}${username.toLowerCase()}`);
}

export async function togglePinProject(
  projectId: string,
  ownerId: string,
  actorUserId: string | undefined,
  username: string,
): Promise<{ pinnedIds: string[]; error?: string }> {
  assertOwnerAuthorization(ownerId, actorUserId);
  const key = `${PINNED_PREFIX}${username.toLowerCase()}`;
  const current = readJsonArray(key);
  const isPinned = current.includes(projectId);

  if (!isPinned && current.length >= MAX_PINNED_PROJECTS) {
    return {
      pinnedIds: current,
      error: `You can pin up to ${MAX_PINNED_PROJECTS} projects. Unpin one first.`,
    };
  }

  const next = isPinned ? current.filter((id) => id !== projectId) : [...current, projectId];
  localStorage.setItem(key, JSON.stringify(next));
  return { pinnedIds: next };
}

export function getProjectStatusOverrides(username: string): Record<string, 'published' | 'draft'> {
  try {
    const raw = localStorage.getItem(`${STATUS_OVERRIDE_PREFIX}${username.toLowerCase()}`);
    return raw ? (JSON.parse(raw) as Record<string, 'published' | 'draft'>) : {};
  } catch {
    return {};
  }
}

export async function setProjectStatusOverride(
  projectId: string,
  nextStatus: 'published' | 'draft',
  ownerId: string,
  actorUserId: string | undefined,
  username: string,
): Promise<Record<string, 'published' | 'draft'>> {
  assertOwnerAuthorization(ownerId, actorUserId);
  if (isSupabaseConfigured && supabase && actorUserId) {
    const { error } = await supabase
      .from('projects')
      .update({ status: nextStatus })
      .eq('id', projectId)
      .eq('author_id', actorUserId);
    if (error) {
      throw new Error(error.message);
    }
  }
  const key = `${STATUS_OVERRIDE_PREFIX}${username.toLowerCase()}`;
  const current = getProjectStatusOverrides(username);
  const next = { ...current, [projectId]: nextStatus };
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}

export function getDeletedProjectIds(username: string): string[] {
  return readJsonArray(`${DELETED_PREFIX}${username.toLowerCase()}`);
}

export async function deleteOwnerProject(
  projectId: string,
  ownerId: string,
  actorUserId: string | undefined,
  username: string,
): Promise<string[]> {
  assertOwnerAuthorization(ownerId, actorUserId);
  if (isSupabaseConfigured && supabase && actorUserId) {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId)
      .eq('author_id', actorUserId);
    if (error) {
      throw new Error(error.message);
    }
  }
  const key = `${DELETED_PREFIX}${username.toLowerCase()}`;
  const current = readJsonArray(key);
  const next = Array.from(new Set([...current, projectId]));
  localStorage.setItem(key, JSON.stringify(next));

  // Also unpin if pinned
  const pinKey = `${PINNED_PREFIX}${username.toLowerCase()}`;
  const pinned = readJsonArray(pinKey).filter((id) => id !== projectId);
  localStorage.setItem(pinKey, JSON.stringify(pinned));
  return next;
}

export async function updateOwnerProfileSettings(
  ownerId: string,
  actorUserId: string | undefined,
  username: string,
  patch: Partial<PortfolioSettings>,
): Promise<LocalPortfolioBundle> {
  assertOwnerAuthorization(ownerId, actorUserId);
  if (isSupabaseConfigured && supabase && actorUserId) {
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: patch.display_name,
        avatar_url: patch.avatar_url || null,
        bio: patch.bio || null,
        website_url: patch.website_url || null,
        github_url: patch.github_url || null,
        linkedin_url: patch.linkedin_url || null,
        collaboration_status: patch.collaboration_status,
      })
      .eq('id', actorUserId);
    if (error) {
      throw new Error(error.message);
    }
  }
  const cleanUser = username.toLowerCase();
  const current = loadLocalPortfolio(cleanUser);
  const updated: LocalPortfolioBundle = {
    ...current,
    settings: {
      ...current.settings,
      ...patch,
    },
  };
  saveLocalPortfolio(cleanUser, updated);
  return updated;
}
