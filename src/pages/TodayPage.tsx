import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

interface Category {
  id: string
  name: string
  color: string
  icon: string
}

export function TodayPage() {
  const { user, signOut } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name, color, icon')
      .order('sort_order')
      .then(({ data }) => {
        setCategories(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <header className="mx-auto max-w-3xl flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold">DayLoop</h1>
          <p className="text-xs text-slate-400">Signed in as {user?.email}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-800 cursor-pointer"
        >
          Sign Out
        </button>
      </header>

      <main className="mx-auto max-w-3xl mt-8">
        <h2 className="text-sm font-semibold text-slate-300">
          Your Auto-Seeded Categories (via RLS)
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-slate-500">Loading categories...</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs"
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </span>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}