import { supabase } from './supabase';

/**
 * Derives the currently authenticated Supabase user ID directly from the auth session,
 * never trusting a client-supplied userId parameter.
 */
export async function getAuthenticatedUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}
