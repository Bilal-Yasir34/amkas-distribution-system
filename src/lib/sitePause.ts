import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

export const SITE_PAUSE_ROW_ID = 'site_pause_switch';
export const SITE_PAUSE_CHANNEL = 'site-status-control';

export const DEFAULT_SITE_PAUSED_MESSAGE =
  'The site has been paused by Supabase since the outstanding balance remains. Clear the outstanding balance to keep using the benefits.';

export interface SitePauseState {
  enabled: boolean;
  message: string;
  updatedAt: string | null;
}

const DEFAULT_STATE: SitePauseState = {
  enabled: false,
  message: DEFAULT_SITE_PAUSED_MESSAGE,
  updatedAt: null,
};

/**
 * Checks whether the current browser URL targets the hidden /errorswitch control route.
 * Supports both pathname (/errorswitch) and hash fallback (#/errorswitch).
 */
export function isErrorSwitchRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '').toLowerCase();
  return path === '/errorswitch' || hash === '/errorswitch' || hash === 'errorswitch';
}

function parsePauseState(rawJson: unknown, updatedAt?: string | null): SitePauseState {
  let obj: Record<string, unknown> = {};
  if (rawJson && typeof rawJson === 'object') {
    obj = rawJson as Record<string, unknown>;
  } else if (typeof rawJson === 'string') {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object') {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const enabled = Boolean(obj.enabled);
  const msg =
    typeof obj.message === 'string' && obj.message.trim().length > 0
      ? obj.message.trim()
      : DEFAULT_SITE_PAUSED_MESSAGE;
  const ts =
    typeof obj.updated_at === 'string'
      ? obj.updated_at
      : typeof updatedAt === 'string'
      ? updatedAt
      : null;

  return {
    enabled,
    message: msg,
    updatedAt: ts,
  };
}

export async function fetchSitePauseState(): Promise<SitePauseState> {
  try {
    const { data, error } = await supabase
      .from('cloud_sync_state')
      .select('state_json, updated_at')
      .eq('id', SITE_PAUSE_ROW_ID)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_STATE;
    }

    return parsePauseState(data.state_json, data.updated_at as string | null);
  } catch {
    return DEFAULT_STATE;
  }
}

export async function updateSitePauseState(
  enabled: boolean,
  customMessage?: string
): Promise<SitePauseState> {
  const now = new Date().toISOString();
  const cleanMessage =
    customMessage && customMessage.trim().length > 0
      ? customMessage.trim()
      : DEFAULT_SITE_PAUSED_MESSAGE;

  const payload = {
    enabled,
    message: cleanMessage,
    updated_at: now,
  };

  const { error } = await supabase.from('cloud_sync_state').upsert(
    {
      id: SITE_PAUSE_ROW_ID,
      state_json: payload,
      updated_at: now,
    },
    { onConflict: 'id' }
  );

  if (error) {
    throw new Error(error.message || 'Failed to save switch state to Supabase.');
  }

  const nextState: SitePauseState = {
    enabled,
    message: cleanMessage,
    updatedAt: now,
  };

  // Broadcast immediately so every open tab on any PC updates within <1 second
  try {
    const channel = supabase.channel(`${SITE_PAUSE_CHANNEL}-pub-${Date.now()}`);
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        supabase.removeChannel(channel);
        resolve();
      };

      const timeout = window.setTimeout(done, 1500);

      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.send({
              type: 'broadcast',
              event: 'toggle',
              payload,
            });
          } finally {
            window.clearTimeout(timeout);
            window.setTimeout(done, 100);
          }
        }
      });
    });
  } catch {
    // Non-fatal: polling and page reload will pick up the persisted DB row
  }

  return nextState;
}

export function useSitePauseState() {
  const [state, setState] = useState<SitePauseState>(DEFAULT_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    const next = await fetchSitePauseState();
    if (mountedRef.current) {
      setState(next);
      setIsLoading(false);
    }
    return next;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();

    // 1. Instant realtime broadcast listener (works even without authentication)
    const channel = supabase
      .channel(SITE_PAUSE_CHANNEL)
      .on('broadcast', { event: 'toggle' }, (event) => {
        if (!mountedRef.current) return;
        const parsed = parsePauseState(event.payload);
        setState(parsed);
        setIsLoading(false);
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cloud_sync_state',
          filter: `id=eq.${SITE_PAUSE_ROW_ID}`,
        },
        (payload) => {
          if (!mountedRef.current) return;
          const row = payload.new as { state_json?: unknown; updated_at?: string } | undefined;
          if (row) {
            setState(parsePauseState(row.state_json, row.updated_at));
            setIsLoading(false);
          }
        }
      )
      .subscribe();

    // 2. Polling safety net (every 5 seconds) + focus/visibility/online triggers
    const interval = window.setInterval(() => {
      void refresh();
    }, 5000);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    };
    const onOnline = () => {
      void refresh();
    };

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('online', onOnline);

    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('online', onOnline);
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  const setEnabled = useCallback(async (enabled: boolean, message?: string) => {
    const updated = await updateSitePauseState(enabled, message);
    if (mountedRef.current) {
      setState(updated);
      setIsLoading(false);
    }
    return updated;
  }, []);

  return {
    state,
    isLoading,
    refresh,
    setEnabled,
  };
}
