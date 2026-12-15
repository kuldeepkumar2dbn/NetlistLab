import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Hammer, HelpCircle, History, Layers, Plus } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Textarea } from '../ui';
import { useAuth } from '../../features/auth/useAuth';
import { isValidHttpUrl } from '../../lib/validation';

interface QaItem {
  id: string;
  authorName: string;
  authorUsername?: string;
  question: string;
  answer: string;
  solved: boolean;
  createdAt: string;
}

interface ReplicationItem {
  id: string;
  builderName: string;
  builderUsername?: string;
  photoUrl: string;
  note: string;
  createdAt: string;
}

interface BuildLogEntry {
  version: string;
  date: string;
  notes: string;
}

interface ProjectDetailTabsProps {
  projectId: string;
  authorId: string;
  overviewContent?: React.ReactNode;
  buildLogs: BuildLogEntry[];
  contributionsOnly?: boolean;
}

type TabKey = 'overview' | 'qa' | 'build_log' | 'replications';

export function ProjectDetailTabs({
  projectId,
  authorId,
  overviewContent,
  buildLogs,
  contributionsOnly = false,
}: ProjectDetailTabsProps) {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>(contributionsOnly ? 'qa' : 'overview');

  // Technical Q&A state
  const [qaList, setQaList] = useState<QaItem[]>(() => {
    try {
      const raw = localStorage.getItem(`showcase_qa_${projectId}`);
      return raw ? (JSON.parse(raw) as QaItem[]) : [];
    } catch {
      return [];
    }
  });
  const [questionText, setQuestionText] = useState('');

  // Replications ("I Built This") state
  const [replications, setReplications] = useState<ReplicationItem[]>(() => {
    try {
      const raw = localStorage.getItem(`showcase_replications_${projectId}`);
      return raw ? (JSON.parse(raw) as ReplicationItem[]) : [];
    } catch {
      return [];
    }
  });
  const [repPhotoUrl, setRepPhotoUrl] = useState('');
  const [repNote, setRepNote] = useState('');
  const [repError, setRepError] = useState<string | null>(null);

  const isAuthor = user?.id === authorId;

  function saveQa(next: QaItem[]) {
    setQaList(next);
    try {
      localStorage.setItem(`showcase_qa_${projectId}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function handleAskQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!questionText.trim()) return;
    const item: QaItem = {
      id: crypto.randomUUID(),
      authorName: profile?.display_name ?? 'Community Member',
      authorUsername: profile?.username,
      question: questionText.trim(),
      answer: '',
      solved: false,
      createdAt: new Date().toISOString(),
    };
    saveQa([item, ...qaList]);
    setQuestionText('');
  }

  function toggleSolved(id: string) {
    saveQa(qaList.map((q) => (q.id === id ? { ...q, solved: !q.solved } : q)));
  }

  function handleAddReplication(e: React.FormEvent) {
    e.preventDefault();
    setRepError(null);
    if (!repNote.trim()) {
      setRepError('Please add a short build note.');
      return;
    }
    if (repPhotoUrl.trim() && !isValidHttpUrl(repPhotoUrl)) {
      setRepError('Photo URL must start with http:// or https://.');
      return;
    }
    const next: ReplicationItem[] = [
      {
        id: crypto.randomUUID(),
        builderName: profile?.display_name ?? 'Builder',
        builderUsername: profile?.username,
        photoUrl: repPhotoUrl.trim(),
        note: repNote.trim(),
        createdAt: new Date().toISOString(),
      },
      ...replications,
    ];
    setReplications(next);
    try {
      localStorage.setItem(`showcase_replications_${projectId}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setRepPhotoUrl('');
    setRepNote('');
  }

  const allTabs: Array<{ key: TabKey; label: string; icon: React.ReactNode; count?: number }> = [
    { key: 'overview', label: 'Overview & Docs', icon: <Layers className="h-4 w-4" /> },
    { key: 'qa', label: 'Technical Q&A', icon: <HelpCircle className="h-4 w-4" />, count: qaList.length },
    { key: 'build_log', label: 'Build Log', icon: <History className="h-4 w-4" />, count: buildLogs.length },
    { key: 'replications', label: 'I Built This', icon: <Hammer className="h-4 w-4" />, count: replications.length },
  ];

  const tabs = contributionsOnly
    ? allTabs.filter((t) => t.key === 'qa' || t.key === 'replications')
    : allTabs;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-btn-primary text-white'
                  : 'bg-surface-subtle text-foreground-secondary hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-xs">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && <div className="space-y-6">{overviewContent}</div>}

      {activeTab === 'qa' && (
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Ask a Technical Question</h2>
            <form onSubmit={handleAskQuestion} className="space-y-3">
              <Textarea
                rows={2}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Ask about circuit values, code architecture, or build tolerances..."
              />
              <Button type="submit" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                Post Question
              </Button>
            </form>
          </Card>

          {qaList.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-6 w-6" />}
              title="No technical questions yet"
              description="Be the first to ask a technical question about this build."
            />
          ) : (
            <div className="space-y-3">
              {qaList.map((q) => (
                <Card key={q.id} padding="md" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {q.authorUsername ? (
                        <Link
                          to={`/profile/${q.authorUsername}`}
                          className="text-sm font-semibold text-foreground hover:text-primary"
                        >
                          {q.authorName}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-foreground">{q.authorName}</span>
                      )}
                      {q.solved && (
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 h-3 w-3" /> Solved
                        </Badge>
                      )}
                    </div>
                    {isAuthor && (
                      <Button variant="outline" size="sm" onClick={() => toggleSolved(q.id)}>
                        {q.solved ? 'Unmark Solved' : 'Mark Solved'}
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-foreground-secondary">{q.question}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'build_log' && (
        <Card padding="lg">
          {buildLogs.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="No build milestones logged yet"
              description="Versioned updates (v0.1 → v1.0) added by the creator will appear here."
            />
          ) : (
            <div className="space-y-4 border-l-2 border-border pl-4">
              {buildLogs.map((log, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{log.version || `v0.${i + 1}`}</Badge>
                    {log.date && <span className="text-xs text-muted">{log.date}</span>}
                  </div>
                  <p className="text-sm text-foreground-secondary">{log.notes}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'replications' && (
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Submit Your Replication</h2>
            <p className="text-xs text-muted">
              Did you build or remix this project? Share a photo link and a short build note!
            </p>
            {repError && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
                {repError}
              </p>
            )}
            <form onSubmit={handleAddReplication} className="space-y-3">
              <Input
                type="url"
                placeholder="Photo URL (optional, https://...)"
                value={repPhotoUrl}
                onChange={(e) => setRepPhotoUrl(e.target.value)}
              />
              <Textarea
                rows={2}
                placeholder="Share what you built, any substitutions you made, or test results..."
                value={repNote}
                onChange={(e) => setRepNote(e.target.value)}
              />
              <Button type="submit" size="sm" leftIcon={<Hammer className="h-3.5 w-3.5" />}>
                Share &quot;I Built This&quot;
              </Button>
            </form>
          </Card>

          {replications.length === 0 ? (
            <EmptyState
              icon={<Hammer className="h-6 w-6" />}
              title="No replications shared yet"
              description="Be the first maker to replicate this project and share your results."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {replications.map((rep) => (
                <Card key={rep.id} padding="md" className="space-y-3">
                  {rep.photoUrl && isValidHttpUrl(rep.photoUrl) && (
                    <img
                      src={rep.photoUrl}
                      alt={`Replication by ${rep.builderName}`}
                      className="h-44 w-full rounded-lg border border-border object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="flex items-center justify-between text-xs text-muted">
                    {rep.builderUsername ? (
                      <Link
                        to={`/profile/${rep.builderUsername}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        {rep.builderName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-foreground">{rep.builderName}</span>
                    )}
                    <span>{new Date(rep.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-foreground-secondary">{rep.note}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
