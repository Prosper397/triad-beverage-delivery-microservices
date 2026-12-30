import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { ErreurPage } from '@/components/erreurs/ErreurPage'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { TwoFactorPage } from '@/features/auth/pages/TwoFactorPage'
import { UnauthorizedPage } from '@/features/auth/pages/UnauthorizedPage'
import { RequireRole } from '@/features/auth/RequireRole'
import { ROLE_HOME } from '@/features/auth/roles'
import { useAuth } from '@/features/auth/useAuth'

import { NotFoundPage } from './NotFoundPage'
import { chargerCadreGestionnaire, PAGES } from './pages'

const ClientHomePage = lazy(async () => ({
  default: (await PAGES['/client']()).ClientHomePage,
}))
const AgentHomePage = lazy(async () => ({ default: (await PAGES['/agent']()).AgentHomePage }))
const ManagerLayout = lazy(async () => ({
  default: (await chargerCadreGestionnaire()).ManagerLayout,
}))
const ManagerHomePage = lazy(async () => ({
  default: (await PAGES['/manager']()).ManagerHomePage,
}))
const LivraisonsPage = lazy(async () => ({
  default: (await PAGES['/manager/livraisons']()).LivraisonsPage,
}))
const AgentsPage = lazy(async () => ({
  default: (await PAGES['/manager/agents']()).AgentsPage,
}))
const ClientsPage = lazy(async () => ({
  default: (await PAGES['/manager/clients']()).ClientsPage,
}))
const ProduitsPage = lazy(async () => ({
  default: (await PAGES['/manager/produits']()).ProduitsPage,
}))
const DepotsPage = lazy(async () => ({
  default: (await PAGES['/manager/depots']()).DepotsPage,
}))
const StocksPage = lazy(async () => ({
  default: (await PAGES['/manager/stocks']()).StocksPage,
}))
const ParametresPage = lazy(async () => ({
  default: (await PAGES['/manager/parametres']()).ParametresPage,
}))

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />
}

export function AppRoutes() {
  const { pathname } = useLocation()
  return (
    <ErreurPage cle={pathname}>
      <Suspense fallback={<PageSkeleton entete />}>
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
            <Route path="/manager" element={<ManagerLayout />}>
              <Route index element={<ManagerHomePage />} />
              <Route path="livraisons" element={<LivraisonsPage />} />
              <Route path="agents" element={<AgentsPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="produits" element={<ProduitsPage />} />
              <Route path="depots" element={<DepotsPage />} />
              <Route path="stocks" element={<StocksPage />} />
              <Route path="parametres" element={<ParametresPage />} />
            </Route>
          </Route>

          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErreurPage>
  )
}
