import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireRole } from '../auth/RequireRole'
import { ROLE_HOME } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { AgentHomePage } from '../pages/AgentHomePage'
import { ClientHomePage } from '../pages/ClientHomePage'
import { LoginPage } from '../pages/LoginPage'
import { ManagerHomePage } from '../pages/ManagerHomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { TwoFactorPage } from '../pages/TwoFactorPage'
import { UnauthorizedPage } from '../pages/UnauthorizedPage'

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
        <Route path="/manager" element={<ManagerHomePage />} />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
