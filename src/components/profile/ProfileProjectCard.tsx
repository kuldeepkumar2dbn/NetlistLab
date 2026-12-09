import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileEdit,
  FolderArchive,
  MoreVertical,
  Pin,
  PinOff,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Modal } from '../ui';
import { PublicProject } from '../../lib/types';

interface ProfileProjectCardProps {
  project: PublicProject;
  isPinned: boolean;
  isDraft: boolean;
  showOwnerActions: boolean;
  onTogglePin: (project: PublicProject) => void;
  onToggleDraft: (project: PublicProject) => void;
  onDelete: (project: PublicProject) => Promise<void>;
}

export function ProfileProjectCard({
  project,
  isPinned,
  isDraft,
  showOwnerActions,
  onTogglePin,
  onToggleDraft,
  onDelete,
}: ProfileProjectCardProps) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const visibleTechs = project.technologies.slice(0, 3);
  const formattedDate = new Date(project.published_at).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(project);
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Card
        padding="none"
        className="group relative flex flex-col overflow-hidden transition-all hover:border-primary/40 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700"
      >
        {/* Owner-only ⋮ dropdown menu */}
        {showOwnerActions && (
          <div
            ref={menuRef}
            className="absolute right-3 top-3 z-20"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`Actions for ${project.title}`}
              aria-expanded={menuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-card/90 text-foreground-secondary shadow-sm backdrop-blur-sm transition-colors hover:bg-surface-subtle hover:text-foreground dark:border-zinc-700 dark:bg-zinc-900/90"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-lg border border-border bg-card p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onTogglePin(project);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                >
                  {isPinned ? (
                    <>
                      <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unpin</span>
                    </>
                  ) : (
                    <>
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pin to Profile</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(`/projects/${project.slug}/edit`);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                >
                  <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Project</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleDraft(project);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                >
                  {isDraft ? (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Publish</span>
                    </>
                  ) : (
                    <>
                      <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Move to Draft</span>
                    </>
                  )}
                </button>
                <div className="my-1 border-t border-border dark:border-zinc-800" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDeleteModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete Project</span>
                </button>
              </div>
            )}
          </div>
        )}

        <Link to={`/projects/${project.slug}`} className="flex flex-1 flex-col">
          {/* Cover Image */}
          <div className="aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
            {project.thumbnail_url ? (
              <img
                src={project.thumbnail_url}
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 px-4 text-center dark:from-zinc-900 dark:to-zinc-800">
                <span className="font-mono text-xs font-medium text-muted">
                  {project.category.name}
                </span>
              </div>
            )}
          </div>

          {/* Card Content */}
          <div className="flex flex-1 flex-col p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">{project.category.name}</Badge>
              {isDraft && <Badge variant="warning">Draft</Badge>}
            </div>

            <h3 className="mt-2.5 line-clamp-1 text-base font-semibold text-foreground transition-colors group-hover:text-primary">
              {project.title}
            </h3>

            <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-foreground-secondary">
              {project.summary}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {visibleTechs.map((tech) => (
                <span
                  key={tech}
                  className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-foreground-secondary dark:bg-zinc-900"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 font-mono text-[11px] text-muted dark:border-zinc-800">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                {project.rating_avg.toFixed(1)} ({project.rating_count})
              </span>
              <span>{formattedDate}</span>
            </div>
          </div>
        </Link>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Project"
      >
        <div className="space-y-4">
          <p className="text-sm text-foreground-secondary">
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold text-foreground">{project.title}</span>? This action
            cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
