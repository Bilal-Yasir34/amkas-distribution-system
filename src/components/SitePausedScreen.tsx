import { useEffect } from 'react';
import { AlertOctagon, Database, ShieldAlert, CreditCard, Lock } from 'lucide-react';
import { DEFAULT_SITE_PAUSED_MESSAGE } from '@/lib/sitePause';

interface SitePausedScreenProps {
  message?: string;
}

export function SitePausedScreen({ message }: SitePausedScreenProps) {
  const displayMessage =
    message && message.trim().length > 0 ? message.trim() : DEFAULT_SITE_PAUSED_MESSAGE;

  useEffect(() => {
    const prevTitle = document.title;
    document.title = '503 Project Paused — Supabase';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#0a0d12] text-slate-100 flex flex-col justify-between relative overflow-hidden select-none">
      {/* Subtle ambient background glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[38rem] rounded-full bg-rose-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />

      {/* Minimal Infrastructure Header */}
      <header className="relative z-10 flex items-center justify-between border-b border-slate-800/80 bg-[#0d1117]/90 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Database className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-200">
            Supabase Cloud Infrastructure
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-mono font-semibold text-rose-400">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          STATUS: PAUSED
        </span>
      </header>

      {/* Main Centered Error Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#11161f] p-8 sm:p-10 shadow-2xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-lg shadow-rose-950/40">
              <AlertOctagon className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-rose-400">
                HTTP 503 &bull; SERVICE UNAVAILABLE
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Project Paused by Supabase
              </h1>
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-5">
            <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-100">
              {displayMessage}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 flex items-center gap-3">
              <CreditCard className="h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Billing State
                </p>
                <p className="font-semibold text-amber-300 mt-0.5">Outstanding Balance Due</p>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 flex items-center gap-3">
              <Lock className="h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Application Access
                </p>
                <p className="font-semibold text-rose-300 mt-0.5">Suspended Until Cleared</p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 border-t border-slate-800/80 pt-5 text-xs text-slate-400 leading-relaxed">
            <ShieldAlert className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" />
            <p>
              Database endpoints, authentication, and application services have been temporarily
              suspended due to an unpaid invoice. Services will resume automatically once the
              outstanding balance is cleared.
            </p>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-[#0d1117]/80 px-6 py-3 text-center text-[11px] font-mono text-slate-500">
        Error Code: SB_PROJECT_PAUSED_BILLING &bull; Service Gateway 503
      </footer>
    </div>
  );
}
