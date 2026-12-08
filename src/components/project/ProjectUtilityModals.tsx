import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button, Modal } from '../ui';
import { BOOKMARK_LISTS, getSavedBookmarkLists } from '../../features/portfolio/portfolioService';
import type { PublicProject } from '../../lib/types';

export function BookmarkListsModal({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  onChanged,
}: {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  onChanged: (lists: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>(() => getSavedBookmarkLists(projectId));

  function toggleList(listName: string) {
    const next = selected.includes(listName)
      ? selected.filter((l) => l !== listName)
      : [...selected, listName];
    setSelected(next);
    try {
      localStorage.setItem(`showcase_bookmark_lists_${projectId}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    onChanged(next);
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Save to Collection"
      description={`Organize "${projectTitle}" into your personal study or build lists.`}
      footer={
        <Button size="sm" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-2.5">
        {BOOKMARK_LISTS.map((listName) => {
          const active = selected.includes(listName);
          return (
            <label
              key={listName}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm text-foreground hover:border-primary"
            >
              <span>{listName}</span>
              <input
                type="checkbox"
                checked={active}
                onChange={() => toggleList(listName)}
                className="h-4 w-4 rounded border-border text-btn-primary"
              />
            </label>
          );
        })}
      </div>
    </Modal>
  );
}

export function ResumeBulletModal({
  isOpen,
  onClose,
  project,
}: {
  isOpen: boolean;
  onClose: () => void;
  project: PublicProject;
}) {
  const [copied, setCopied] = useState(false);

  const stack = project.technologies.slice(0, 5).join(', ');
  const bullets = [
    `• Engineered ${project.title} using ${stack || project.project_type.name}, addressing ${project.summary.charAt(0).toLowerCase() + project.summary.slice(1)}`,
    `• Documented ${project.steps.length > 0 ? `${project.steps.length}-stage implementation` : 'full technical architecture'} and reproducible specifications for ${project.category.name}.`,
    project.live_url
      ? `• Deployed live interactive build accessible at ${project.live_url}.`
      : project.repo_url
        ? `• Published open-source codebase and documentation at ${project.repo_url}.`
        : null,
  ]
    .filter(Boolean)
    .join('\n');

  function copyBullets() {
    navigator.clipboard?.writeText(bullets).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Resume Bullet Generator"
      description="Copy-ready engineering resume bullets formatted from your project documentation."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={copyBullets}
            leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          >
            {copied ? 'Copied!' : 'Copy Bullets'}
          </Button>
        </>
      }
    >
      <pre className="whitespace-pre-line rounded-lg border border-border bg-surface-subtle p-4 font-sans text-sm leading-relaxed text-foreground">
        {bullets}
      </pre>
    </Modal>
  );
}

export function EmbedBadgeModal({
  isOpen,
  onClose,
  project,
}: {
  isOpen: boolean;
  onClose: () => void;
  project: PublicProject;
}) {
  const [copiedKind, setCopiedKind] = useState<'md' | 'html' | null>(null);
  const projectUrl = `${window.location.origin}/projects/${project.slug}`;
  const markdownSnippet = `[![${project.title} on Project Showcase](https://img.shields.io/badge/Project_Showcase-${encodeURIComponent(project.title)}-2563EB?style=flat-square)](${projectUrl})`;
  const htmlSnippet = `<a href="${projectUrl}" target="_blank" rel="noopener noreferrer">View ${project.title} on Project Showcase</a>`;

  function copy(kind: 'md' | 'html', text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKind(kind);
    setTimeout(() => setCopiedKind(null), 1500);
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share & Embed Project Badge"
      description="Add this badge to your GitHub README or personal portfolio."
      footer={
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted">
            <span>Markdown (GitHub README)</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copy('md', markdownSnippet)}
              leftIcon={copiedKind === 'md' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            >
              {copiedKind === 'md' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-xs text-foreground">
            {markdownSnippet}
          </pre>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted">
            <span>HTML Link</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copy('html', htmlSnippet)}
              leftIcon={copiedKind === 'html' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            >
              {copiedKind === 'html' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-3 font-mono text-xs text-foreground">
            {htmlSnippet}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
