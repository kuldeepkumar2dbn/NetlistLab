const MAX_URL_LENGTH = 2048;

/**
 * Allows ONLY valid https:// external URLs (blocks javascript:, data:, vbscript:, file:, http:).
 * Returns the normalized URL string or null if invalid.
 */
export function sanitizeExternalUrl(rawInput: string | null | undefined): string | null {
  if (!rawInput) return null;
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  if (trimmed.includes('<') || trimmed.includes('>')) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Strictly allowlists hardware simulator embed URLs before rendering any <iframe>:
 * - https://wokwi.com/projects/...
 * - https://www.tinkercad.com/things/... or /embed/...
 * - https://circuitverse.org/simulator/embed/...
 */
export function validateEmbedUrl(rawInput: string | null | undefined): string | null {
  const safe = sanitizeExternalUrl(rawInput);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (
      (host === 'wokwi.com' || host === 'www.wokwi.com') &&
      /^\/projects\/[a-zA-Z0-9_-]{3,80}\/?$/.test(path)
    ) {
      const id = path.split('/')[2];
      return `https://wokwi.com/projects/${id}`;
    }

    if (
      (host === 'tinkercad.com' || host === 'www.tinkercad.com') &&
      /^\/(?:things|embed)\/[a-zA-Z0-9_-]{3,80}/.test(path)
    ) {
      const id = path.split('/')[2];
      return `https://www.tinkercad.com/embed/${id}`;
    }

    if (
      (host === 'circuitverse.org' || host === 'www.circuitverse.org') &&
      /^\/simulator\/embed\/[a-zA-Z0-9_-]{1,80}\/?$/.test(path)
    ) {
      const id = path.split('/')[3];
      return `https://circuitverse.org/simulator/embed/${id}`;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Strips dangerous HTML/script tags, inline event handlers, and non-printable control characters
 * to prevent XSS, payload flooding, and malformed text storage.
 */
export function sanitizeTextInput(
  rawInput: string | null | undefined,
  maxLength = 4000,
): string {
  if (!rawInput) return '';
  const withoutScripts = rawInput
    .replace(/<script\b[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Remove ASCII control chars except tab (\x09), LF (\x0A), and CR (\x0D)
  // eslint-disable-next-line no-control-regex
  const cleaned = withoutScripts.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

export type ProjectUrlType = 'repo' | 'simulation' | 'video' | 'general';

export interface ProjectUrlEntry {
  label: string;
  url: string;
  type: ProjectUrlType;
}

export interface UrlScanResult {
  safe: boolean;
  requiresManualReview: boolean;
  blockedReason?: string;
}

const URL_SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'is.gd',
  'cutt.ly',
  'rb.gy',
]);

const DANGEROUS_EXTENSIONS = [
  '.exe',
  '.msi',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.scr',
  '.apk',
  '.dmg',
  '.iso',
  '.jar',
  '.dll',
];

const TYPED_DOMAIN_ALLOWLISTS: Record<Exclude<ProjectUrlType, 'general'>, string[]> = {
  repo: ['github.com', 'gitlab.com', 'bitbucket.org', 'huggingface.co'],
  simulation: ['wokwi.com', 'tinkercad.com', 'falstad.com', 'easyeda.com', 'oshwlab.com'],
  video: ['youtube.com', 'youtu.be', 'loom.com', 'vimeo.com'],
};

const BLOCKED_EXECUTABLE_MIMES = new Set([
  'application/x-msdownload',
  'application/x-dosexec',
  'application/vnd.android.package-archive',
]);

function matchesDomainAllowlist(hostname: string, allowlist: string[]): boolean {
  const host = hostname.toLowerCase();
  return allowlist.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isPrivateOrRawIpHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  // Reject any raw IPv4 address (including loopback, private, link-local, 0.0.0.0)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return true;
  }
  // Reject any bracketed IPv6 literal
  if (host.startsWith('[') && host.endsWith(']')) {
    return true;
  }
  return false;
}

function validateStaticUrlRules(entry: ProjectUrlEntry): { parsed?: URL; blockedReason?: string } {
  const trimmed = entry.url.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH || trimmed.includes('<') || trimmed.includes('>')) {
    return { blockedReason: `${entry.label}: Invalid or malformed URL.` };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { blockedReason: `${entry.label}: Invalid URL format.` };
  }

  if (parsed.protocol !== 'https:') {
    return { blockedReason: `${entry.label}: Only secure https:// URLs are allowed.` };
  }

  if (parsed.username || parsed.password) {
    return { blockedReason: `${entry.label}: URLs with embedded credentials are not allowed.` };
  }

  const host = parsed.hostname.toLowerCase();
  if (isPrivateOrRawIpHost(host)) {
    return { blockedReason: `${entry.label}: Localhost and raw IP addresses are not allowed.` };
  }

  if (matchesDomainAllowlist(host, Array.from(URL_SHORTENER_DOMAINS))) {
    return { blockedReason: `${entry.label}: URL shorteners (${host}) are blocked for security.` };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const matchedExt = DANGEROUS_EXTENSIONS.find((ext) => lowerPath.endsWith(ext));
  if (matchedExt) {
    return { blockedReason: `${entry.label}: Direct links to executable/installer files (${matchedExt}) are blocked.` };
  }

  if (entry.type !== 'general') {
    const allowed = TYPED_DOMAIN_ALLOWLISTS[entry.type];
    if (!matchesDomainAllowlist(host, allowed)) {
      return {
        blockedReason: `${entry.label}: Domain "${host}" is not in the allowlist (${allowed.join(', ')}).`,
      };
    }
  }

  return { parsed };
}

function getSafeBrowsingApiKey(): string | undefined {
  try {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    return proc?.env?.GOOGLE_SAFE_BROWSING_API_KEY;
  } catch {
    return undefined;
  }
}

async function checkHeadWithRedirects(
  label: string,
  initialUrl: string,
): Promise<{ blockedReason?: string; requiresManualReview: boolean }> {
  let currentUrl = initialUrl;
  const maxRedirects = 2;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(currentUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return { requiresManualReview: true };
        }
        if (hop === maxRedirects) {
          return {
            blockedReason: `${label}: Too many redirects detected (max ${maxRedirects}).`,
            requiresManualReview: false,
          };
        }
        const resolvedNext = new URL(location, currentUrl).toString();
        const nextCheck = validateStaticUrlRules({ label, url: resolvedNext, type: 'general' });
        if (nextCheck.blockedReason) {
          return { blockedReason: nextCheck.blockedReason, requiresManualReview: false };
        }
        currentUrl = resolvedNext;
        continue;
      }

      const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
      if (BLOCKED_EXECUTABLE_MIMES.has(contentType)) {
        return {
          blockedReason: `${label}: Target URL serves a blocked executable MIME type (${contentType}).`,
          requiresManualReview: false,
        };
      }

      return { requiresManualReview: false };
    } catch {
      return { requiresManualReview: true };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return { requiresManualReview: true };
}

/**
 * Extracts http/https URLs from freeform text (descriptions, BOM notes, etc.).
 */
export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/\b(?:https?|ftp|javascript|data|file):\/\/[^\s<>"')\]]+|\b(?:javascript|data|file):[^\s<>"')\]]+/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Multi-layer URL scanner for project submissions:
 * 1. Strict https://, no credentials, no localhost/private IPs
 * 2. Blocks URL shorteners and dangerous executable extensions
 * 3. Enforces domain allowlists for repo / simulation / video links
 * 4. Queries Google Safe Browsing API v4 if GOOGLE_SAFE_BROWSING_API_KEY is set
 * 5. Server-side 4s HEAD check (manual redirects, max 2) against executable MIME types
 */
export async function scanProjectUrls(urls: ProjectUrlEntry[]): Promise<UrlScanResult> {
  const nonEmpty = urls.filter((u) => u.url && u.url.trim().length > 0);
  if (nonEmpty.length === 0) {
    return { safe: true, requiresManualReview: false };
  }

  const normalizedEntries: Array<{ label: string; url: string }> = [];
  for (const entry of nonEmpty) {
    const check = validateStaticUrlRules(entry);
    if (check.blockedReason || !check.parsed) {
      return {
        safe: false,
        requiresManualReview: false,
        blockedReason: check.blockedReason ?? `${entry.label}: Invalid URL.`,
      };
    }
    normalizedEntries.push({ label: entry.label, url: check.parsed.toString() });
  }

  let requiresManualReview = false;
  const isServer = typeof window === 'undefined';

  if (isServer) {
    // Layer 4: Google Safe Browsing API v4 (when configured)
    const apiKey = getSafeBrowsingApiKey();
    if (apiKey) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        const sbRes = await fetch(
          `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              client: { clientId: 'netlistlab', clientVersion: '1.0.0' },
              threatInfo: {
                threatTypes: [
                  'MALWARE',
                  'SOCIAL_ENGINEERING',
                  'UNWANTED_SOFTWARE',
                  'POTENTIALLY_HARMFUL_APPLICATION',
                ],
                platformTypes: ['ANY_PLATFORM'],
                threatEntryTypes: ['URL'],
                threatEntries: normalizedEntries.map((e) => ({ url: e.url })),
              },
            }),
          },
        );
        clearTimeout(timeoutId);

        if (sbRes.ok) {
          const sbJson = (await sbRes.json()) as {
            matches?: Array<{ threatType?: string; threat?: { url?: string } }>;
          };
          if (sbJson.matches && sbJson.matches.length > 0) {
            const first = sbJson.matches[0];
            return {
              safe: false,
              requiresManualReview: false,
              blockedReason: `Blocked by Google Safe Browsing (${first?.threatType ?? 'THREAT'}): ${first?.threat?.url ?? 'submitted URL'}.`,
            };
          }
        } else {
          requiresManualReview = true;
        }
      } catch {
        requiresManualReview = true;
      }
    }

    // Layer 5: 4-second HEAD check (max 2 redirects) against executable MIME types
    const headResults = await Promise.all(
      normalizedEntries.map((e) => checkHeadWithRedirects(e.label, e.url)),
    );
    for (const r of headResults) {
      if (r.blockedReason) {
        return {
          safe: false,
          requiresManualReview: false,
          blockedReason: r.blockedReason,
        };
      }
      if (r.requiresManualReview) {
        requiresManualReview = true;
      }
    }
  }

  return {
    safe: true,
    requiresManualReview,
  };
}

export interface ParsedVideoEmbed {
  provider: 'youtube' | 'loom' | 'vimeo';
  label: string;
  embedUrl: string;
  thumbnailUrl: string | null;
}

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{6,32}$/;
const NUMERIC_ID_RE = /^[0-9]{4,20}$/;

/**
 * Strictly allowlists YouTube (watch, youtu.be, shorts, embed), Loom (/share/),
 * and Vimeo (/<id>) URLs and converts them into privacy-enhanced embed URLs.
 */
export function parseVideoEmbedUrl(rawInput: string | null | undefined): ParsedVideoEmbed | null {
  const safe = sanitizeExternalUrl(rawInput);
  if (!safe) return null;

  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    // 1. YouTube (youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/..., youtube-nocookie.com/embed/...)
    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      let videoId: string | null = null;
      if (path === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else {
        const match = path.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{6,32})/);
        videoId = match?.[1] ?? null;
      }
      if (videoId && VIDEO_ID_RE.test(videoId)) {
        return {
          provider: 'youtube',
          label: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = path.replace(/^\/+/, '').split('/')[0];
      if (videoId && VIDEO_ID_RE.test(videoId)) {
        return {
          provider: 'youtube',
          label: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    }

    // 2. Loom (loom.com/share/<id> or loom.com/embed/<id>)
    if (host === 'loom.com' || host === 'www.loom.com') {
      const match = path.match(/^\/(?:share|embed)\/([a-zA-Z0-9]{10,48})/);
      const id = match?.[1];
      if (id) {
        return {
          provider: 'loom',
          label: 'Loom',
          embedUrl: `https://www.loom.com/embed/${id}`,
          thumbnailUrl: null,
        };
      }
    }

    // 3. Vimeo (vimeo.com/<id> or player.vimeo.com/video/<id>)
    if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
      const match = path.match(/^\/(?:video\/)?([0-9]{4,20})/);
      const id = match?.[1];
      if (id && NUMERIC_ID_RE.test(id)) {
        return {
          provider: 'vimeo',
          label: 'Vimeo',
          embedUrl: `https://player.vimeo.com/video/${id}`,
          thumbnailUrl: null,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const;

export type DetectedVideoFormat = 'mp4' | 'webm';

export interface VideoSecurityScanResult {
  valid: boolean;
  format?: DetectedVideoFormat;
  mimeType?: 'video/mp4' | 'video/webm';
  error?: string;
}

export interface SecretLeakFinding {
  type: string;
  maskedMatch: string;
}

export interface SecretScanResult {
  hasSecrets: boolean;
  findings: SecretLeakFinding[];
}

const SCAN_SLICE_BYTES = 64 * 1024; // Scan first 64 KB and last 64 KB

const BLOCKED_BINARY_SIGNATURES: { name: string; bytes: number[] }[] = [
  { name: 'Windows Executable (PE/MZ)', bytes: [0x4d, 0x5a] },
  { name: 'Linux Executable (ELF)', bytes: [0x7f, 0x45, 0x4c, 0x46] },
  { name: 'ZIP / Archive (PK)', bytes: [0x50, 0x4b, 0x03, 0x04] },
  { name: 'Shell Script (Shebang)', bytes: [0x23, 0x21] },
  { name: 'Mach-O Binary (32-bit)', bytes: [0xfe, 0xed, 0xfa, 0xce] },
  { name: 'Mach-O Binary (64-bit)', bytes: [0xfe, 0xed, 0xfa, 0xcf] },
  { name: 'Mach-O Binary (LE 32-bit)', bytes: [0xce, 0xfa, 0xed, 0xfe] },
  { name: 'Mach-O Binary (LE 64-bit)', bytes: [0xcf, 0xfa, 0xed, 0xfe] },
  { name: 'PDF Document', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
];

const POLYGLOT_SCRIPT_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'HTML <script> tag', regex: /<script[\s>]/i },
  { label: 'PHP code tag', regex: /<\?php\b/i },
  { label: 'HTML document header', regex: /<!doctype\s+html\b/i },
  { label: 'HTML root tag', regex: /<html[\s>]/i },
  { label: 'SVG payload', regex: /<svg[\s>]/i },
  { label: 'Embedded iframe', regex: /<iframe[\s>]/i },
  { label: 'JavaScript URI', regex: /javascript\s*:/i },
  { label: 'Inline DOM event handler', regex: /\bon(?:error|load|click|mouseover)\s*=/i },
  { label: 'eval() call', regex: /\beval\s*\(/i },
  { label: 'Cookie exfiltration attempt', regex: /document\.cookie/i },
];

const SECRET_LEAK_PATTERNS: { type: string; regex: RegExp }[] = [
  {
    type: 'Private Key Block',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    type: 'Google / Gemini / Firebase API Key',
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
  },
  {
    type: 'OpenAI / Stripe Secret Key',
    regex: /\bsk-(?:live|test|proj)?-?[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    type: 'GitHub Personal Access Token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/g,
  },
  {
    type: 'AWS Access Key ID',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    type: 'Slack API Token',
    regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g,
  },
  {
    type: 'JWT / Bearer Token',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    type: 'Database URL with Credentials',
    regex: /\b(?:postgres(?:ql)?|mongodb(?:\+srv)?|mysql|redis):\/\/[^:\s/]+:[^@\s/]+@[^\s]+/gi,
  },
];

function startsWithBytes(data: Uint8Array, signature: number[]): boolean {
  if (data.length < signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (data[i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Verifies real binary magic bytes for MP4 (`ftyp` box) or WebM (EBML + `webm` DocType).
 */
export function detectVideoFormatByMagicBytes(header: Uint8Array): DetectedVideoFormat | null {
  if (header.length < 16) return null;

  // MP4 / ISO BMFF: bytes 4..7 must be ASCII "ftyp" and box size >= 16
  const isFtyp =
    header[4] === 0x66 && // f
    header[5] === 0x74 && // t
    header[6] === 0x79 && // y
    header[7] === 0x70;   // p

  if (isFtyp) {
    const boxSize =
      (((header[0] ?? 0) << 24) |
        ((header[1] ?? 0) << 16) |
        ((header[2] ?? 0) << 8) |
        (header[3] ?? 0)) >>>
      0;
    if (boxSize >= 16) {
      return 'mp4';
    }
  }

  // WebM: EBML header 0x1A 0x45 0xDF 0xA3 + "webm" DocType inside first 64 bytes
  const isEbml =
    header[0] === 0x1a &&
    header[1] === 0x45 &&
    header[2] === 0xdf &&
    header[3] === 0xa3;

  if (isEbml) {
    const probeSlice = header.subarray(0, Math.min(header.length, 64));
    const asciiProbe = new TextDecoder('latin1').decode(probeSlice).toLowerCase();
    if (asciiProbe.includes('webm')) {
      return 'webm';
    }
  }

  return null;
}

/**
 * Scans binary head and tail buffers for blocked executables and embedded script polyglots.
 */
export function scanBinaryForThreats(
  headBytes: Uint8Array,
  tailBytes?: Uint8Array,
): { safe: boolean; reason?: string } {
  for (const sig of BLOCKED_BINARY_SIGNATURES) {
    if (startsWithBytes(headBytes, sig.bytes)) {
      return { safe: false, reason: `Blocked file signature detected: ${sig.name}.` };
    }
  }

  const decoder = new TextDecoder('latin1');
  const slices = tailBytes ? [headBytes, tailBytes] : [headBytes];

  for (const slice of slices) {
    const text = decoder.decode(slice);
    for (const pattern of POLYGLOT_SCRIPT_PATTERNS) {
      if (pattern.regex.test(text)) {
        return {
          safe: false,
          reason: `Upload rejected: suspicious embedded payload (${pattern.label}).`,
        };
      }
    }
  }

  return { safe: true };
}

/**
 * Verifies the file contains a real, decodable video track without imposing any time limit.
 */
export function verifyPlayableVideoInBrowser(file: File, timeoutMs = 8000): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(ok);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    video.onloadedmetadata = () => {
      const hasValidFrames = video.videoWidth > 0 && video.videoHeight > 0;
      finish(hasValidFrames);
    };
    video.onerror = () => finish(false);
    video.src = url;
  });
}

/**
 * Full pre-upload security check for browser `File` objects (works up to 100 MB with zero memory bloat).
 */
export async function validateVideoFileSecurity(file: File): Promise<VideoSecurityScanResult> {
  if (!file || file.size === 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Video exceeds the 100 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
    };
  }

  if (!ALLOWED_VIDEO_MIME_TYPES.includes(file.type as (typeof ALLOWED_VIDEO_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Unsupported file type. Only MP4 and WebM videos are allowed.',
    };
  }

  // Read only the first 64 KB and last 64 KB so 100 MB files scan instantaneously
  const headBuffer = await file.slice(0, Math.min(file.size, SCAN_SLICE_BYTES)).arrayBuffer();
  const headBytes = new Uint8Array(headBuffer);

  let tailBytes: Uint8Array | undefined;
  if (file.size > SCAN_SLICE_BYTES) {
    const tailStart = Math.max(0, file.size - SCAN_SLICE_BYTES);
    const tailBuffer = await file.slice(tailStart, file.size).arrayBuffer();
    tailBytes = new Uint8Array(tailBuffer);
  }

  // 1. Block disguised executables and polyglot script payloads
  const threatScan = scanBinaryForThreats(headBytes, tailBytes);
  if (!threatScan.safe) {
    return { valid: false, error: threatScan.reason };
  }

  // 2. Verify true binary magic bytes
  const detectedFormat = detectVideoFormatByMagicBytes(headBytes);
  if (!detectedFormat) {
    return {
      valid: false,
      error: 'Invalid video header. File does not match genuine MP4 or WebM binary signatures.',
    };
  }

  const expectedMime = detectedFormat === 'mp4' ? 'video/mp4' : 'video/webm';

  // 3. Confirm browser can actually decode valid video frames (no duration cap)
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const playable = await verifyPlayableVideoInBrowser(file);
    if (!playable) {
      return {
        valid: false,
        error: 'Video stream could not be decoded. Please upload a valid MP4 or WebM recording.',
      };
    }
  }

  return {
    valid: true,
    format: detectedFormat,
    mimeType: expectedMime,
  };
}

/**
 * Generates an isolated, sanitized UUID storage path to prevent path traversal or double extensions.
 */
export function generateSafeVideoStoragePath(
  userId: string,
  format: DetectedVideoFormat,
): string {
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeUserId) {
    throw new Error('Invalid user identifier for media storage path.');
  }
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

  return `${safeUserId}/videos/${uuid}.${format}`;
}

function maskSecret(raw: string): string {
  if (raw.length <= 10) return '********';
  return `${raw.slice(0, 4)}...${raw.slice(-4)}`;
}

/**
 * Scans user-submitted text fields (descriptions, captions, BOM, code snippets) for accidental secret leaks.
 */
export function scanForLeakedSecrets(input: string): SecretScanResult {
  if (!input) return { hasSecrets: false, findings: [] };

  const findings: SecretLeakFinding[] = [];
  const seen = new Set<string>();

  for (const { type, regex } of SECRET_LEAK_PATTERNS) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      const masked = maskSecret(match[0]);
      const dedupeKey = `${type}:${masked}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        findings.push({ type, maskedMatch: masked });
      }
    }
  }

  return {
    hasSecrets: findings.length > 0,
    findings,
  };
}
