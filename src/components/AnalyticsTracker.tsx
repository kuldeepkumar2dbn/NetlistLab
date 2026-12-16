import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import { sendAnalyticsPayload, setAnalyticsAccessToken } from '../lib/analytics';
import { supabase } from '../lib/supabase';

export function AnalyticsTracker() {
  const location = useLocation();
  const { user } = useAuth();
  const activePathRef = useRef<string>(location.pathname);
  const visibleStartedAtRef = useRef<number | null>(
    typeof document !== 'undefined' && document.visibilityState === 'visible' ? Date.now() : null,
  );
  const accumulatedMsRef = useRef<number>(0);

  useEffect(() => {
    if (!supabase || !user) {
      setAnalyticsAccessToken(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setAnalyticsAccessToken(data.session?.access_token ?? null);
    });
  }, [user]);

  useEffect(() => {
    function flushCurrentDwell(pathToFlush: string) {
      let totalMs = accumulatedMsRef.current;
      if (visibleStartedAtRef.current !== null) {
        totalMs += Date.now() - visibleStartedAtRef.current;
      }
      accumulatedMsRef.current = 0;
      visibleStartedAtRef.current =
        document.visibilityState === 'visible' ? Date.now() : null;

      const seconds = Math.round(totalMs / 1000);
      if (seconds >= 2) {
        sendAnalyticsPayload({
          event_type: 'page_dwell',
          path: pathToFlush,
          duration_sec: Math.min(1800, seconds),
        });
      }
    }

    if (activePathRef.current !== location.pathname) {
      flushCurrentDwell(activePathRef.current);
      activePathRef.current = location.pathname;
      accumulatedMsRef.current = 0;
      visibleStartedAtRef.current =
        document.visibilityState === 'visible' ? Date.now() : null;
    }
  }, [location.pathname]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        if (visibleStartedAtRef.current !== null) {
          accumulatedMsRef.current += Date.now() - visibleStartedAtRef.current;
          visibleStartedAtRef.current = null;
        }
        const seconds = Math.round(accumulatedMsRef.current / 1000);
        if (seconds >= 2) {
          accumulatedMsRef.current = 0;
          sendAnalyticsPayload({
            event_type: 'page_dwell',
            path: activePathRef.current,
            duration_sec: Math.min(1800, seconds),
          });
        }
      } else if (document.visibilityState === 'visible') {
        visibleStartedAtRef.current = Date.now();
      }
    }

    function handlePageHide() {
      if (visibleStartedAtRef.current !== null) {
        accumulatedMsRef.current += Date.now() - visibleStartedAtRef.current;
        visibleStartedAtRef.current = null;
      }
      const seconds = Math.round(accumulatedMsRef.current / 1000);
      if (seconds >= 2) {
        accumulatedMsRef.current = 0;
        sendAnalyticsPayload({
          event_type: 'page_dwell',
          path: activePathRef.current,
          duration_sec: Math.min(1800, seconds),
        });
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  return null;
}
