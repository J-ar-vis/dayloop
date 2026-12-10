import { Link } from 'react-router-dom'
import { Navbar } from '../components/Navbar'

export function TodayPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold">Today</h1>
        <p className="mt-2 text-sm text-slate-400">
          Create your habits on the{' '}
          <Link to="/habits" className="text-emerald-400 hover:underline">
            Habits page
          </Link>{' '}
          first—next up in Phase 6, Today checkboxes will appear right here!
        </p>
      </main>
    </div>
  )
}
