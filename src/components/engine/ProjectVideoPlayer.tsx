import { useState } from 'react';
import { Film, Play } from 'lucide-react';
import { Card } from '../ui';
import { trackEvent } from '../../lib/analytics';
import { parseVideoEmbedUrl, sanitizeExternalUrl } from '../../lib/security';

interface ProjectVideoPlayerProps {
  videoType?: 'embed' | 'upload' | null;
  videoUrl?: string | null;
  videoCaption?: string | null;
  title?: string;
}

export function ProjectVideoPlayer({
  videoType,
  videoUrl,
  videoCaption,
  title = 'Project Demo Video',
}: ProjectVideoPlayerProps) {
  const [playingEmbed, setPlayingEmbed] = useState(false);

  if (!videoUrl) return null;

  const isEmbed = videoType === 'embed' || (!videoType && Boolean(parseVideoEmbedUrl(videoUrl)));
  const parsedEmbed = isEmbed ? parseVideoEmbedUrl(videoUrl) : null;
  const safeUploadUrl = !isEmbed
    ? videoUrl.startsWith('blob:')
      ? videoUrl
      : sanitizeExternalUrl(videoUrl)
    : null;

  if (isEmbed && !parsedEmbed) return null;
  if (!isEmbed && !safeUploadUrl) return null;

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Film className="h-4 w-4 text-primary" />
          Demo Video
        </h2>
        {parsedEmbed && (
          <span className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-muted">
            {parsedEmbed.label}
          </span>
        )}
      </div>

      {parsedEmbed ? (
        !playingEmbed ? (
          <button
            type="button"
            onClick={() => {
              setPlayingEmbed(true);
              trackEvent('project_action', 'video_demo_play');
            }}
            aria-label={`Play ${title}`}
            className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-zinc-950 text-white"
          >
            {parsedEmbed.thumbnailUrl && (
              <img
                src={parsedEmbed.thumbnailUrl}
                alt={title}
                className="absolute inset-0 h-full w-full object-cover opacity-65 transition-transform duration-300 group-hover:scale-[1.02]"
                loading="lazy"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-2.5">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 group-hover:scale-110">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </span>
              <span className="rounded-full border border-white/20 bg-black/70 px-3 py-1 font-mono text-xs text-white backdrop-blur-xs">
                Play {parsedEmbed.label} Demo
              </span>
            </div>
          </button>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-black">
            <iframe
              src={`${parsedEmbed.embedUrl}?autoplay=1`}
              title={title}
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="aspect-video w-full"
            />
          </div>
        )
      ) : (
        <video
          src={safeUploadUrl!}
          controls
          preload="metadata"
          playsInline
          onPlay={() => trackEvent('project_action', 'video_demo_play')}
          className="aspect-video w-full rounded-xl border border-border bg-black"
        />
      )}

      {videoCaption && (
        <p className="text-xs leading-relaxed text-muted">{videoCaption}</p>
      )}
    </Card>
  );
}
