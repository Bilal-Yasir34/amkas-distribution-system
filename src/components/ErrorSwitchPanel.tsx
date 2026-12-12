import { useEffect, useState } from 'react';
import { Power, ShieldAlert, CheckCircle2, RefreshCw, RotateCcw, Globe } from 'lucide-react';
import {
  DEFAULT_SITE_PAUSED_MESSAGE,
  useSitePauseState,
} from '@/lib/sitePause';

export function ErrorSwitchPanel() {
  const { state, isLoading, refresh, setEnabled } = useSitePauseState();
  const [message, setMessage] = useState(DEFAULT_SITE_PAUSED_MESSAGE);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Error Switch Control';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (!isLoading && state.message) {
      setMessage(state.message);
    }
  }, [isLoading, state.message]);

  const handleToggle = async (nextEnabled: boolean) => {
    setSaving(true);
    setFeedback(null);
    try {
      await setEnabled(nextEnabled, message);
      setFeedback({
        type: 'ok',
        text: nextEnabled
          ? 'Error switch ENABLED. Every visitor and open session is now locked on the error screen.'
          : 'Error switch DISABLED. The website is live and accessible again.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update switch state.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMessage = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await setEnabled(state.enabled, message);
      setFeedback({
        type: 'ok',
        text: 'Notice message saved.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save notice message.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div
              className={`grid h-12 w-12 place-items-center rounded-2xl border ${
                state.enabled
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
              }`}
            >
              <Power className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                HIDDEN ROUTE &bull; /errorswitch
              </p>
              <h1 className="text-xl font-extrabold text-white">Site Error Switch</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading || saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Live Status Banner */}
        <div
          className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${
            state.enabled
              ? 'border-rose-500/40 bg-rose-500/10'
              : 'border-emerald-500/40 bg-emerald-500/10'
          }`}
        >
          <div className="flex items-center gap-3">
            {state.enabled ? (
              <ShieldAlert className="h-6 w-6 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
            )}
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-slate-300">
                Current Website Status
              </p>
              <p
                className={`text-base font-extrabold ${
                  state.enabled ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {isLoading
                  ? 'Checking status...'
                  : state.enabled
                  ? 'PAUSED — ERROR SCREEN ACTIVE'
                  : 'LIVE — NORMAL ACCESS'}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={state.enabled}
            disabled={isLoading || saving}
            onClick={() => void handleToggle(!state.enabled)}
            className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
              state.enabled
                ? 'border-rose-400 bg-rose-600'
                : 'border-slate-600 bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                state.enabled ? 'translate-x-8' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isLoading || saving || state.enabled}
            onClick={() => void handleToggle(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-rose-950/50 hover:bg-rose-500 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Power className="h-4 w-4" />
            {saving && !state.enabled ? 'Enabling...' : 'Enable Error Switch (Pause Site)'}
          </button>

          <button
            type="button"
            disabled={isLoading || saving || !state.enabled}
            onClick={() => void handleToggle(false)}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-950/50 hover:bg-emerald-500 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Globe className="h-4 w-4" />
            {saving && state.enabled ? 'Disabling...' : 'Disable Switch (Go Live)'}
          </button>
        </div>

        {/* Custom Error Message Editor */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <label
              htmlFor="error-switch-msg"
              className="text-xs font-bold uppercase tracking-wider text-slate-400"
            >
              Displayed Error Screen Message
            </label>
            <button
              type="button"
              onClick={() => setMessage(DEFAULT_SITE_PAUSED_MESSAGE)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3 w-3" /> Reset Default
            </button>
          </div>
          <textarea
            id="error-switch-msg"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-100 leading-relaxed outline-none focus:border-amber-500"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-mono text-slate-500">
              {state.updatedAt
                ? `Last updated: ${new Date(state.updatedAt).toLocaleString()}`
                : 'Not toggled yet'}
            </span>
            <button
              type="button"
              disabled={isLoading || saving}
              onClick={() => void handleSaveMessage()}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition disabled:opacity-50"
            >
              Save Message
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`rounded-xl border p-3 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-800 pt-4">
          This route is not linked anywhere inside the application. When enabled, all regular site
          routes (<code className="text-slate-300">/</code>,{' '}
          <code className="text-slate-300">/admin</code>, etc.) immediately display the full-screen
          Supabase paused notice with no exit option for all users including administrators.
        </p>
      </div>
    </div>
  );
}
