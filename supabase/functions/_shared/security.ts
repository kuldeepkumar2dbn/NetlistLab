import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

export function isValidHttpUrl(val: string): boolean {
  if (!val || val.length > 2048) return false;
  try {
    const u = new URL(val);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getClients(authHeader: string | null) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: authHeader ? { Authorization: authHeader } : {} },
  });

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  return { userClient, adminClient };
}

export async function checkRateLimit(
  adminClient: ReturnType<typeof createClient>,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const now = new Date();
  const { data } = await adminClient
    .from('rate_limits')
    .select('count, window_start')
    .eq('key', key)
    .maybeSingle();

  if (!data) {
    await adminClient.from('rate_limits').insert({ key, count: 1, window_start: now.toISOString() });
    return true;
  }

  const windowStart = new Date(data.window_start);
  const elapsedSeconds = (now.getTime() - windowStart.getTime()) / 1000;

  if (elapsedSeconds > windowSeconds) {
    await adminClient
      .from('rate_limits')
      .update({ count: 1, window_start: now.toISOString() })
      .eq('key', key);
    return true;
  }

  if (data.count >= limit) {
    return false;
  }

  await adminClient
    .from('rate_limits')
    .update({ count: data.count + 1 })
    .eq('key', key);
  return true;
}

/**
 * Inspects leading magic bytes to verify actual binary file type,
 * preventing disguised HTML/JS/EXE uploads.
 */
export function detectMimeFromMagicBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  // PDF: %PDF-
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return 'application/pdf';
  }

  // MP4: ....ftyp
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    return 'video/mp4';
  }

  return null;
}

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
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (host.startsWith('[') && host.endsWith(']')) return true;
  return false;
}

function validateStaticUrlRules(entry: ProjectUrlEntry): { parsed?: URL; blockedReason?: string } {
  const trimmed = entry.url.trim();
  if (!trimmed || trimmed.length > 2048 || trimmed.includes('<') || trimmed.includes('>')) {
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
        if (!location) return { requiresManualReview: true };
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

export function extractUrlsFromText(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/\b(?:https?|ftp|javascript|data|file):\/\/[^\s<>"')\]]+|\b(?:javascript|data|file):[^\s<>"')\]]+/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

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

  const apiKey = Deno.env.get('GOOGLE_SAFE_BROWSING_API_KEY');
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

  return {
    safe: true,
    requiresManualReview,
  };
}
