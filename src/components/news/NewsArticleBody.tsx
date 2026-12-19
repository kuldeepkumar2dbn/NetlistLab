import type { ReactNode } from 'react';
import { sanitizeExternalUrl } from '../../lib/security';

interface NewsArticleBodyProps {
  content: string;
}

function getSafeHttpsUrl(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  if (!/^https:\/\//i.test(cleaned)) return null;
  return sanitizeExternalUrl(cleaned);
}

/**
 * Renders inline Markdown tokens (**bold** and [text](https://...)) into safe React nodes.
 * No dangerouslySetInnerHTML is ever used.
 */
function renderInlineTokens(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches **bold** OR [label](url)
  const tokenRegex = /(\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] !== undefined) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${tokenIdx++}`} className="font-semibold text-foreground">
          {match[2]}
        </strong>,
      );
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const safeHref = getSafeHttpsUrl(match[4]);
      if (safeHref) {
        nodes.push(
          <a
            key={`${keyPrefix}-a-${tokenIdx++}`}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#0069FD] underline decoration-[#0069FD]/40 underline-offset-2 transition-colors hover:decoration-[#0069FD] dark:text-[#60A5FA] dark:decoration-[#60A5FA]/40"
          >
            {match[3]}
          </a>,
        );
      } else {
        nodes.push(match[3]);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

const STANDALONE_IMAGE_REGEX = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

export function NewsArticleBody({ content }: NewsArticleBodyProps) {
  const normalized = (content || '').replace(/\r\n/g, '\n');
  const rawBlocks = normalized.split(/\n{2,}/);

  const elements: ReactNode[] = [];

  rawBlocks.forEach((rawBlock, blockIdx) => {
    const trimmed = rawBlock.trim();
    if (!trimmed) return;

    // 1. Check if block is a standalone Markdown image: ![caption](https://...)
    const imgMatch = STANDALONE_IMAGE_REGEX.exec(trimmed);
    if (imgMatch) {
      const caption = (imgMatch[1] ?? '').trim();
      const safeSrc = getSafeHttpsUrl(imgMatch[2] ?? '');
      if (safeSrc) {
        elements.push(
          <figure key={`fig-${blockIdx}`} className="my-6 space-y-2">
            <div className="overflow-hidden rounded-xl border border-border bg-zinc-50 p-1.5 dark:bg-zinc-950/70">
              <img
                src={safeSrc}
                alt={caption || 'Article illustration'}
                loading="lazy"
                className="mx-auto max-h-[520px] w-full rounded-lg border border-border/60 object-contain"
              />
            </div>
            {caption && (
              <figcaption className="text-center text-xs leading-relaxed text-muted">
                {caption}
              </figcaption>
            )}
          </figure>,
        );
      }
      return;
    }

    // 2. Check for multi-line block that might contain headings, list items, images, or paragraphs
    const lines = trimmed.split('\n');
    let listBuffer: string[] = [];
    let paraBuffer: string[] = [];

    const flushList = (subKey: string) => {
      if (listBuffer.length === 0) return;
      elements.push(
        <ul
          key={`ul-${blockIdx}-${subKey}`}
          className="list-disc space-y-1.5 pl-6 text-base leading-relaxed text-foreground-secondary marker:text-[#DC2626] dark:marker:text-[#F43F5E]"
        >
          {listBuffer.map((item, i) => (
            <li key={i}>{renderInlineTokens(item, `li-${blockIdx}-${subKey}-${i}`)}</li>
          ))}
        </ul>,
      );
      listBuffer = [];
    };

    const flushPara = (subKey: string) => {
      if (paraBuffer.length === 0) return;
      const joined = paraBuffer.join('\n');
      elements.push(
        <p
          key={`p-${blockIdx}-${subKey}`}
          className="whitespace-pre-line text-base leading-relaxed text-foreground-secondary"
        >
          {renderInlineTokens(joined, `p-${blockIdx}-${subKey}`)}
        </p>,
      );
      paraBuffer = [];
    };

    lines.forEach((rawLine, lineIdx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(`l-${lineIdx}`);
        flushPara(`p-${lineIdx}`);
        return;
      }

      const inlineImgMatch = STANDALONE_IMAGE_REGEX.exec(line);
      if (inlineImgMatch) {
        flushList(`l-${lineIdx}`);
        flushPara(`p-${lineIdx}`);
        const caption = (inlineImgMatch[1] ?? '').trim();
        const safeSrc = getSafeHttpsUrl(inlineImgMatch[2] ?? '');
        if (safeSrc) {
          elements.push(
            <figure key={`fig-${blockIdx}-${lineIdx}`} className="my-6 space-y-2">
              <div className="overflow-hidden rounded-xl border border-border bg-zinc-50 p-1.5 dark:bg-zinc-950/70">
                <img
                  src={safeSrc}
                  alt={caption || 'Article illustration'}
                  loading="lazy"
                  className="mx-auto max-h-[520px] w-full rounded-lg border border-border/60 object-contain"
                />
              </div>
              {caption && (
                <figcaption className="text-center text-xs leading-relaxed text-muted">
                  {caption}
                </figcaption>
              )}
            </figure>,
          );
        }
        return;
      }

      if (line.startsWith('### ')) {
        flushList(`l-${lineIdx}`);
        flushPara(`p-${lineIdx}`);
        elements.push(
          <h3
            key={`h3-${blockIdx}-${lineIdx}`}
            className="pt-2 text-lg font-bold tracking-tight text-foreground"
          >
            {renderInlineTokens(line.slice(4).trim(), `h3-${blockIdx}-${lineIdx}`)}
          </h3>,
        );
        return;
      }

      if (line.startsWith('## ')) {
        flushList(`l-${lineIdx}`);
        flushPara(`p-${lineIdx}`);
        elements.push(
          <h2
            key={`h2-${blockIdx}-${lineIdx}`}
            className="pt-3 text-xl font-bold tracking-tight text-foreground"
          >
            {renderInlineTokens(line.slice(3).trim(), `h2-${blockIdx}-${lineIdx}`)}
          </h2>,
        );
        return;
      }

      if (line.startsWith('- ') || line.startsWith('* ')) {
        flushPara(`p-${lineIdx}`);
        listBuffer.push(line.slice(2).trim());
        return;
      }

      flushList(`l-${lineIdx}`);
      paraBuffer.push(line);
    });

    flushList('end');
    flushPara('end');
  });

  if (elements.length === 0) {
    return null;
  }

  return <div className="max-w-3xl space-y-4">{elements}</div>;
}
