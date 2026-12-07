import { z } from 'zod';

/**
 * Validates that a URL string uses strictly http: or https: protocol
 * and does not exceed safe length limits. Blocks javascript:, data:, file:, etc.
 */
export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL must be 2048 characters or fewer.')
  .refine(isValidHttpUrl, {
    message: 'Please enter a valid URL starting with http:// or https://.',
  });

export const optionalSafeHttpUrlSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine((val) => val === undefined || isValidHttpUrl(val), {
    message: 'Please enter a valid URL starting with http:// or https://.',
  });
