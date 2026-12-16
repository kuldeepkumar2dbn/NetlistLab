import {
  SEEDED_COMMUNITY_THREADS,
  type CommunityEcosystem,
  type CommunityReply,
  type CommunityThread,
} from '../data/community-threads';
import { isSupabaseConfigured, supabase } from './supabase';
import { getAuthenticatedUserId } from './auth-session';
import {
  sanitizeExternalUrl,
  sanitizeTextInput,
} from './security';

const STORAGE_KEY_THREADS = 'netlistlab_community_threads_v1';
const STORAGE_KEY_UPVOTES = 'netlistlab_community_upvotes_v1';

export interface CreateThreadInput {
  ecosystem: CommunityEcosystem;
  title: string;
  body: string;
  tags: string[];
  authorId?: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string;
  simulationUrl?: string;
  schematicImageUrl?: string;
  linkedProjectSlug?: string;
  linkedProjectTitle?: string;
}

export interface CreateReplyInput {
  threadId: string;
  body: string;
  simulationUrl?: string;
  authorId?: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string;
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 64);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'discussion'}-${suffix}`;
}

function readLocalThreads(): CommunityThread[] {
  if (typeof window === 'undefined') return [...SEEDED_COMMUNITY_THREADS];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_THREADS);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY_THREADS, JSON.stringify(SEEDED_COMMUNITY_THREADS));
      return [...SEEDED_COMMUNITY_THREADS];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CommunityThread[];
    }
  } catch {
    // Fallback to seed data
  }
  return [...SEEDED_COMMUNITY_THREADS];
}

function writeLocalThreads(threads: CommunityThread[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_THREADS, JSON.stringify(threads));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUpvotedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_UPVOTES);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveUpvotedIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_UPVOTES, JSON.stringify([...ids]));
  } catch {
    // Ignore
  }
}

function mapSupabaseRowToThread(row: Record<string, unknown>, replies: CommunityReply[] = []): CommunityThread {
  return {
    id: String(row.id),
    slug: String(row.slug),
    ecosystem: (row.ecosystem as CommunityEcosystem) || 'Arduino',
    title: String(row.title),
    body: String(row.body),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    authorName: String(row.author_name || 'Builder'),
    authorUsername: String(row.author_username || 'builder'),
    authorAvatarUrl: row.author_avatar_url ? String(row.author_avatar_url) : undefined,
    simulationUrl: row.simulation_url ? String(row.simulation_url) : undefined,
    schematicImageUrl: row.schematic_image_url ? String(row.schematic_image_url) : undefined,
    linkedProjectSlug: row.linked_project_slug ? String(row.linked_project_slug) : undefined,
    linkedProjectTitle: row.linked_project_title ? String(row.linked_project_title) : undefined,
    isSolved: Boolean(row.is_solved),
    acceptedReplyId: row.accepted_reply_id ? String(row.accepted_reply_id) : undefined,
    upvotes: Number(row.upvotes ?? 0),
    replyCount: replies.length,
    createdAt: String(row.created_at || new Date().toISOString()),
    replies,
  };
}

function mapSupabaseRowToReply(row: Record<string, unknown>): CommunityReply {
  return {
    id: String(row.id),
    threadId: String(row.thread_id),
    authorName: String(row.author_name || 'Builder'),
    authorUsername: String(row.author_username || 'builder'),
    authorAvatarUrl: row.author_avatar_url ? String(row.author_avatar_url) : undefined,
    body: String(row.body),
    simulationUrl: row.simulation_url ? String(row.simulation_url) : undefined,
    isAccepted: Boolean(row.is_accepted),
    upvotes: Number(row.upvotes ?? 0),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function listCommunityThreads(): Promise<CommunityThread[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: rows, error } = await supabase
        .from('community_threads')
        .select('id, slug, ecosystem, title, body, tags, author_name, author_username, author_avatar_url, simulation_url, schematic_image_url, linked_project_slug, linked_project_title, is_solved, upvotes, created_at')
        .order('created_at', { ascending: false });

      if (!error && rows && rows.length > 0) {
        const threadIds = rows.map((r) => r.id);
        const { data: replyRows } = await supabase
          .from('community_replies')
          .select('id, thread_id, author_name, author_username, author_avatar_url, body, simulation_url, upvotes, created_at')
          .in('thread_id', threadIds)
          .order('created_at', { ascending: true });

        const repliesByThread = new Map<string, CommunityReply[]>();
        for (const r of replyRows ?? []) {
          const mapped = mapSupabaseRowToReply(r as Record<string, unknown>);
          const list = repliesByThread.get(mapped.threadId) ?? [];
          list.push(mapped);
          repliesByThread.set(mapped.threadId, list);
        }

        return rows.map((r) =>
          mapSupabaseRowToThread(
            r as Record<string, unknown>,
            repliesByThread.get(String(r.id)) ?? [],
          ),
        );
      }
    } catch {
      // Fall back cleanly to local/seeded threads
    }
  }

  return readLocalThreads().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getCommunityThreadBySlug(slug: string): Promise<CommunityThread | null> {
  const all = await listCommunityThreads();
  return all.find((t) => t.slug === slug) ?? null;
}

export async function createCommunityThread(input: CreateThreadInput): Promise<CommunityThread> {
  const safeTitle = sanitizeTextInput(input.title, 180);
  const safeBody = sanitizeTextInput(input.body, 8000);
  const safeTags = input.tags.map((t) => sanitizeTextInput(t, 40)).filter(Boolean).slice(0, 5);
  const safeSimUrl = sanitizeExternalUrl(input.simulationUrl) ?? undefined;
  const safeSchematicUrl =
    input.schematicImageUrl?.startsWith('data:image/')
      ? input.schematicImageUrl
      : (sanitizeExternalUrl(input.schematicImageUrl) ?? undefined);

  const slug = slugifyTitle(safeTitle);
  const now = new Date().toISOString();
  const authUserId = await getAuthenticatedUserId();

  if (isSupabaseConfigured && supabase && authUserId) {
    try {
      const { data, error } = await supabase
        .from('community_threads')
        .insert({
          slug,
          ecosystem: input.ecosystem,
          title: safeTitle,
          body: safeBody,
          tags: safeTags,
          author_id: authUserId,
          author_name: sanitizeTextInput(input.authorName, 80),
          author_username: sanitizeTextInput(input.authorUsername, 50),
          author_avatar_url: sanitizeExternalUrl(input.authorAvatarUrl) ?? null,
          simulation_url: safeSimUrl ?? null,
          schematic_image_url: safeSchematicUrl ?? null,
          linked_project_slug: input.linkedProjectSlug || null,
          linked_project_title: input.linkedProjectTitle
            ? sanitizeTextInput(input.linkedProjectTitle, 180)
            : null,
        })
        .select('id, slug, ecosystem, title, body, tags, author_name, author_username, author_avatar_url, simulation_url, schematic_image_url, linked_project_slug, linked_project_title, is_solved, upvotes, created_at')
        .single();

      if (!error && data) {
        return mapSupabaseRowToThread(data as Record<string, unknown>, []);
      }
    } catch {
      // Fall through to local persistence
    }
  }

  const newThread: CommunityThread = {
    id: `comm-${Date.now()}`,
    slug,
    ecosystem: input.ecosystem,
    title: safeTitle,
    body: safeBody,
    tags: safeTags,
    authorName: sanitizeTextInput(input.authorName, 80),
    authorUsername: sanitizeTextInput(input.authorUsername, 50),
    authorAvatarUrl: sanitizeExternalUrl(input.authorAvatarUrl) ?? undefined,
    simulationUrl: safeSimUrl,
    schematicImageUrl: safeSchematicUrl,
    linkedProjectSlug: input.linkedProjectSlug || undefined,
    linkedProjectTitle: input.linkedProjectTitle
      ? sanitizeTextInput(input.linkedProjectTitle, 180)
      : undefined,
    isSolved: false,
    upvotes: 1,
    replyCount: 0,
    createdAt: now,
    replies: [],
  };

  const existing = readLocalThreads();
  writeLocalThreads([newThread, ...existing]);
  return newThread;
}

export async function createCommunityReply(input: CreateReplyInput): Promise<CommunityReply> {
  const safeBody = sanitizeTextInput(input.body, 8000);
  const safeSimUrl = sanitizeExternalUrl(input.simulationUrl) ?? undefined;
  const now = new Date().toISOString();
  const authUserId = await getAuthenticatedUserId();

  if (isSupabaseConfigured && supabase && authUserId) {
    try {
      const { data, error } = await supabase
        .from('community_replies')
        .insert({
          thread_id: input.threadId,
          author_id: authUserId,
          author_name: sanitizeTextInput(input.authorName, 80),
          author_username: sanitizeTextInput(input.authorUsername, 50),
          author_avatar_url: sanitizeExternalUrl(input.authorAvatarUrl) ?? null,
          body: safeBody,
          simulation_url: safeSimUrl ?? null,
        })
        .select('id, thread_id, author_name, author_username, author_avatar_url, body, simulation_url, upvotes, created_at')
        .single();

      if (!error && data) {
        return mapSupabaseRowToReply(data as Record<string, unknown>);
      }
    } catch {
      // Fall through to local persistence
    }
  }

  const newReply: CommunityReply = {
    id: `reply-${Date.now()}`,
    threadId: input.threadId,
    authorName: sanitizeTextInput(input.authorName, 80),
    authorUsername: sanitizeTextInput(input.authorUsername, 50),
    authorAvatarUrl: sanitizeExternalUrl(input.authorAvatarUrl) ?? undefined,
    body: safeBody,
    simulationUrl: safeSimUrl,
    isAccepted: false,
    upvotes: 1,
    createdAt: now,
  };

  const existing = readLocalThreads();
  const updated = existing.map((t) => {
    if (t.id !== input.threadId) return t;
    const nextReplies = [...t.replies, newReply];
    return { ...t, replies: nextReplies, replyCount: nextReplies.length };
  });
  writeLocalThreads(updated);
  return newReply;
}

export async function toggleThreadUpvote(threadId: string): Promise<{ upvotes: number; upvoted: boolean }> {
  const upvotedSet = getUpvotedIds();
  const already = upvotedSet.has(threadId);
  const delta = already ? -1 : 1;

  if (already) upvotedSet.delete(threadId);
  else upvotedSet.add(threadId);
  saveUpvotedIds(upvotedSet);

  const threads = readLocalThreads();
  let nextCount = 0;
  const updated = threads.map((t) => {
    if (t.id !== threadId) return t;
    nextCount = Math.max(0, t.upvotes + delta);
    return { ...t, upvotes: nextCount };
  });
  writeLocalThreads(updated);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('community_threads')
        .update({ upvotes: nextCount })
        .eq('id', threadId);
    } catch {
      // Ignore if local-only thread
    }
  }

  return { upvotes: nextCount, upvoted: !already };
}

export async function toggleAcceptedSolution(
  threadId: string,
  replyId: string,
): Promise<CommunityThread | null> {
  const threads = readLocalThreads();
  let targetThread: CommunityThread | null = null;

  const updated = threads.map((t) => {
    if (t.id !== threadId) return t;
    const isUnmarking = t.acceptedReplyId === replyId;
    const nextReplies = t.replies.map((r) => ({
      ...r,
      isAccepted: !isUnmarking && r.id === replyId,
    }));
    const nextThread: CommunityThread = {
      ...t,
      isSolved: !isUnmarking,
      acceptedReplyId: isUnmarking ? undefined : replyId,
      replies: nextReplies,
    };
    targetThread = nextThread;
    return nextThread;
  });

  writeLocalThreads(updated);

  if (isSupabaseConfigured && supabase && targetThread) {
    try {
      const solved = (targetThread as CommunityThread).isSolved;
      const acceptedId = (targetThread as CommunityThread).acceptedReplyId ?? null;
      await supabase
        .from('community_threads')
        .update({ is_solved: solved, accepted_reply_id: acceptedId })
        .eq('id', threadId);
      await supabase
        .from('community_replies')
        .update({ is_accepted: false })
        .eq('thread_id', threadId);
      if (acceptedId) {
        await supabase
          .from('community_replies')
          .update({ is_accepted: true })
          .eq('id', acceptedId);
      }
    } catch {
      // Local fallback already updated
    }
  }

  return targetThread;
}

export function getUserSolutionsCount(username?: string | null): number {
  if (!username) return 0;
  const normalized = username.toLowerCase();
  const threads = readLocalThreads();
  let count = 0;
  for (const thread of threads) {
    for (const reply of thread.replies) {
      if (reply.isAccepted && reply.authorUsername.toLowerCase() === normalized) {
        count += 1;
      }
    }
  }
  return count;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
