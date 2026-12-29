import { BrowserRouter } from 'react-router-dom'

import { ErreurPage } from '@/components/erreurs/ErreurPage'
import { BanniereHorsLigne } from '@/components/layout/BanniereHorsLigne'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider } from '@/features/auth/AuthContext'
import { AppRoutes } from '@/routes/AppRoutes'

export default function App() {
  return (
    <ErreurPage>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
            <BanniereHorsLigne />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErreurPage>
  )
}
