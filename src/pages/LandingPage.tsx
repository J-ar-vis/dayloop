import { useEffect, useState } from 'react'
import {
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  Flame,
  GraduationCap,
  Laptop,
  Lock,
  Monitor,
  Palette,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'
import { LOGO_OPTIONS, useLogoVariant } from '../lib/logo'

type OsKey = 'ios' | 'android' | 'macos' | 'windows' | 'linux' | 'extension'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function detectOs(): OsKey {
  if (typeof navigator === 'undefined') return 'macos'
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua)) return 'ios'
  if (/android/.test(ua)) return 'android'
  if (/mac os x|macintosh/.test(ua)) return 'macos'
  if (/windows/.test(ua)) return 'windows'
  if (/linux/.test(ua)) return 'linux'
  return 'macos'
}

const MARQUEE_ITEMS = [
  'Checkbox-First Today Flow',
  'Expected vs. Achieved Hours',
  '80% Target Trend Line',
  'GitHub-Style Green Heatmap',
  'Skip With Reason (Zero Guilt)',
  'iPhone · iPad · Android · Mac · Windows · Linux',
  'Chrome Extension + Live Badge',
  'Apple Reminders Sync',
  'Google Calendar .ics Alarms',
  '100% Free Forever ($0)',
]

const STUDENT_POSTERS = [
  {
    name: 'Arjun S.',
    role: 'B.Tech CS · Placement Prep',
    score: '89%',
    streak: '18d streak',
    hours: '46.5 hrs / month',
    accent: 'from-emerald-500/20 to-sky-500/10',
    habits: [
      { label: 'DSA Practice (90m)', pct: 92, color: 'bg-emerald-400' },
      { label: 'System Design (45m)', pct: 85, color: 'bg-sky-400' },
      { label: 'Morning Gym (60m)', pct: 78, color: 'bg-amber-400' },
    ],
    insight: 'Completes 91% of morning DSA blocks vs. 54% after 9 PM.',
  },
  {
    name: 'Priya M.',
    role: 'GATE / Competitive Exam Aspirant',
    score: '93%',
    streak: '24d streak',
    hours: '74.0 hrs / month',
    accent: 'from-violet-500/20 to-emerald-500/10',
    habits: [
      { label: 'Core Revision (120m)', pct: 95, color: 'bg-emerald-400' },
      { label: 'Mock Tests (60m)', pct: 100, color: 'bg-violet-400' },
      { label: '7h Sleep & Walk', pct: 84, color: 'bg-rose-400' },
    ],
    insight: 'Uses "Skip with reason" on exam travel days without breaking momentum.',
  },
  {
    name: 'Rohan K.',
    role: 'Data Analyst · Career & Fitness',
    score: '84%',
    streak: '14d streak',
    hours: '38.2 hrs / month',
    accent: 'from-amber-500/20 to-emerald-500/10',
    habits: [
      { label: 'SQL & Portfolio (60m)', pct: 88, color: 'bg-emerald-400' },
      { label: '5K Running (35m)', pct: 80, color: 'bg-sky-400' },
      { label: 'Non-Fiction Reading', pct: 75, color: 'bg-amber-400' },
    ],
    insight: 'Logged 94% of planned weekly hours with Sunday reflection exports.',
  },
]

export function LandingPage() {
  const { user } = useAuth()
  const [logoVariant, setLogoVariant] = useLogoVariant()
  const [activeOs, setActiveOs] = useState<OsKey>(() => detectOs())
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [liveTick, setLiveTick] = useState(true)
  const baseUrl = import.meta.env.BASE_URL

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    const timer = setInterval(() => setLiveTick((v) => !v), 2600)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      clearInterval(timer)
    }
  }, [])

  const triggerPwaInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const osTabs: { key: OsKey; label: string; icon: typeof Smartphone }[] = [
    { key: 'ios', label: 'iPhone & iPad', icon: Tablet },
    { key: 'android', label: 'Android', icon: Smartphone },
    { key: 'macos', label: 'macOS', icon: Laptop },
    { key: 'windows', label: 'Windows', icon: Monitor },
    { key: 'linux', label: 'Linux', icon: Terminal },
    { key: 'extension', label: 'Chrome / Edge', icon: Puzzle },
  ]

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
            <DayLoopLogo variant={logoVariant} size={30} />
            DayLoop
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-300">
            <a href="#dashboard-preview" className="hover:text-emerald-400">Dashboard</a>
            <a href="#posters" className="hover:text-emerald-400">Student Stories</a>
            <a href="#logos" className="hover:text-emerald-400">Logos</a>
            <a href="#compare" className="hover:text-emerald-400">Compare</a>
            <a href="#downloads" className="hover:text-emerald-400">Downloads</a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/today"
                className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Open My DayLoop
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/login"
                  className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Background Glow */}
      <section className="relative mx-auto max-w-6xl px-4 pt-12 pb-16 sm:pt-20 sm:pb-20">
        <div
          aria-hidden="true"
          className="animate-glow pointer-events-none absolute -top-20 right-10 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              100% Free · Syncs iPhone, iPad, Android, Mac, Windows &amp; Linux
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Tick off your day.{' '}
              <span className="text-emerald-400">Turn habits into real analytics.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              DayLoop is a checkbox-first daily habit tracker built with analytics rigor. Plan time
              budgets, track actual hours, skip guilt-free with reasons, visualize GitHub-style green
              heatmaps, and stay synced across every phone, tablet, and computer you own.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/today' : '/login'}
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.99]"
              >
                {user ? 'Go to Today Checklist' : 'Create Free Account'}
              </Link>
              <a
                href="#downloads"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-emerald-400" />
                Download for Your Device
              </a>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Private PostgreSQL RLS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Download className="h-4 w-4 text-emerald-400" /> Free CSV &amp; .ics Exports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Puzzle className="h-4 w-4 text-emerald-400" /> Chrome Extension Included
              </span>
            </div>
          </div>

          {/* Floating Animated Preview Card */}
          <div className="lg:col-span-5">
            <div className="animate-float rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <p className="text-xs font-semibold text-white">Today&apos;s Loop (Live Preview)</p>
                  <p className="text-[11px] text-slate-400">
                    Expected 3.5 hrs · Achieved {liveTick ? '3.5' : '3.0'} hrs
                  </p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  {liveTick ? '100% · Ahead' : '86% · On Track'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { title: 'Morning Gym · 06:00–07:00', cat: '💪 Fitness', done: true },
                  { title: 'Coding & Portfolio · 60 mins', cat: '📚 Learning', done: true },
                  { title: 'Evening Reading · 30 mins', cat: '📚 Learning', done: liveTick },
                ].map((item) => (
                  <div
                    key={item.title}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-all duration-500 ${
                      item.done
                        ? 'border-emerald-500/40 bg-emerald-950/25'
                        : 'border-slate-800 bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded transition-colors ${
                          item.done
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border border-slate-600'
                        }`}
                      >
                        {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className={item.done ? 'line-through text-slate-400' : 'text-slate-100'}>
                        {item.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">{item.cat}</span>
                  </div>
                ))}
              </div>

              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                  style={{ width: liveTick ? '100%' : '86%' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scrolling Words Marquee */}
      <div className="border-y border-slate-800 bg-slate-900/60 py-3 overflow-hidden">
        <div className="animate-marquee gap-8 text-xs font-medium text-slate-300">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap px-4">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Analytical Dashboard Showcase + Benefits */}
      <section id="dashboard-preview" className="mx-auto max-w-6xl px-4 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              The Star Feature
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              Analytical Dashboard Preview &amp; What You Gain
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-2xl">
              Stop guessing whether you&apos;re consistent. See planned vs. achieved hours, 80%
              benchmarks, category time splits, and year-round green squares at a glance.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/login'}
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
          >
            Try Live Dashboard →
          </Link>
        </div>

        {/* Visual Dashboard Mockup Frame */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-6">
          {/* Top KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Expected vs. Achieved', val: '38.5 / 44.0 hrs', sub: '88% · On Track' },
              { label: 'Consistency Score', val: '86%', sub: '54 done · 4 skipped' },
              { label: '100% Day Streak', val: '14 days', sub: 'Longest: 21 days' },
              { label: 'Best Morning Window', val: '91%', sub: 'vs. 58% evening' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <p className="text-[11px] text-slate-400">{kpi.label}</p>
                <p className="mt-1 text-lg font-bold text-white">{kpi.val}</p>
                <p className="text-[11px] text-emerald-400">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Visual Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Expected vs Achieved Bars */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs font-semibold text-white mb-3">
                Expected vs. Achieved (Weekly Hours)
              </p>
              <div className="flex items-end justify-between gap-2 h-32 pt-4">
                {[
                  { d: 'Mon', p: 80, a: 76 },
                  { d: 'Tue', p: 90, a: 84 },
                  { d: 'Wed', p: 75, a: 75 },
                  { d: 'Thu', p: 85, a: 62 },
                  { d: 'Fri', p: 80, a: 78 },
                  { d: 'Sat', p: 65, a: 60 },
                  { d: 'Sun', p: 50, a: 48 },
                ].map((b) => (
                  <div key={b.d} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                    <div className="flex items-end gap-0.5 w-full justify-center h-full">
                      <div
                        className="w-2 rounded-t bg-slate-700"
                        style={{ height: `${b.p}%` }}
                        title="Planned"
                      />
                      <div
                        className="w-2 rounded-t bg-emerald-400 transition-all duration-700"
                        style={{ height: `${b.a}%` }}
                        title="Achieved"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500">{b.d}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 80% Target Line Graph */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs font-semibold text-white flex items-center gap-1.5 mb-2">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                Completion % vs. 80% Target
              </p>
              <svg viewBox="0 0 260 110" className="w-full h-32">
                <line x1="0" y1="30" x2="260" y2="30" stroke="#f59e0b" strokeDasharray="4 4" strokeWidth="1.5" />
                <text x="195" y="24" fill="#f59e0b" fontSize="9">Target 80%</text>
                <path
                  d="M0 78 L38 56 L76 42 L114 48 L152 26 L190 20 L228 24 L260 14"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M0 78 L38 56 L76 42 L114 48 L152 26 L190 20 L228 24 L260 14 L260 110 L0 110 Z"
                  fill="#10b981"
                  fillOpacity="0.14"
                />
              </svg>
            </div>

            {/* Category Split + Green Heatmap */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
              <p className="text-xs font-semibold text-white">Green-Square Consistency &amp; Split</p>
              <div className="grid grid-cols-13 gap-1">
                {Array.from({ length: 52 }, (_, i) => {
                  const tones = [
                    'bg-emerald-400',
                    'bg-emerald-500',
                    'bg-emerald-700',
                    'bg-emerald-400',
                    'bg-emerald-900',
                    'bg-slate-800',
                  ]
                  return (
                    <span
                      key={i}
                      className={`h-2.5 rounded-[2px] ${tones[(i * 7 + (liveTick ? 1 : 0)) % tones.length]}`}
                    />
                  )
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span>📚 Learning 44%</span>
                <span>💪 Fitness 34%</span>
                <span>🧘 Mind 22%</span>
              </div>
            </div>
          </div>

          {/* What Benefit Users Get */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {[
              ['Spot Drop-Off Times', 'See if morning habits beat evening ones so you reschedule smarter.'],
              ['Measure Real Hours', 'Planned vs. actual minutes prevent over-scheduling your week.'],
              ['No Streak Burnout', 'Mark sick/travel days as Skipped with reason instead of failing.'],
              ['Zero Lock-In', 'Download raw logs to CSV or schedules to .ics anytime for free.'],
            ].map(([title, body]) => (
              <div key={title} className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                <p className="text-xs font-semibold text-emerald-300">{title}</p>
                <p className="mt-1 text-[11px] text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student & Learner Posters */}
      <section id="posters" className="border-t border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <GraduationCap className="h-4 w-4" />
                Illustrative Student &amp; Builder Posters
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                How regular learners analyze their habits
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Example habit profiles showing real DayLoop analytics patterns
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {STUDENT_POSTERS.map((p) => (
              <article
                key={p.name}
                className={`rounded-2xl border border-slate-800 bg-gradient-to-br ${p.accent} p-[1px] shadow-xl transition hover:-translate-y-1`}
              >
                <div className="h-full rounded-2xl bg-slate-950/95 p-5 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-white">{p.name}</h3>
                        <p className="text-xs text-slate-400">{p.role}</p>
                      </div>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        {p.score}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Flame className="h-3.5 w-3.5" /> {p.streak}
                      </span>
                      <span>· {p.hours}</span>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {p.habits.map((h) => (
                        <div key={h.label}>
                          <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                            <span>{h.label}</span>
                            <span>{h.pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className={`h-full rounded-full ${h.color}`} style={{ width: `${h.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-[11px] text-slate-300">
                    <strong className="text-emerald-400">Insight:</strong> {p.insight}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive DayLoop Logo Options */}
      <section id="logos" className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <Palette className="h-4 w-4" />
              Logo Studio
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              Choose your DayLoop logo
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Click any of the 5 logos below to preview it live in your header, login page, and app
              bar—then tell me your favorite number!
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {LOGO_OPTIONS.map((opt) => {
            const selected = logoVariant === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLogoVariant(opt.id)}
                className={`flex flex-col items-center text-center rounded-2xl border p-5 transition cursor-pointer ${
                  selected
                    ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/40'
                    : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                }`}
              >
                <DayLoopLogo variant={opt.id} size={48} />
                <span className="mt-3 text-xs font-semibold text-white">{opt.name}</span>
                <span className="mt-1 text-[11px] text-slate-400">{opt.tagline}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="border-t border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Built for daily speed &amp; deep analytics
          </h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: CheckCircle2,
                title: 'Checkbox-First Today Flow',
                desc: 'Optimistic updates save in milliseconds. Log actual minutes, quick notes, or "Skip with reason" when life happens.',
              },
              {
                icon: BarChart3,
                title: 'Expected vs. Achieved Analytics',
                desc: 'Daily, Weekly, Monthly, Yearly & Custom views with grouped bar charts, 80% target trend lines, donuts, and sparklines.',
              },
              {
                icon: Flame,
                title: 'GitHub-Style Heatmap & Streaks',
                desc: 'Dark-to-bright green consistency squares across the year, plus current/longest streaks and morning vs. evening insights.',
              },
              {
                icon: CalendarDays,
                title: '6 Flexible Recurrence Modes',
                desc: 'Daily, specific weekdays (Mon/Wed/Fri), custom date ranges, whole month, whole year, or one-off tasks—timezone-safe.',
              },
              {
                icon: Bell,
                title: 'Multi-Tier Free Reminders',
                desc: 'In-app bell, browser notifications, Web Push service worker, plus 1-click Google/Apple Calendar .ics export with alarms.',
              },
              {
                icon: Lock,
                title: 'True Data Ownership & Privacy',
                desc: 'PostgreSQL Row Level Security keeps every profile isolated, and you can export your full history to CSV anytime.',
              },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-2.5"
              >
                <f.icon className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Market Comparison */}
      <section id="compare" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold text-white">
          How DayLoop compares to alternatives
        </h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="p-4">Capability</th>
                <th className="p-4 text-emerald-400 font-bold">DayLoop</th>
                <th className="p-4">Typical Freemium Trackers</th>
                <th className="p-4">Generic To-Do Apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {[
                ['Unlimited Habits & Charts', 'Free forever ($0)', 'Paywalled ($4–$10/mo)', 'Manual setup'],
                ['Expected vs. Actual Time', 'Built-in + Target Line', 'Rare / Pro-only', 'Not supported'],
                ['Skip with Reason (No Guilt)', 'Yes (separate status)', 'Breaks streak', 'Not tracked'],
                ['GitHub-Style Heatmap', 'Full year interactive', 'Paid tier', 'No'],
                ['Cross-OS + Chrome Extension', 'All 6 OSes + MV3 popup', 'Often iOS/Android only', 'Limited analytics'],
                ['CSV & .ics Data Export', '1-click free anytime', 'Locked behind Pro', 'Limited'],
              ].map(([cap, dl, freemium, todo]) => (
                <tr key={cap}>
                  <td className="p-4 font-medium text-white">{cap}</td>
                  <td className="p-4 text-emerald-300 font-medium">{dl}</td>
                  <td className="p-4 text-slate-400">{freemium}</td>
                  <td className="p-4 text-slate-400">{todo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cross-Device Sync & OS Downloads Hub */}
      <section id="downloads" className="border-t border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                One account. Every device &amp; OS synced.
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Sign in with the same email on your phone, tablet, and laptop—every tick, habit, and
                chart syncs automatically via Supabase cloud.
              </p>
            </div>
            {installPrompt && (
              <button
                type="button"
                onClick={triggerPwaInstall}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Install DayLoop App on This Device
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {osTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveOs(t.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  activeOs === t.key
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            {activeOs === 'ios' && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white">
                  iPhone &amp; iPad (iOS / iPadOS)
                </h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-300">
                  <li>Open <strong>https://j-ar-vis.github.io/dayloop/</strong> in <strong>Safari</strong>.</li>
                  <li>Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</li>
                  <li>Sign in with your account—habits sync live across Mac/Windows/Android, plus export `.ics` alarms into iPhone Calendar.</li>
                </ol>
              </div>
            )}

            {activeOs === 'android' && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-white">Android Phones &amp; Tablets</h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-300">
                  <li>Open <strong>https://j-ar-vis.github.io/dayloop/</strong> in <strong>Chrome</strong>.</li>
                  <li>Tap <strong>Install App</strong> (or Chrome menu ⋮ → <strong>Add to Home screen</strong>).</li>
                  <li>Enable notifications on the Reminders tab and import `.ics` into Google Calendar.</li>
                </ol>
              </div>
            )}

            {activeOs === 'macos' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">macOS (Apple Silicon &amp; Intel)</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-300">
                    Use DayLoop as a Mac Dock PWA, Chrome Extension, or sync two-way with{' '}
                    <strong>Apple Reminders + Mac Desktop Widget</strong>:
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`${baseUrl}downloads/dayloop-mac-reminders-sync.mjs`}
                    download
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-4 w-4" />
                    Download macOS Apple Reminders Sync (.mjs)
                  </a>
                  <a
                    href={`${baseUrl}downloads/dayloop-linux-quick-add.sh`}
                    download
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" />
                    Download Mac/Unix CLI Quick-Add (.sh)
                  </a>
                </div>
              </div>
            )}

            {activeOs === 'windows' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">Windows 10 / 11 PC</h3>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`${baseUrl}downloads/dayloop-win-quick-add.ps1`}
                    download
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-4 w-4" />
                    Download Windows Quick-Add (.ps1)
                  </a>
                  <a
                    href="https://github.com/J-ar-vis/dayloop/releases"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Puzzle className="h-4 w-4 text-emerald-400" />
                    Chrome/Edge Extension (.zip)
                  </a>
                </div>
              </div>
            )}

            {activeOs === 'linux' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">Linux Desktop (Ubuntu / Fedora / Arch)</h3>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`${baseUrl}downloads/dayloop-linux-quick-add.sh`}
                    download
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-4 w-4" />
                    Download Linux Quick-Add (.sh)
                  </a>
                  <a
                    href="https://github.com/J-ar-vis/dayloop/releases"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Puzzle className="h-4 w-4 text-emerald-400" />
                    Chrome Extension (.zip)
                  </a>
                </div>
              </div>
            )}

            {activeOs === 'extension' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">
                  Chrome / Edge / Brave Extension (Manifest V3)
                </h3>
                <a
                  href="https://github.com/J-ar-vis/dayloop/releases"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <Download className="h-4 w-4" />
                  Download dayloop-chrome-extension.zip (GitHub Releases)
                </a>
                <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-300">
                  <li>Unzip the downloaded file.</li>
                  <li>Open <code>chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
                  <li>Click <strong>Load unpacked</strong> and select the unzipped folder.</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        DayLoop · Built by Raju · Open Source on{' '}
        <a
          href="https://github.com/J-ar-vis/dayloop"
          target="_blank"
          rel="noreferrer"
          className="text-slate-300 hover:underline"
        >
          GitHub
        </a>
      </footer>
    </div>
  )
}
