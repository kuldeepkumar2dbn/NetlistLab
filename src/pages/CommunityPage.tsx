import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowBigUp,
  CheckCircle2,
  Cpu,
  FolderGit2,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Search,
} from 'lucide-react';
import { NewDiscussionModal } from '../components/community/NewDiscussionModal';
import { Button, EmptyState, Input, Skeleton } from '../components/ui';
import {
  COMMUNITY_ECOSYSTEMS,
  type CommunityEcosystem,
  type CommunityThread,
} from '../data/community-threads';
import {
  formatRelativeTime,
  getUpvotedIds,
  listCommunityThreads,
  toggleThreadUpvote,
} from '../lib/community';

type StatusFilter = 'all' | 'solved' | 'unanswered';

export function CommunityPage() {
  const [threads, setThreads] = useState<CommunityThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [ecosystem, setEcosystem] = useState<CommunityEcosystem | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [upvotedIds, setUpvotedIds] = useState<Set<string>>(() => getUpvotedIds());
  const [composerOpen, setComposerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    listCommunityThreads()
      .then((data) => {
        if (active) setThreads(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((thread) => {
      if (ecosystem !== 'All' && thread.ecosystem !== ecosystem) return false;
      if (statusFilter === 'solved' && !thread.isSolved) return false;
      if (statusFilter === 'unanswered' && thread.replyCount > 0) return false;
      if (!q) return true;
      return (
        thread.title.toLowerCase().includes(q) ||
        thread.body.toLowerCase().includes(q) ||
        thread.tags.some((t) => t.toLowerCase().includes(q)) ||
        thread.authorUsername.toLowerCase().includes(q)
      );
    });
  }, [threads, ecosystem, statusFilter, query]);

  async function handleUpvote(threadId: string) {
    const res = await toggleThreadUpvote(threadId);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, upvotes: res.upvotes } : t)),
    );
    setUpvotedIds(getUpvotedIds());
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6 lg:px-8">
      {/* Compact Header matching /news & /explore */}
      <div className="mb-3 flex flex-col justify-between gap-2 border-b border-border pb-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground md:text-2xl">
            Engineering Community
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Ask hardware questions, share schematics, and debug firmware together.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search threads, chips, errors..."
              className="h-9 pl-8 text-xs"
            />
          </div>
          <Button
            size="sm"
            className="h-9 shrink-0 whitespace-nowrap"
            onClick={() => setComposerOpen(true)}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            New Discussion
          </Button>
        </div>
      </div>

      {/* Ecosystem Pills & Status Tabs */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...COMMUNITY_ECOSYSTEMS] as const).map((eco) => {
            const active = ecosystem === eco;
            return (
              <button
                key={eco}
                type="button"
                onClick={() => setEcosystem(eco)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground-secondary hover:bg-surface-subtle hover:text-foreground'
                }`}
              >
                {eco}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'All Threads' },
              { id: 'solved', label: 'Solved' },
              { id: 'unanswered', label: 'Unanswered' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-surface-subtle text-foreground shadow-xs'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Threads List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredThreads.length === 0 ? (
        <EmptyState
          title="No matching discussions"
          description="Try clearing your search or start a new hardware discussion."
          action={
            <Button size="sm" onClick={() => setComposerOpen(true)}>
              + New Discussion
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredThreads.map((thread) => {
            const isUpvoted = upvotedIds.has(thread.id);
            const cleanExcerpt = thread.body
              .replace(/```[\s\S]*?```/g, ' [code snippet] ')
              .replace(/[`*_#]/g, '')
              .trim();

            return (
              <article
                key={thread.id}
                className="group flex gap-3.5 rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 sm:gap-4"
              >
                {/* Left Compact Metric Column */}
                <div className="flex shrink-0 flex-col items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleUpvote(thread.id)}
                    aria-label={`Upvote ${thread.title}`}
                    className={`flex min-w-[46px] flex-col items-center justify-center rounded-lg border px-2 py-1.5 transition-colors ${
                      isUpvoted
                        ? 'border-primary/50 bg-primary/10 text-primary'
                        : 'border-border bg-surface-subtle/60 text-foreground-secondary hover:border-primary/30 hover:text-foreground'
                    }`}
                  >
                    <ArrowBigUp className={`h-4 w-4 ${isUpvoted ? 'fill-current' : ''}`} />
                    <span className="font-mono text-xs font-bold">{thread.upvotes}</span>
                  </button>

                  <Link
                    to={`/community/${thread.slug}`}
                    className="flex items-center gap-1 font-mono text-[11px] text-muted hover:text-foreground"
                    title="Replies"
                  >
                    <MessageSquare className="h-3 w-3" />
                    {thread.replyCount}
                  </Link>
                </div>

                {/* Center Content */}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground-secondary">
                      {thread.ecosystem}
                    </span>

                    {thread.isSolved && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" />
                        Solved
                      </span>
                    )}

                    {thread.simulationUrl && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary">
                        <Cpu className="h-3 w-3" />
                        Wokwi / Sim
                      </span>
                    )}

                    {thread.schematicImageUrl && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-muted">
                        <ImageIcon className="h-3 w-3" />
                        Schematic
                      </span>
                    )}

                    {thread.linkedProjectSlug && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-muted">
                        <FolderGit2 className="h-3 w-3" />
                        Linked Build
                      </span>
                    )}
                  </div>

                  <Link to={`/community/${thread.slug}`} className="block">
                    <h2 className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
                      {thread.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foreground-secondary">
                      {cleanExcerpt}
                    </p>
                  </Link>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {thread.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-muted">
                      <Link
                        to={`/profile/${thread.authorUsername}`}
                        className="font-mono font-medium text-foreground-secondary hover:text-primary"
                      >
                        @{thread.authorUsername}
                      </Link>
                      <span>•</span>
                      <span className="font-mono">{formatRelativeTime(thread.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <NewDiscussionModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onCreated={(created) => {
          setThreads((prev) => [created, ...prev]);
        }}
      />
    </div>
  );
}
