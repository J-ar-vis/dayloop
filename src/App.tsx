import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { AppLayout } from './components/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { SeoHead } from './components/SeoHead'
import { AuthProvider, useAuth } from './context/AuthContext'
import { idbPersister, queryClient } from './lib/queryClient'
import {
  LazyAboutPage,
  LazyCalendarPage,
  LazyDashboardPage,
  LazyDevMetricsPage,
  LazyForgotPasswordPage,
  LazyHabitsPage,
  LazyRemindersPage,
  LazyResetPasswordPage,
  LazyTodayPage,
} from './lib/routes'

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
)

function PageFallback() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">
      Loading page...
    </div>
  )
}

function HomeGate() {
  const { user, loading, isPasswordRecovery } = useAuth()
  if (loading) return <PageFallback />
  if (isPasswordRecovery) return <Navigate to="/reset-password" replace />
  return user ? <Navigate to="/today" replace /> : <LandingPage />
}

function AuthCallbackGate() {
  const { user, loading, isPasswordRecovery } = useAuth()
  if (loading) return <PageFallback />
  if (isPasswordRecovery) return <Navigate to="/reset-password" replace />
  return user ? <Navigate to="/today" replace /> : <Navigate to="/login" replace />
}

function App() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: idbPersister, maxAge: 24 * 60 * 60 * 1000 }}
    >
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <SeoHead />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<HomeGate />} />
              <Route path="/downloads" element={<LandingPage />} />
              <Route path="/about" element={<LazyAboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<LazyForgotPasswordPage />} />
              <Route path="/reset-password" element={<LazyResetPasswordPage />} />
              <Route path="/auth/callback" element={<AuthCallbackGate />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/today" element={<LazyTodayPage />} />
                <Route path="/habits" element={<LazyHabitsPage />} />
                <Route path="/calendar" element={<LazyCalendarPage />} />
                <Route path="/dashboard" element={<LazyDashboardPage />} />
                <Route path="/reminders" element={<LazyRemindersPage />} />
                <Route path="/dev" element={<LazyDevMetricsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </PersistQueryClientProvider>
  )
}

export default App
