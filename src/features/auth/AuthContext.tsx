import React, { useCallback, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { ProfileSummary } from '../../lib/types';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const loadProfile = useCallback(async (userId: string, authUser?: User | null) => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, role, admin_permissions')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data as ProfileSummary);
        return;
      }

      // If profile row does not exist yet (e.g. first Google OAuth login before trigger ran), auto-upsert default row
      const resolvedUser = authUser ?? (await supabase.auth.getUser()).data.user;
      if (resolvedUser && resolvedUser.id === userId) {
        const emailLocal = (resolvedUser.email ?? 'builder').split('@')[0] || 'builder';
        const baseSlug = emailLocal
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, '-')
          .replace(/^-|-$/g, '');
        const fallbackUsername = `${baseSlug || 'builder'}-${userId.slice(0, 6)}`;
        const meta = (resolvedUser.user_metadata ?? {}) as Record<string, unknown>;
        const fallbackName =
          (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
          (typeof meta.name === 'string' && meta.name.trim()) ||
          emailLocal;
        const fallbackAvatar =
          typeof meta.avatar_url === 'string' && meta.avatar_url.trim()
            ? meta.avatar_url.trim()
            : null;

        const { data: upserted } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              email: resolvedUser.email ?? `${fallbackUsername}@users.netlistlab.local`,
              full_name: fallbackName,
              display_name: fallbackName,
              avatar_url: fallbackAvatar,
              username: fallbackUsername,
              role: 'user',
            },
            { onConflict: 'id' },
          )
          .select('id, username, display_name, avatar_url, role')
          .maybeSingle();

        if (upserted) {
          setProfile(upserted as ProfileSummary);
          return;
        }

        // Client fallback if DB migration hasn't been applied yet
        setProfile({
          id: userId,
          username: fallbackUsername,
          display_name: fallbackName,
          avatar_url: fallbackAvatar,
          role: 'user',
        });
      }
    } catch {
      // Never leave profile loading stuck on transient errors
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    const loadingFallbackTimer = window.setTimeout(() => {
      if (mounted) setIsLoading(false);
    }, 5000);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) {
          loadProfile(data.session.user.id, data.session.user).finally(() => {
            if (mounted) {
              window.clearTimeout(loadingFallbackTimer);
              setIsLoading(false);
            }
          });
        } else {
          window.clearTimeout(loadingFallbackTimer);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          window.clearTimeout(loadingFallbackTimer);
          setIsLoading(false);
        }
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        const nextUser = nextSession.user;
        // Defer DB calls out of onAuthStateChange callback to prevent Supabase auth lock deadlocks
        window.setTimeout(() => {
          if (mounted) void loadProfile(nextUser.id, nextUser);
        }, 0);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      window.clearTimeout(loadingFallbackTimer);
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signInWithGoogle = async (nextPath = '/') => {
    if (!supabase) {
      return { error: 'Backend authentication is not configured yet (.env missing).' };
    }
    const safeNext =
      nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/';
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Backend authentication is not configured yet (.env missing).' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // Generic message to prevent account enumeration
      return { error: 'Invalid email or password.' };
    }
    if (data.user) {
      await loadProfile(data.user.id, data.user);
    }
    return { error: null };
  };

  const signUp = async ({
    email,
    password,
    username,
    displayName,
  }: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }) => {
    if (!supabase) {
      return {
        error: 'Backend authentication is not configured yet (.env missing).',
        needsEmailVerification: false,
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username.toLowerCase().trim(),
          display_name: displayName.trim(),
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      return { error: 'Unable to complete registration. Please check your details.', needsEmailVerification: false };
    }

    const needsEmailVerification = Boolean(data.user && !data.session);
    return { error: null, needsEmailVerification };
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
    setSession(null);
  };

  const requestPasswordReset = async (email: string) => {
    if (!supabase) {
      return { error: 'Backend authentication is not configured yet (.env missing).' };
    }
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    return { error: null };
  };

  const refreshProfile = useCallback(async () => {
    if (!supabase) return;
    try {
      const targetUser = user ?? (await supabase.auth.getUser()).data.user;
      if (targetUser) {
        await loadProfile(targetUser.id, targetUser);
      }
    } catch {
      // Ignore transient errors
    }
  }, [user, loadProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        isConfigured: isSupabaseConfigured,
        signIn,
        signInWithGoogle,
        signUp,
        signOut,
        requestPasswordReset,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
