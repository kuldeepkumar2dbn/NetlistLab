import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import { sendAnalyticsPayload, setAnalyticsAccessToken } from '../lib/analytics';
import { supabase } from '../lib/supabase';

const HEARTBEAT_INTERVAL_MS = 30_000;

export function AnalyticsTracker() {
  const location = useLocation();
  const { user } = useAuth();
  const activePathRef = useRef<string>(location.pathname);
  const visibleStartedAtRef = useRef<number | null>(
    typeof document !== 'undefined' && document.visibilityState === 'visible' ? Date.now() : null,
  );
  const accumulatedMsRef = useRef<number>(0);

  useEffect(() => {
    const sb = supabase;
    if (!sb) {
      setAnalyticsAccessToken(null);
      return;
    }

    sb.auth.getSession().then(({ data }) => {
      setAnalyticsAccessToken(data.session?.access_token ?? null);
    });

    const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
      setAnalyticsAccessToken(session?.access_token ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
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
    function flushElapsed(keepTimerRunning: boolean) {
      if (visibleStartedAtRef.current !== null) {
        accumulatedMsRef.current += Date.now() - visibleStartedAtRef.current;
        visibleStartedAtRef.current =
          keepTimerRunning && document.visibilityState === 'visible' ? Date.now() : null;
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

    // Periodic ~30s heartbeat while the tab is actively visible
    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        flushElapsed(true);
      }
    }, HEARTBEAT_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushElapsed(false);
      } else if (document.visibilityState === 'visible') {
        visibleStartedAtRef.current = Date.now();
      }
    }

    function handlePageHide() {
      flushElapsed(false);
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, []);

  return null;
}
