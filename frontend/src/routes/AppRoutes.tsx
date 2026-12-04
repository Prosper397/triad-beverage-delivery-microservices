import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireRole } from '../auth/RequireRole'
import { ROLE_HOME } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { PageLoader } from '../components/PageLoader'
import { AgentHomePage } from '../pages/AgentHomePage'
import { ClientHomePage } from '../pages/ClientHomePage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { TwoFactorPage } from '../pages/TwoFactorPage'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

// recharts est lourd : le dashboard gestionnaire est chargé à la demande
// pour ne pas alourdir /login et les autres espaces.
const ManagerHomePage = lazy(() =>
  import('../pages/ManagerHomePage').then((module) => ({
    default: module.ManagerHomePage,
  })),
)

function HomeRedirect() {
  const { status, user } = useAuth()

  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" replace />
  }

  return <Navigate to={ROLE_HOME[user.role]} replace />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/2fa" element={<TwoFactorPage />} />

      <Route element={<RequireRole roles={['client']} />}>
        <Route path="/client" element={<ClientHomePage />} />
      </Route>

      <Route element={<RequireRole roles={['agent']} />}>
        <Route path="/agent" element={<AgentHomePage />} />
      </Route>

      <Route element={<RequireRole roles={['manager']} />}>
        <Route
          path="/manager"
          element={
            <Suspense fallback={<PageLoader />}>
              <ManagerHomePage />
            </Suspense>
          }
        />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
