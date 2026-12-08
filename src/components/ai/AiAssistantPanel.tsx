import { useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { AiResponse } from '../../features/ai/aiService';

interface AiAssistantPanelProps {
  title: string;
  description: string;
  actionLabel: string;
  onRun: () => Promise<AiResponse>;
}

export function AiAssistantPanel({
  title,
  description,
  actionLabel,
  onRun,
}: AiAssistantPanelProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResponse | null>(null);

  async function handleClick() {
    setLoading(true);
    const res = await onRun();
    setResult(res);
    setLoading(false);
  }

  return (
    <Card padding="md" className="space-y-3 border-dashed">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            <Badge variant="neutral">Optional AI</Badge>
          </div>
          <p className="text-xs text-muted">{description}</p>
        </div>
        <Button variant="outline" size="sm" isLoading={loading} onClick={handleClick}>
          {actionLabel}
        </Button>
      </div>

      {result && (
        <div className="space-y-2 border-t border-border pt-3 text-sm">
          {result.error ? (
            <div className="flex items-start gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{result.error}</span>
            </div>
          ) : (
            <>
              <p className="whitespace-pre-line text-foreground-secondary">{result.suggestion}</p>
              <p className="text-xs italic text-muted">{result.disclaimer}</p>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
