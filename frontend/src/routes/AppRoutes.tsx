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
const LivraisonsPage = lazy(() =>
  import('../pages/LivraisonsPage').then((module) => ({
    default: module.LivraisonsPage,
  })),
)
const AgentsPage = lazy(() =>
  import('../pages/AgentsPage').then((module) => ({
    default: module.AgentsPage,
  })),
)
const ClientsPage = lazy(() =>
  import('../pages/ClientsPage').then((module) => ({
    default: module.ClientsPage,
  })),
)
const ProduitsPage = lazy(() =>
  import('../pages/ProduitsPage').then((module) => ({
    default: module.ProduitsPage,
  })),
)
const ParametresPage = lazy(() =>
  import('../pages/ParametresPage').then((module) => ({
    default: module.ParametresPage,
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
        <Route
          path="/manager/livraisons"
          element={
            <Suspense fallback={<PageLoader />}>
              <LivraisonsPage />
            </Suspense>
          }
        />
        <Route
          path="/manager/agents"
          element={
            <Suspense fallback={<PageLoader />}>
              <AgentsPage />
            </Suspense>
          }
        />
        <Route
          path="/manager/clients"
          element={
            <Suspense fallback={<PageLoader />}>
              <ClientsPage />
            </Suspense>
          }
        />
        <Route
          path="/manager/produits"
          element={
            <Suspense fallback={<PageLoader />}>
              <ProduitsPage />
            </Suspense>
          }
        />
        <Route
          path="/manager/parametres"
          element={
            <Suspense fallback={<PageLoader />}>
              <ParametresPage />
            </Suspense>
          }
        />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
