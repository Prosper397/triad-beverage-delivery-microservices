import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { PageLoader } from '@/components/ui/PageLoader'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { TwoFactorPage } from '@/features/auth/pages/TwoFactorPage'
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage'
import { RequireRole } from '@/features/auth/RequireRole'
import { ROLE_HOME } from '@/features/auth/roles'
import { useAuth } from '@/features/auth/useAuth'

import { NotFoundPage } from './NotFoundPage'

// Chaque espace est chargé à la demande : /login ne télécharge ni la carte
// (Leaflet) ni les graphiques (Recharts).
const ClientHomePage = lazy(() =>
  import('@/features/client/pages/ClientHomePage').then((module) => ({
    default: module.ClientHomePage,
  })),
)
const AgentHomePage = lazy(() =>
  import('@/features/agent/pages/AgentHomePage').then((module) => ({
    default: module.AgentHomePage,
  })),
)
const ManagerLayout = lazy(() =>
  import('@/features/manager/components/ManagerLayout').then((module) => ({
    default: module.ManagerLayout,
  })),
)
const ManagerHomePage = lazy(() =>
  import('@/features/manager/pages/ManagerHomePage').then((module) => ({
    default: module.ManagerHomePage,
  })),
)
const LivraisonsPage = lazy(() =>
  import('@/features/manager/pages/LivraisonsPage').then((module) => ({
    default: module.LivraisonsPage,
  })),
)
const AgentsPage = lazy(() =>
  import('@/features/manager/pages/AgentsPage').then((module) => ({
    default: module.AgentsPage,
  })),
)
const ClientsPage = lazy(() =>
  import('@/features/manager/pages/ClientsPage').then((module) => ({
    default: module.ClientsPage,
  })),
)
const ProduitsPage = lazy(() =>
  import('@/features/manager/pages/ProduitsPage').then((module) => ({
    default: module.ProduitsPage,
  })),
)
const DepotsPage = lazy(() =>
  import('@/features/manager/pages/DepotsPage').then((module) => ({
    default: module.DepotsPage,
  })),
)
const ParametresPage = lazy(() =>
  import('@/features/manager/pages/ParametresPage').then((module) => ({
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
        <Route
          path="/client"
          element={
            <Suspense fallback={<PageLoader />}>
              <ClientHomePage />
            </Suspense>
          }
        />
      </Route>

      <Route element={<RequireRole roles={['agent']} />}>
        <Route
          path="/agent"
          element={
            <Suspense fallback={<PageLoader />}>
              <AgentHomePage />
            </Suspense>
          }
        />
      </Route>

      <Route element={<RequireRole roles={['manager']} />}>
        <Route
          path="/manager"
          element={
            <Suspense fallback={<PageLoader />}>
              <ManagerLayout />
            </Suspense>
          }
        >
          <Route index element={<ManagerHomePage />} />
          <Route path="livraisons" element={<LivraisonsPage />} />
          <Route path="agents" element={<AgentsPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="produits" element={<ProduitsPage />} />
          <Route path="depots" element={<DepotsPage />} />
          <Route path="parametres" element={<ParametresPage />} />
        </Route>
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
