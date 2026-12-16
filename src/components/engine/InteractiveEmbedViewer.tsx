import { useState } from 'react';
import {
  Cpu,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Smartphone,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import { SafeThumbnail } from '../ui/SafeThumbnail';
import { trackEvent } from '../../lib/analytics';
import { parseEmbedUrl, type ParsedEmbedInfo } from '../../lib/embed-parser';

interface InteractiveEmbedViewerProps {
  url: string;
  title?: string;
  modeHint?: string;
  defaultRunning?: boolean;
}

export function InteractiveEmbedViewer({
  url,
  title = 'Interactive Simulation / Live Preview',
  modeHint,
  defaultRunning = false,
}: InteractiveEmbedViewerProps) {
  const [isRunning, setIsRunning] = useState(defaultRunning);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  const parsed: ParsedEmbedInfo | null = parseEmbedUrl(url);
  if (!parsed) return null;

  const isWebViewportCapable =
    parsed.provider === 'web_demo' ||
    parsed.provider === 'stackblitz' ||
    parsed.provider === 'codesandbox' ||
    parsed.provider === 'figma' ||
    modeHint === 'desktop' ||
    modeHint === 'mobile';

  const isHardwareSim =
    parsed.provider === 'wokwi' ||
    parsed.provider === 'tinkercad' ||
    parsed.provider === 'circuitverse' ||
    modeHint === 'simulator';

  const containerClasses = isFullscreen
    ? 'fixed inset-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl'
    : 'space-y-4';

  const content = (
    <Card
      padding="lg"
      className={containerClasses}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-base font-semibold text-foreground sm:text-lg">{title}</h3>
          <Badge variant="primary" className="font-mono text-[11px]">
            {parsed.label}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {parsed.isEmbeddable && isRunning && isWebViewportCapable && (
            <>
              <Button
                type="button"
                size="sm"
                variant={viewport === 'desktop' ? 'primary' : 'outline'}
                leftIcon={<Monitor className="h-3.5 w-3.5" />}
                onClick={() => setViewport('desktop')}
              >
                Desktop
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewport === 'mobile' ? 'primary' : 'outline'}
                leftIcon={<Smartphone className="h-3.5 w-3.5" />}
                onClick={() => setViewport('mobile')}
              >
                Mobile
              </Button>
            </>
          )}

          {parsed.isEmbeddable && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setIsFullscreen((prev) => !prev)}
              leftIcon={
                isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )
              }
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </Button>
          )}

          <a href={parsed.originalUrl} target="_blank" rel="noopener noreferrer">
            <Button
              type="button"
              size="sm"
              variant="outline"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
            >
              Open Original
            </Button>
          </a>
        </div>
      </div>

      {/* Body: External Link Fallback OR Click-to-Run Facade OR Sandboxed Iframe */}
      {!parsed.isEmbeddable || !parsed.embedUrl ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-surface-subtle p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">External Demo Link</p>
            <p className="break-all font-mono text-xs text-muted">{parsed.originalUrl}</p>
          </div>
          <a
            href={parsed.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Button size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
              Visit Live Project
            </Button>
          </a>
        </div>
      ) : !isRunning ? (
        <div className="relative flex aspect-video min-h-[320px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#0069FD]/35 bg-zinc-950 text-center">
          {parsed.thumbnailUrl && (
            <SafeThumbnail
              src={parsed.thumbnailUrl}
              alt={`${parsed.label} preview`}
              categoryHint={parsed.provider}
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div className="relative z-10 flex max-w-md flex-col items-center gap-3 px-6">
            <span className="rounded-full border border-zinc-700 bg-zinc-900/90 px-3 py-1 font-mono text-xs text-zinc-300">
              {parsed.label} Ready
            </span>
            <p className="text-xs text-zinc-300">
              {isHardwareSim
                ? 'Click below to load the interactive hardware circuit simulator.'
                : 'Click below to launch the live interactive web preview.'}
            </p>
            <Button
              type="button"
              size="md"
              onClick={() => {
                setIsRunning(true);
                trackEvent('project_action', 'wokwi_sim_view');
              }}
              leftIcon={<Play className="h-4 w-4" />}
            >
              {isHardwareSim ? 'Run Interactive Simulation' : 'Launch Live Preview'}
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={`flex justify-center overflow-hidden rounded-xl border border-[#0069FD]/35 bg-surface-subtle p-2 ${
            isFullscreen ? 'flex-1' : ''
          }`}
        >
          <iframe
            src={parsed.embedUrl}
            title={title}
            sandbox={
              isHardwareSim
                ? 'allow-scripts allow-same-origin'
                : 'allow-scripts allow-same-origin allow-popups'
            }
            loading="lazy"
            allow="fullscreen"
            className={`rounded-lg border border-border bg-white transition-all ${
              isFullscreen
                ? 'h-full w-full'
                : isWebViewportCapable && viewport === 'mobile'
                  ? 'h-[600px] w-[390px] max-w-full'
                  : 'aspect-video min-h-[420px] w-full'
            }`}
          />
        </div>
      )}
    </Card>
  );

  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {content}
      </div>
    );
  }

  return content;
}
