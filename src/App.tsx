import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function App() {
  const [status, setStatus] = useState<'checking' | 'connected' | 'error'>('checking')

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ error }) => setStatus(error ? 'error' : 'connected'))
      .catch(() => setStatus('error'))
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <span className="inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          Phase 3 Check
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">DayLoop</h1>
        <p className="mt-2 text-sm text-slate-400">
          Supabase status:{' '}
          <strong className="text-slate-100">
            {status === 'checking' && 'Checking connection...'}
            {status === 'connected' && 'Connected ✅'}
            {status === 'error' && 'Connection error ❌'}
          </strong>
        </p>
      </div>
    </main>
  )
}

export default App