import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowBigUp,
  ArrowLeft,
  Award,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Image as ImageIcon,
  MessageSquare,
  Send,
  X,
  ZoomIn,
} from 'lucide-react';
import { InteractiveEmbedViewer } from '../components/engine/InteractiveEmbedViewer';
import { Button, EmptyState, Input, Skeleton } from '../components/ui';
import type { CommunityReply, CommunityThread } from '../data/community-threads';
import { useAuth } from '../features/auth/useAuth';
import {
  createCommunityReply,
  formatRelativeTime,
  getCommunityThreadBySlug,
  getUpvotedIds,
  toggleAcceptedSolution,
  toggleThreadUpvote,
} from '../lib/community';
import { parseEmbedUrl } from '../lib/embed-parser';

function FormattedPostBody({ content }: { content: string }) {
  const segments = useMemo(() => {
    const parts: Array<{ type: 'text' | 'code'; lang?: string; value: string }> = [];
    const codeRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', value: content.slice(lastIndex, match.index) });
      }
      parts.push({
        type: 'code',
        lang: match[1] || 'code',
        value: (match[2] ?? '').replace(/\n$/, ''),
      });
      lastIndex = codeRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push({ type: 'text', value: content.slice(lastIndex) });
    }
    return parts;
  }, [content]);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground-secondary">
      {segments.map((seg, idx) => {
        if (seg.type === 'code') {
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-border bg-surface-subtle"
            >
              <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {seg.lang}
                </span>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
                <code>{seg.value}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={idx} className="whitespace-pre-line">
            {seg.value.split(/(`[^`]+`)/g).map((chunk, cIdx) => {
              if (chunk.startsWith('`') && chunk.endsWith('`') && chunk.length > 2) {
                return (
                  <code
                    key={cIdx}
                    className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[12px] text-foreground"
                  >
                    {chunk.slice(1, -1)}
                  </code>
                );
              }
              return <span key={cIdx}>{chunk}</span>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function CommunityThreadPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, profile } = useAuth();

  const [thread, setThread] = useState<CommunityThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [upvotedIds, setUpvotedIds] = useState<Set<string>>(() => getUpvotedIds());
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [replyBody, setReplyBody] = useState('');
  const [replySimUrl, setReplySimUrl] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    getCommunityThreadBySlug(slug)
      .then((data) => {
        if (active) setThread(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxOpen(false);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen]);

  const orderedReplies = useMemo(() => {
    if (!thread) return [];
    const copy = [...thread.replies];
    copy.sort((a, b) => {
      if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    return copy;
  }, [thread]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Discussion not found"
          description="This community thread may have been removed or the URL is incorrect."
          action={
            <Link to="/community">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Community
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isUpvoted = upvotedIds.has(thread.id);
  const currentUsername = profile?.username || 'guest_builder';
  const isThreadAuthor =
    (profile?.username &&
      profile.username.toLowerCase() === thread.authorUsername.toLowerCase()) ||
    thread.authorUsername === 'guest_builder';

  async function handleUpvote() {
    if (!thread) return;
    const res = await toggleThreadUpvote(thread.id);
    setThread((prev) => (prev ? { ...prev, upvotes: res.upvotes } : prev));
    setUpvotedIds(getUpvotedIds());
  }

  async function handleMarkSolution(reply: CommunityReply) {
    if (!thread) return;
    const updated = await toggleAcceptedSolution(thread.id, reply.id);
    if (updated) {
      setThread(updated);
    }
  }

  async function handlePostReply(e: FormEvent) {
    e.preventDefault();
    if (!thread) return;
    setReplyError(null);

    if (replyBody.trim().length < 5) {
      setReplyError('Please enter a helpful reply (at least 5 characters).');
      return;
    }

    const parsedSim = replySimUrl.trim() ? parseEmbedUrl(replySimUrl.trim()) : null;
    if (replySimUrl.trim() && !parsedSim) {
      setReplyError('Optional simulation URL must be a valid https:// link.');
      return;
    }

    setSubmittingReply(true);
    try {
      const created = await createCommunityReply({
        threadId: thread.id,
        body: replyBody.trim(),
        simulationUrl: parsedSim ? parsedSim.originalUrl : undefined,
        authorId: user?.id,
        authorName: profile?.display_name || user?.email?.split('@')[0] || 'Guest Builder',
        authorUsername: currentUsername,
        authorAvatarUrl: profile?.avatar_url ?? undefined,
      });
      setThread((prev) =>
        prev
          ? {
              ...prev,
              replies: [...prev.replies, created],
              replyCount: prev.replies.length + 1,
            }
          : prev,
      );
      setReplyBody('');
      setReplySimUrl('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Unable to post reply.');
    } finally {
      setSubmittingReply(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-14 pt-4 sm:px-6 lg:px-8">
      {/* Back breadcrumb */}
      <div className="mb-3 flex items-center justify-between">
        <Link
          to="/community"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Community
        </Link>
      </div>

      {/* Main Thread Card */}
      <article className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground-secondary">
                {thread.ecosystem}
              </span>
              {thread.isSolved && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Solved
                </span>
              )}
              <span className="font-mono text-[11px] text-muted">
                Posted {formatRelativeTime(thread.createdAt)} by{' '}
                <Link
                  to={`/profile/${thread.authorUsername}`}
                  className="font-semibold text-foreground-secondary hover:text-primary"
                >
                  @{thread.authorUsername}
                </Link>
              </span>
            </div>

            <h1 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">
              {thread.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleUpvote}
            className={`flex shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors ${
              isUpvoted
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-surface-subtle text-foreground-secondary hover:border-primary/30 hover:text-foreground'
            }`}
          >
            <ArrowBigUp className={`h-5 w-5 ${isUpvoted ? 'fill-current' : ''}`} />
            <span className="font-mono text-xs font-bold">{thread.upvotes}</span>
          </button>
        </div>

        <div className="mt-4">
          <FormattedPostBody content={thread.body} />
        </div>

        {/* Tags */}
        {thread.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {thread.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-muted"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Attached Schematic Photo */}
        {thread.schematicImageUrl && (
          <div className="mt-5 space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ImageIcon className="h-3.5 w-3.5 text-primary" />
              Attached Schematic / Scope Capture
            </p>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full overflow-hidden rounded-xl border border-border bg-surface text-left"
            >
              <img
                src={thread.schematicImageUrl}
                alt="Thread schematic attachment"
                className="max-h-80 w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg border border-border bg-card/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-xs">
                <ZoomIn className="h-3.5 w-3.5" />
                Inspect Full Size
              </span>
            </button>
          </div>
        )}

        {/* Attached Live Simulation */}
        {thread.simulationUrl && (
          <div className="mt-5">
            <InteractiveEmbedViewer
              url={thread.simulationUrl}
              title="Attached Circuit Simulation"
            />
          </div>
        )}

        {/* Linked NetlistLab Project */}
        {thread.linkedProjectSlug && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FolderGit2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Linked NetlistLab Build
                </p>
                <p className="truncate text-xs font-bold text-foreground">
                  {thread.linkedProjectTitle || thread.linkedProjectSlug}
                </p>
              </div>
            </div>
            <Link to={`/projects/${thread.linkedProjectSlug}`}>
              <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                View Build
              </Button>
            </Link>
          </div>
        )}
      </article>

      {/* Replies Section */}
      <section className="mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <MessageSquare className="h-4 w-4 text-primary" />
            {orderedReplies.length} {orderedReplies.length === 1 ? 'Reply' : 'Replies'}
          </h2>
        </div>

        <div className="space-y-3">
          {orderedReplies.map((reply) => (
            <div
              key={reply.id}
              className={`rounded-xl border p-4 shadow-xs sm:p-5 ${
                reply.isAccepted
                  ? 'border-emerald-500/40 bg-emerald-500/[0.04]'
                  : 'border-border bg-card'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/profile/${reply.authorUsername}`}
                    className="font-mono text-xs font-semibold text-foreground hover:text-primary"
                  >
                    @{reply.authorUsername}
                  </Link>
                  <span className="font-mono text-[11px] text-muted">
                    {formatRelativeTime(reply.createdAt)}
                  </span>
                  {reply.isAccepted && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-500">
                      <Award className="h-3 w-3" />
                      Accepted Solution
                    </span>
                  )}
                </div>

                {isThreadAuthor && (
                  <Button
                    type="button"
                    size="sm"
                    variant={reply.isAccepted ? 'outline' : 'secondary'}
                    onClick={() => handleMarkSolution(reply)}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    {reply.isAccepted ? 'Unmark Solution' : 'Mark as Solution'}
                  </Button>
                )}
              </div>

              <FormattedPostBody content={reply.body} />

              {reply.simulationUrl && (
                <div className="mt-4">
                  <InteractiveEmbedViewer
                    url={reply.simulationUrl}
                    title="Proposed Simulation Fix"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Reply Composer */}
        <form
          onSubmit={handlePostReply}
          className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
        >
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
            Post a Solution or Reply
          </h3>
          {replyError && (
            <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {replyError}
            </div>
          )}
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            rows={4}
            placeholder="Share wiring fixes, register settings, or paste code wrapped in ```c ... ```"
            className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            required
          />
          <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <Input
              value={replySimUrl}
              onChange={(e) => setReplySimUrl(e.target.value)}
              placeholder="Optional: Wokwi / Tinkercad fix URL (https://...)"
              className="h-9 font-mono text-xs sm:max-w-sm"
            />
            <Button
              type="submit"
              size="sm"
              disabled={submittingReply}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              {submittingReply ? 'Posting...' : 'Post Reply'}
            </Button>
          </div>
        </form>
      </section>

      {/* Lightbox Modal for Schematic */}
      {lightboxOpen && thread.schematicImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close schematic lightbox"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={thread.schematicImageUrl}
            alt="Full resolution schematic"
            className="max-h-[90vh] max-w-[95vw] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
