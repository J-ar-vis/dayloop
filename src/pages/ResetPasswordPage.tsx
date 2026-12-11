import { useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'
import { isGoogleOnlyAccount, validatePasswordStrength } from '../lib/auth'
import { supabase } from '../lib/supabase'

export function ResetPasswordPage() {
  const { user, loading, clearPasswordRecovery } = useAuth()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const strength = validatePasswordStrength(password)
  const googleOnly = isGoogleOnlyAccount(user)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!strength.valid) {
      setErrorMsg(strength.message ?? 'Choose a stronger password.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSubmitting(false)

    if (error) {
      if (error.message.toLowerCase().includes('provider')) {
        setErrorMsg('This account uses Google sign-in and has no password.')
      } else {
        setErrorMsg(error.message)
      }
      return
    }

    clearPasswordRecovery()
    setSuccess(true)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 via-slate-900/45 to-emerald-950/35 backdrop-blur-2xl p-7 sm:p-8 shadow-[0_20px_70px_-15px_rgba(16,185,129,0.3)] space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <DayLoopLogo size={30} />
            <span className="text-xl font-bold tracking-tight text-white">DayLoop</span>
          </Link>
          <Link to="/login" className="text-xs text-emerald-300 hover:underline">
            Sign In →
          </Link>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-slate-300">Verifying recovery link...</p>
        ) : success ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300 mt-0.5" />
              <div className="space-y-1 text-xs text-emerald-100">
                <p className="font-semibold text-sm">Password updated!</p>
                <p>Your new password is active and you are signed in.</p>
              </div>
            </div>
            <Link
              to="/today"
              className="block w-full rounded-xl bg-emerald-500 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Continue to Today&apos;s Checklist
            </Link>
          </div>
        ) : !user ? (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-white">Recovery link expired or invalid</h1>
            <p className="text-xs text-slate-300">
              Open the latest reset email in the same browser, or request a new reset link below.
            </p>
            <Link
              to="/forgot-password"
              className="block w-full rounded-xl bg-emerald-500 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Request New Reset Link
            </Link>
          </div>
        ) : googleOnly ? (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-white">Google Sign-In Account</h1>
            <p className="rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-3 text-xs text-sky-100">
              This account uses Google sign-in and has no password to reset.
            </p>
            <Link
              to="/today"
              onClick={clearPasswordRecovery}
              className="block w-full rounded-xl bg-emerald-500 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Continue to DayLoop
            </Link>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-xl font-bold text-white">Choose a new password</h1>
              <p className="mt-1 text-xs text-slate-300">
                Must be at least 8 characters and include letters and numbers.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-xs font-medium text-emerald-100/80 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {password && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1 flex-1 rounded-full ${
                            strength.score >= step
                              ? strength.score === 1
                                ? 'bg-rose-400'
                                : strength.score === 2
                                  ? 'bg-emerald-400'
                                  : 'bg-emerald-300'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Strength: <span className="text-slate-200">{strength.label}</span>
                      {strength.message ? ` — ${strength.message}` : ''}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs font-medium text-emerald-100/80 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs text-rose-200">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Updating password...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
