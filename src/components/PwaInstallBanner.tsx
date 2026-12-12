import { useEffect, useState } from 'react'
import { Download, Smartphone, X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'dayloop_install_dismissed_at'
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone)
  )
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent.toLowerCase()
  return /iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua)
}

export function PwaInstallBanner() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIosHint, setShowIosHint] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isStandaloneMode()) return
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0)
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) return

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)

    const timer = window.setTimeout(() => {
      if (isIosSafari()) {
        setShowIosHint(true)
      }
      setVisible(true)
    }, 3000)

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.clearTimeout(timer)
    }
  }, [])

  if (!visible || (!installPrompt && !showIosHint)) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setVisible(false)
  }

  const handleInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
    setVisible(false)
  }

  return (
    <aside
      aria-label="Install DayLoop app"
      className="fixed bottom-16 md:bottom-4 right-4 left-4 sm:left-auto sm:w-80 z-40 rounded-2xl border border-emerald-500/35 bg-slate-900/95 p-4 shadow-2xl backdrop-blur"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Smartphone className="h-4 w-4 text-emerald-400" />
          Install DayLoop for Offline Access
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="rounded p-0.5 text-slate-400 hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {installPrompt ? (
        <div className="mt-2.5 space-y-2.5">
          <p className="text-[11px] text-slate-300">
            Add DayLoop to your device for instant startup and offline habit check-offs.
          </p>
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Install DayLoop App
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-slate-300 leading-relaxed">
          Tap Safari&apos;s <strong>Share</strong> icon and choose{' '}
          <strong>Add to Home Screen</strong> to use DayLoop offline like a native iOS app.
        </p>
      )}
    </aside>
  )
}
