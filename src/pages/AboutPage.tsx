import {
  CheckCircle2,
  Database,
  ExternalLink,
  Flame,
  Lock,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'

const SAMPLE_WEEKS = [
  [1, 3, 4, 2, 4, 4, 3],
  [2, 4, 4, 4, 3, 4, 4],
  [4, 4, 3, 4, 4, 2, 4],
  [4, 3, 4, 4, 4, 3, 4],
  [3, 4, 4, 4, 4, 4, 4],
]

const TONE_MAP = [
  'bg-slate-800',
  'bg-emerald-900',
  'bg-emerald-700',
  'bg-emerald-500',
  'bg-emerald-400',
]

export function AboutPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
            <DayLoopLogo size={28} />
            DayLoop
          </Link>

          <nav aria-label="About navigation" className="hidden sm:flex items-center gap-5 text-xs font-medium text-slate-300">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <Link to="/downloads" className="hover:text-emerald-400">Downloads</Link>
            <a
              href="https://github.com/J-ar-vis/dayloop"
              target="_blank"
              rel="noreferrer"
              className="hover:text-emerald-400"
            >
              GitHub
            </a>
          </nav>

          <Link
            to={user ? '/today' : '/login'}
            className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {user ? 'Open App' : 'Start Free'}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 space-y-12">
        {/* Intro */}
        <section className="space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            About DayLoop
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Built for students, builders, and anyone who measures consistency honestly.
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
            DayLoop was created to replace bloated, streak-punishing habit apps with a fast
            checkbox-first workflow, planned-vs-actual time analytics, guilt-free skips with
            reasons, and a crisp GitHub-style green heatmap—completely free across every device.
          </p>
        </section>

        {/* Privacy, Storage & Zero Tracking */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-2.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Database className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-white">Where Your Data Lives</h2>
            <p className="text-xs leading-relaxed text-slate-300">
              Your habits, schedules, and completion logs are stored in your private Supabase
              PostgreSQL database behind strict Row-Level Security (RLS) so only your signed-in
              account can read or write them, plus an offline-first IndexedDB cache on your device.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-2.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-white">No Ads. No Tracking.</h2>
            <p className="text-xs leading-relaxed text-slate-300">
              DayLoop runs zero third-party ad networks, zero behavioral pixels, and never sells or
              monetizes your personal routines. Export your data anytime in CSV.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-2.5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Lock className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-white">Open Source &amp; Free</h2>
            <p className="text-xs leading-relaxed text-slate-300">
              Every core feature—unlimited habits, full analytics dashboard, yearly heatmap, Google
              Calendar <code>.ics</code> export, and Chrome extension—is 100% free with open
              source code on GitHub.
            </p>
          </article>
        </section>

        {/* Product Screenshots / Live UI Previews */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white">Inside DayLoop</h2>
            <p className="text-xs text-slate-400">
              A peek at the checklist, planned-vs-achieved analytics, and green-square heatmap.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">Today Checklist</span>
                <span className="text-[11px] text-slate-400">3 / 3 done · 100%</span>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { title: 'Morning Workout', mins: '45 mins · 06:00' },
                  { title: 'Deep Work Block', mins: '90 mins · 09:00' },
                  { title: 'Evening Reading', mins: '25 mins · 21:00' },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-white">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      {item.title}
                    </span>
                    <span className="text-slate-400">{item.mins}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">Consistency Heatmap</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                  <Flame className="h-3.5 w-3.5" /> 21d streak
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto py-2">
                {SAMPLE_WEEKS.map((wk, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                    {wk.map((tone, dIdx) => (
                      <span
                        key={dIdx}
                        className={`h-4 w-4 rounded ${TONE_MAP[tone]}`}
                      />
                    ))}
                  </div>
                ))}
                {SAMPLE_WEEKS.map((wk, wIdx) => (
                  <div key={`b-${wIdx}`} className="grid grid-rows-7 gap-1.5">
                    {wk.map((tone, dIdx) => (
                      <span
                        key={dIdx}
                        className={`h-4 w-4 rounded ${TONE_MAP[tone]}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                Inspect any square to see exact completions, actual hours logged, and same-day vs.
                backdated ticks.
              </p>
            </div>
          </div>
        </section>

        {/* GitHub & Feedback */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Contribute or Share Feedback</h2>
            <p className="text-xs text-slate-400 mt-1">
              Found a bug, want a new integration, or want to inspect the source?
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="https://github.com/J-ar-vis/dayloop"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.06 11.06 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              View on GitHub
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
            <a
              href="https://github.com/J-ar-vis/dayloop/issues/new"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <MessageSquarePlus className="h-4 w-4" />
              Send Feedback / Report Issue
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}
