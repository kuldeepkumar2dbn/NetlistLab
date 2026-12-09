export type EmbedProvider =
  | 'wokwi'
  | 'tinkercad'
  | 'circuitverse'
  | 'stackblitz'
  | 'codesandbox'
  | 'figma'
  | 'web_demo'
  | 'youtube'
  | 'external';

export interface ParsedEmbedInfo {
  provider: EmbedProvider;
  label: string;
  originalUrl: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  isEmbeddable: boolean;
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;

/**
 * Strictly parses a user-supplied simulator or live demo URL.
 * Rejects raw HTML/<iframe> strings and non-HTTPS schemes.
 */
export function parseEmbedUrl(rawInput: string): ParsedEmbedInfo | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  if (trimmed.includes('<') || trimmed.includes('>')) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;
  const originalUrl = parsed.toString();

  // 1. Wokwi (wokwi.com/projects/<id>)
  if (host === 'wokwi.com' || host === 'www.wokwi.com') {
    const match = path.match(/^\/projects\/([a-zA-Z0-9_-]+)/);
    const id = match?.[1];
    if (id && SAFE_ID_RE.test(id)) {
      return {
        provider: 'wokwi',
        label: 'Wokwi Simulator',
        originalUrl,
        embedUrl: `https://wokwi.com/projects/${id}`,
        thumbnailUrl: `https://thumbs.wokwi.com/projects/${id}/thumbnail.jpg`,
        isEmbeddable: true,
      };
    }
  }

  // 2. Tinkercad Circuits (tinkercad.com/things/<id>... or tinkercad.com/embed/<id>)
  if (host === 'tinkercad.com' || host === 'www.tinkercad.com') {
    const match = path.match(/^\/(?:things|embed)\/([a-zA-Z0-9_-]+)/);
    const id = match?.[1];
    if (id && SAFE_ID_RE.test(id)) {
      return {
        provider: 'tinkercad',
        label: 'Tinkercad Circuits',
        originalUrl,
        embedUrl: `https://www.tinkercad.com/embed/${id}`,
        thumbnailUrl: null,
        isEmbeddable: true,
      };
    }
  }

  // 3. CircuitVerse (circuitverse.org/simulator/embed/<id> or /users/.../projects/<slug>)
  if (host === 'circuitverse.org' || host === 'www.circuitverse.org') {
    const embedMatch = path.match(/^\/simulator\/embed\/([a-zA-Z0-9_-]+)/);
    if (embedMatch?.[1]) {
      return {
        provider: 'circuitverse',
        label: 'CircuitVerse',
        originalUrl,
        embedUrl: `https://circuitverse.org/simulator/embed/${embedMatch[1]}`,
        thumbnailUrl: null,
        isEmbeddable: true,
      };
    }
    const projectMatch = path.match(/^\/users\/[^/]+\/projects\/([a-zA-Z0-9_-]+)/);
    if (projectMatch?.[1]) {
      return {
        provider: 'circuitverse',
        label: 'CircuitVerse',
        originalUrl,
        embedUrl: originalUrl,
        thumbnailUrl: null,
        isEmbeddable: true,
      };
    }
  }

  // 4. StackBlitz
  if (host === 'stackblitz.com' || host.endsWith('.stackblitz.com')) {
    return {
      provider: 'stackblitz',
      label: 'StackBlitz',
      originalUrl,
      embedUrl: originalUrl,
      thumbnailUrl: null,
      isEmbeddable: true,
    };
  }

  // 5. CodeSandbox
  if (host === 'codesandbox.io' || host.endsWith('.codesandbox.io')) {
    return {
      provider: 'codesandbox',
      label: 'CodeSandbox',
      originalUrl,
      embedUrl: originalUrl,
      thumbnailUrl: null,
      isEmbeddable: true,
    };
  }

  // 6. Figma
  if (host === 'figma.com' || host === 'www.figma.com') {
    return {
      provider: 'figma',
      label: 'Figma Prototype',
      originalUrl,
      embedUrl: `https://www.figma.com/embed?embed_host=netlistlab&url=${encodeURIComponent(originalUrl)}`,
      thumbnailUrl: null,
      isEmbeddable: true,
    };
  }

  // 7. Vercel / Netlify live web demos
  if (host.endsWith('.vercel.app') || host.endsWith('.netlify.app')) {
    return {
      provider: 'web_demo',
      label: 'Live Web App',
      originalUrl,
      embedUrl: originalUrl,
      thumbnailUrl: null,
      isEmbeddable: true,
    };
  }

  // 8. YouTube demo
  if (host.includes('youtube.com') && parsed.searchParams.get('v')) {
    const vid = parsed.searchParams.get('v')!;
    if (SAFE_ID_RE.test(vid)) {
      return {
        provider: 'youtube',
        label: 'YouTube Demo',
        originalUrl,
        embedUrl: `https://www.youtube.com/embed/${vid}`,
        thumbnailUrl: `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
        isEmbeddable: true,
      };
    }
  }
  if (host === 'youtu.be' && path.length > 1) {
    const vid = path.slice(1).split('/')[0] ?? '';
    if (SAFE_ID_RE.test(vid)) {
      return {
        provider: 'youtube',
        label: 'YouTube Demo',
        originalUrl,
        embedUrl: `https://www.youtube.com/embed/${vid}`,
        thumbnailUrl: `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
        isEmbeddable: true,
      };
    }
  }

  // Fallback: valid HTTPS URL on another domain — render as safe external link card
  return {
    provider: 'external',
    label: 'External Demo',
    originalUrl,
    embedUrl: null,
    thumbnailUrl: null,
    isEmbeddable: false,
  };
}
