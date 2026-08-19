import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactElement } from 'react'
import { useAuth } from './auth/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import TierListPage from './pages/TierListPage'

function RequireAuth({ children }: { children: ReactElement }) {
  const { user, loading } = useAuth()

  if (loading) return <CenteredMessage>Chargement…</CenteredMessage>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function CenteredMessage({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full items-center justify-center text-slate-400">{children}</div>
}

export default function App() {
  const { user, loading } = useAuth()

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          path="/login"
          element={loading ? <CenteredMessage>Chargement…</CenteredMessage> : user ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={loading ? <CenteredMessage>Chargement…</CenteredMessage> : user ? <Navigate to="/" replace /> : <RegisterPage />}
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        {/* Accessible sans compte : le back autorise si la liste est publique. */}
        <Route path="/t/:slug" element={<TierListPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
