import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Star, Trash2 } from 'lucide-react';
import { Button, Card, Textarea } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import { supabase } from '../../lib/supabase';

export interface CommentItem {
  id: string;
  author_id: string;
  author_name: string;
  author_username: string;
  body: string;
  created_at: string;
}

interface ProjectCommunitySectionProps {
  projectId: string;
  authorId: string;
  ratingAvg: number;
  ratingCount: number;
}

export function ProjectCommunitySection({
  projectId,
  authorId,
  ratingAvg,
  ratingCount,
}: ProjectCommunitySectionProps) {
  const { user, profile, isConfigured } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [userRating, setUserRating] = useState<number>(0);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwnProject = user?.id === authorId;

  useEffect(() => {
    if (!isConfigured || !supabase) return;
    let active = true;

    supabase
      .from('comments')
      .select('id, author_id, body, created_at, profiles!inner(display_name, username)')
      .eq('project_id', projectId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const mapped: CommentItem[] = data.map((row) => {
          const author = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
          return {
            id: row.id as string,
            author_id: row.author_id as string,
            author_name: (author?.display_name as string) ?? 'Builder',
            author_username: (author?.username as string) ?? 'user',
            body: row.body as string,
            created_at: row.created_at as string,
          };
        });
        setComments(mapped);
      });

    if (user) {
      supabase
        .from('ratings')
        .select('score')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (active && data?.score) {
            setUserRating(data.score as number);
          }
        });
    }

    return () => {
      active = false;
    };
  }, [projectId, isConfigured, user]);

  async function handleRate(score: number) {
    setFeedbackMsg(null);
    if (!user) {
      setFeedbackMsg('Please log in to rate projects.');
      return;
    }
    if (isOwnProject) {
      setFeedbackMsg('You cannot rate your own project.');
      return;
    }
    if (!isConfigured || !supabase) {
      setUserRating(score);
      setFeedbackMsg('Connect Supabase in .env to persist ratings.');
      return;
    }

    const { error } = await supabase
      .from('ratings')
      .upsert({ project_id: projectId, user_id: user.id, score }, { onConflict: 'project_id,user_id' });

    if (error) {
      setFeedbackMsg('Unable to submit rating right now.');
      return;
    }
    setUserRating(score);
    setFeedbackMsg('Rating saved!');
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    setFeedbackMsg(null);
    const trimmed = commentBody.trim();
    if (!trimmed || trimmed.length > 2000) {
      setFeedbackMsg('Comment must be between 1 and 2000 characters.');
      return;
    }
    if (!user) {
      setFeedbackMsg('Please log in to post a comment.');
      return;
    }
    if (!isConfigured || !supabase) {
      setFeedbackMsg('Connect Supabase in .env to persist comments.');
      return;
    }

    setIsSubmitting(true);
    const { data, error } = await supabase
      .from('comments')
      .insert({ project_id: projectId, author_id: user.id, body: trimmed })
      .select('id, author_id, body, created_at')
      .single();
    setIsSubmitting(false);

    if (error || !data) {
      setFeedbackMsg('Unable to post comment.');
      return;
    }

    setComments((prev) => [
      {
        id: data.id,
        author_id: data.author_id,
        author_name: profile?.display_name ?? 'You',
        author_username: profile?.username ?? 'user',
        body: data.body,
        created_at: data.created_at,
      },
      ...prev,
    ]);
    setCommentBody('');
  }

  async function handleDeleteComment(commentId: string) {
    if (!supabase) return;
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  }

  return (
    <Card padding="lg" className="space-y-6">
      {/* Rating Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Community Discussion & Rating</h2>
          <p className="mt-1 text-sm text-muted">
            Average rating: <span className="font-semibold text-foreground">{ratingAvg.toFixed(1)}</span> ({ratingCount}{' '}
            {ratingCount === 1 ? 'rating' : 'ratings'})
          </p>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Rate this project">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => handleRate(star)}
              aria-label={`Rate ${star} out of 5 stars`}
              className="rounded-md p-1 text-muted hover:text-[#DC2626] dark:hover:text-[#F43F5E] focus-visible:ring-2 focus-visible:ring-[#0069FD]"
            >
              <Star
                className={`h-5 w-5 ${
                  star <= userRating ? 'fill-[#DC2626] text-[#DC2626] dark:fill-[#F43F5E] dark:text-[#F43F5E]' : 'text-muted'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {feedbackMsg && (
        <p className="rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-sm text-foreground-secondary">
          {feedbackMsg}
        </p>
      )}

      {/* Comment Composer */}
      {user ? (
        <form onSubmit={handlePostComment} className="space-y-3">
          <Textarea
            label="Add a comment"
            name="commentBody"
            rows={3}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Share constructive feedback, ask about the build, or discuss implementation details..."
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              Post Comment
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle p-4 text-sm text-foreground-secondary">
          <span>Log in to rate this project or join the discussion.</span>
          <Link to="/login">
            <Button variant="outline" size="sm">
              Log in
            </Button>
          </Link>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>No comments yet. Start the conversation!</span>
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <Link
                    to={`/profile/${c.author_username}`}
                    className="font-semibold text-foreground hover:text-primary"
                  >
                    {c.author_name}
                  </Link>
                  <span className="ml-2 text-xs text-muted">
                    {new Date(c.created_at).toLocaleDateString()}
                  </span>
                </div>
                {user?.id === c.author_id && (
                  <button
                    type="button"
                    aria-label="Delete comment"
                    onClick={() => handleDeleteComment(c.id)}
                    className="rounded p-1 text-muted hover:bg-surface-subtle hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-foreground-secondary">{c.body}</p>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
