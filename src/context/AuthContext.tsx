import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { buildCleanedUrl, parseAuthRedirectParams } from '../lib/auth'
import { clearPersistedQueryCache } from '../lib/queryClient'
import { supabase } from '../lib/supabase'

interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  isPasswordRecovery: boolean
  authError: string | null
  clearAuthError: () => void
  clearPasswordRecovery: () => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// Prevent React StrictMode double-mount from exchanging a one-time PKCE code twice
const handledPkceCodes = new Set<string>()

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() => {
    if (typeof window === 'undefined') return false
    return parseAuthRedirectParams(window.location.href).isRecovery
  })
  const [authError, setAuthError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    return parseAuthRedirectParams(window.location.href).errorDescription
  })

  useEffect(() => {
    let active = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      }
      setSession(nextSession)
      setLoading(false)
    })

    const initializeSession = async () => {
      const parsed = parseAuthRedirectParams(window.location.href)

      try {
        // supabase-js awaits its internal URL code/token detection inside getSession()
        const { data, error } = await supabase.auth.getSession()
        let currentSession = data.session

        // Fallback if PKCE code ended up inside HashRouter fragment (e.g. #/reset-password?code=...)
        if (!currentSession && parsed.code && !handledPkceCodes.has(parsed.code)) {
          handledPkceCodes.add(parsed.code)
          const exchanged = await supabase.auth.exchangeCodeForSession(parsed.code)
          if (exchanged.error && active) {
            setAuthError(exchanged.error.message)
          } else {
            currentSession = exchanged.data.session
          }
        } else if (error && active) {
          setAuthError(error.message)
        }

        if (!active) return
        setSession(currentSession)
        if (parsed.isRecovery) {
          setIsPasswordRecovery(true)
        }
      } finally {
        if (parsed.hasAuthParams && typeof window !== 'undefined') {
          const cleaned = buildCleanedUrl(window.location.href)
          window.history.replaceState(null, '', cleaned)
        }
        if (active) {
          setLoading(false)
        }
      }
    }

    void initializeSession()

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const clearAuthError = useCallback(() => setAuthError(null), [])
  const clearPasswordRecovery = useCallback(() => setIsPasswordRecovery(false), [])

  const signOut = async () => {
    setIsPasswordRecovery(false)
    await clearPersistedQueryCache()
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        isPasswordRecovery,
        authError,
        clearAuthError,
        clearPasswordRecovery,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}

export function StaticAuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider
      value={{
        session: null,
        user: null,
        loading: false,
        isPasswordRecovery: false,
        authError: null,
        clearAuthError: () => {},
        clearPasswordRecovery: () => {},
        signOut: async () => {},
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
