import { ShieldAlert } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'

import { ROLE_HOME } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

export function UnauthorizedPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <title>Accès non autorisé — Triad</title>
      <h1 className="sr-only">Accès non autorisé</h1>
      <Card className="w-full max-w-md">
        <EmptyState
          icon={ShieldAlert}
          title="Accès non autorisé"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => navigate(ROLE_HOME[user.role])}>Mon espace</Button>
              <Button variant="secondary" onClick={signOut}>
                Se déconnecter
              </Button>
            </div>
          }
        >
          Cette page est réservée à un autre type de compte. Retournez dans votre espace.
        </EmptyState>
      </Card>
    </main>
  )
}
