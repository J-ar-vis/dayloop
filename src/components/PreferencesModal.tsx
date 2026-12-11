import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Globe, X } from 'lucide-react'
import { usePreferences, useUpdatePreferences } from '../hooks/usePreferences'
import { COMMON_TIMEZONES, getLogicalDateString, getSystemTimeZone } from '../lib/dates'

interface Props {
  onClose: () => void
}

const BOUNDARY_OPTIONS = [
  { hour: 0, label: '12:00 AM (Midnight — standard)' },
  { hour: 1, label: '1:00 AM' },
  { hour: 2, label: '2:00 AM' },
  { hour: 3, label: '3:00 AM (Recommended for night owls)' },
  { hour: 4, label: '4:00 AM' },
  { hour: 5, label: '5:00 AM' },
]

export function PreferencesModal({ onClose }: Props) {
  const { prefs } = usePreferences()
  const updatePrefs = useUpdatePreferences()

  const [timezone, setTimezone] = useState(prefs.timezone)
  const [boundaryHour, setBoundaryHour] = useState(prefs.day_boundary_hour)
  const [skipNeutral, setSkipNeutral] = useState(prefs.skip_neutral_streaks)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const tzChoices = useMemo(() => {
    const detected = getSystemTimeZone()
    const set = new Set<string>([detected, prefs.timezone, ...COMMON_TIMEZONES])
    return Array.from(set).filter(Boolean).sort()
  }, [prefs.timezone])

  const previewToday = getLogicalDateString(new Date(), timezone, boundaryHour)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    try {
      await updatePrefs.mutateAsync({
        timezone,
        day_boundary_hour: boundaryHour,
        skip_neutral_streaks: skipNeutral,
      })
      onClose()
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save preferences to Supabase. Run migration 005 if needed.'
      )
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Globe className="h-4 w-4 text-emerald-400" />
            Timezone &amp; Day Rules
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="pref-tz" className="text-xs font-medium text-slate-300">
                Your Timezone (IANA)
              </label>
              <button
                type="button"
                onClick={() => setTimezone(getSystemTimeZone())}
                className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
              >
                Use device ({getSystemTimeZone()})
              </button>
            </div>
            <select
              id="pref-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {tzChoices.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-boundary" className="block text-xs font-medium text-slate-300 mb-1">
              Day Ends At (Day Boundary)
            </label>
            <select
              id="pref-boundary"
              value={boundaryHour}
              onChange={(e) => setBoundaryHour(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {BOUNDARY_OPTIONS.map((opt) => (
                <option key={opt.hour} value={opt.hour}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-400">
              Current logical &ldquo;Today&rdquo; with these rules:{' '}
              <strong className="text-emerald-300">{previewToday}</strong>
            </p>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={skipNeutral}
              onChange={(e) => setSkipNeutral(e.target.checked)}
              className="mt-0.5"
            />
            <span className="text-xs text-slate-300">
              <strong className="block text-white">Skipped days keep streaks neutral</strong>
              <span className="text-[11px] text-slate-400">
                When enabled, skipping a habit with a reason pauses rather than breaks your streak.
              </span>
            </span>
          </label>

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatePrefs.isPending}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {updatePrefs.isPending ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
