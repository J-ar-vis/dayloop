import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { getAuthRedirectUrl } from '../lib/auth'
import { supabase } from '../lib/supabase'

const COOLDOWN_SECONDS = 60

export function ForgotPasswordPage() {
  const location = useLocation()
  const prefillEmail =
    (location.state as { email?: string } | null)?.email ?? ''

  const [email, setEmail] = useState(prefillEmail)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [rateLimitHint, setRateLimitHint] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((s) => (s > 1 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || cooldown > 0) return

    setSubmitting(true)
    setRateLimitHint(null)

    const redirectTo = getAuthRedirectUrl('/reset-password')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    })

    setSubmitting(false)
    setSubmitted(true)
    setCooldown(COOLDOWN_SECONDS)

    if (error && error.message.toLowerCase().includes('rate')) {
      setRateLimitHint(
        'Email sending is temporarily rate-limited. Please wait a couple of minutes before trying again.'
      )
    }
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
          <Link
            to="/login"
            className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>

        <div>
          <h1 className="text-xl font-bold text-white">Reset your password</h1>
          <p className="mt-1 text-xs text-slate-300">
            Enter your email address and we&apos;ll send a link to choose a new password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-emerald-100/80 mb-1">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {submitted && (
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-3 text-xs text-emerald-100 flex items-start gap-2.5">
              <MailCheck className="h-4 w-4 shrink-0 text-emerald-300 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">
                  If an account exists, we sent a password reset link.
                </p>
                <p className="text-emerald-200/80">
                  Check your inbox and spam folder. Signed up with Google? You don&apos;t have a
                  password—use <strong>Continue with Google</strong> on the sign-in page.
                </p>
              </div>
            </div>
          )}

          {rateLimitHint && (
            <p className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
              {rateLimitHint}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || cooldown > 0}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Sending reset link...'
              : cooldown > 0
                ? `Resend available in ${cooldown}s`
                : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </main>
  )
}
