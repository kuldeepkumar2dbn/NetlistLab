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
 * Strips non-printable control characters and enforces a strict maximum character length
 * to prevent payload flooding and malformed text storage.
 */
export function sanitizeTextInput(
  rawInput: string | null | undefined,
  maxLength = 4000,
): string {
  if (!rawInput) return '';
  // Remove ASCII control chars except tab (\x09), LF (\x0A), and CR (\x0D)
  // eslint-disable-next-line no-control-regex
  const cleaned = rawInput.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}
