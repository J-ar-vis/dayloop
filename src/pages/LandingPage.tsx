import { useEffect, useState } from 'react'
import {
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  Flame,
  Laptop,
  Lock,
  Monitor,
  Puzzle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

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

export function LandingPage() {
  const { user } = useAuth()
  const [activeOs, setActiveOs] = useState<OsKey>(() => detectOs())
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const baseUrl = import.meta.env.BASE_URL

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
              <Check className="h-4 w-4 stroke-[3]" />
            </span>
            DayLoop
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#features" className="hover:text-emerald-400">Features</a>
            <a href="#use-cases" className="hover:text-emerald-400">Use Cases</a>
            <a href="#compare" className="hover:text-emerald-400">Why DayLoop</a>
            <a href="#downloads" className="hover:text-emerald-400">Devices &amp; Downloads</a>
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

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:pt-20 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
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
                className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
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

          {/* Interactive Product Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <p className="text-xs font-semibold text-white">Today&apos;s Loop</p>
                  <p className="text-[11px] text-slate-400">Expected 3.5 hrs · Achieved 3.0 hrs</p>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  86% · On Track
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { title: 'Morning Gym · 06:00–07:00', cat: '💪 Fitness', done: true },
                  { title: 'Coding & Portfolio · 60 mins', cat: '📚 Learning', done: true },
                  { title: 'Evening Reading · 30 mins', cat: '📚 Learning', done: false },
                ].map((item) => (
                  <div
                    key={item.title}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                      item.done
                        ? 'border-emerald-500/40 bg-emerald-950/25'
                        : 'border-slate-800 bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded ${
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

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <p className="text-[11px] text-slate-400 mb-2">Consistency Heatmap Preview</p>
                <div className="grid grid-cols-12 gap-1">
                  {[
                    'bg-emerald-900',
                    'bg-emerald-700',
                    'bg-emerald-500',
                    'bg-emerald-400',
                    'bg-slate-800',
                    'bg-emerald-700',
                    'bg-emerald-400',
                    'bg-emerald-500',
                    'bg-emerald-400',
                    'bg-emerald-900',
                    'bg-emerald-500',
                    'bg-emerald-400',
                    'bg-emerald-700',
                    'bg-emerald-400',
                    'bg-emerald-400',
                    'bg-emerald-500',
                    'bg-emerald-700',
                    'bg-emerald-400',
                    'bg-slate-800',
                    'bg-emerald-500',
                    'bg-emerald-400',
                    'bg-emerald-400',
                    'bg-emerald-500',
                    'bg-emerald-400',
                  ].map((tone, i) => (
                    <span key={i} className={`h-3 rounded-[3px] ${tone}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features & Capabilities */}
      <section id="features" className="border-t border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Built for daily speed &amp; deep analytics
          </h2>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Every tap feeds a clean relational engine without bloating your day.
          </p>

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

      {/* Use Cases & Significance */}
      <section id="use-cases" className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Who uses DayLoop?</h2>
            <p className="mt-2 text-sm text-slate-400">
              Designed for people who want measurable progress—not gamified clutter.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  role: 'Students & Exam Prep',
                  detail: 'Track daily revision hours, mock tests, and subject consistency across semester date ranges.',
                },
                {
                  role: 'Engineers & Analysts',
                  detail: 'Balance coding, system design, reading, and portfolio goals—with full CSV data export.',
                },
                {
                  role: 'Fitness & Wellness',
                  detail: 'Schedule Mon/Wed/Fri gym sessions, sleep, water, and meditation with time budgets.',
                },
                {
                  role: 'Job Seekers',
                  detail: 'Turn daily applications, networking, and interview prep into visible momentum.',
                },
              ].map((u) => (
                <div
                  key={u.role}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <h3 className="text-sm font-semibold text-emerald-300">{u.role}</h3>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{u.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <h2 className="text-xl font-bold text-white">Why DayLoop matters</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Most habit trackers treat every day as binary pass/fail—punishing you for taking a
              rest day or travelling, and locking basic analytics behind $5–$10/month
              subscriptions.
            </p>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              DayLoop separates <strong>Skipped (with reason)</strong> from <strong>Missed</strong>,
              tracks <strong>planned vs. actual minutes</strong> so you measure real effort, and runs
              on a lean, transparent open architecture that stays free forever.
            </p>
          </div>
        </div>
      </section>

      {/* Market Comparison */}
      <section id="compare" className="border-t border-slate-800/80 bg-slate-900/30 py-16">
        <div className="mx-auto max-w-6xl px-4">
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
        </div>
      </section>

      {/* Cross-Device Sync & OS Downloads Hub */}
      <section id="downloads" className="mx-auto max-w-6xl px-4 py-16">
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

        {/* OS Tabs */}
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

        {/* Selected OS Card */}
        <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          {activeOs === 'ios' && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">
                iPhone &amp; iPad (iOS / iPadOS)
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                DayLoop runs as a native-feel full-screen app on iPhone &amp; iPad with zero App
                Store download needed:
              </p>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-300">
                <li>
                  Open <strong>https://j-ar-vis.github.io/dayloop/</strong> in{' '}
                  <strong>Safari</strong>.
                </li>
                <li>
                  Tap the <strong>Share</strong> button → <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Sign in with your account—your Mac/Windows/Android habits sync live, and you can
                  export <strong>.ics calendar alarms</strong> straight to iPhone Calendar!
                </li>
              </ol>
            </div>
          )}

          {activeOs === 'android' && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white">Android Phones &amp; Tablets</h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Install DayLoop directly as an Android app via Chrome (WebAPK—shows in your App
                Drawer):
              </p>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-300">
                <li>
                  Open <strong>https://j-ar-vis.github.io/dayloop/</strong> in{' '}
                  <strong>Chrome</strong>.
                </li>
                <li>
                  Tap <strong>Install App</strong> in the top bar (or Chrome menu ⋮ →{' '}
                  <strong>Add to Home screen</strong>).
                </li>
                <li>Enable notifications on the Reminders tab and import `.ics` into Google Calendar.</li>
              </ol>
            </div>
          )}

          {activeOs === 'macos' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  macOS (Apple Silicon &amp; Intel)
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Use DayLoop in your Mac Dock (PWA), Chrome Toolbar Extension, or sync two-way with{' '}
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
              <p className="text-[11px] text-slate-400">
                Run <code>node dayloop-mac-reminders-sync.mjs</code> in Terminal (requires Node.js),
                grant Reminders access once, and pin Apple&apos;s Reminders widget set to the{' '}
                <strong>DayLoop</strong> list!
              </p>
            </div>
          )}

          {activeOs === 'windows' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-white">Windows 10 / 11 PC</h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Install as a standalone Windows app from Edge/Chrome, load the Chrome Extension, or
                  use our PowerShell Quick-Add script:
                </p>
              </div>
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
              <p className="text-[11px] text-slate-400">
                Tip: In Microsoft Edge or Chrome, click the <strong>Install DayLoop</strong> icon
                in the address bar to pin DayLoop directly to your Windows Taskbar &amp; Start Menu.
              </p>
            </div>
          )}

          {activeOs === 'linux' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-white">Linux Desktop (Ubuntu / Fedora / Arch)</h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Install the PWA via Chromium/Chrome, load the Chrome Extension, or quick-add tasks
                  from your terminal:
                </p>
              </div>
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
              <p className="text-[11px] text-slate-400">
                Run <code>chmod +x dayloop-linux-quick-add.sh &amp;&amp; ./dayloop-linux-quick-add.sh &quot;Deep Work&quot; 60</code>.
              </p>
            </div>
          )}

          {activeOs === 'extension' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Chrome / Edge / Brave Extension (Manifest V3)
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Tick today&apos;s habits, quick-add new habits &amp; reminders, and view your
                  remaining task badge on Windows, macOS, and Linux.
                </p>
              </div>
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
