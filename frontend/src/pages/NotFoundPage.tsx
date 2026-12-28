import { Compass } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <title>Page introuvable — Triad</title>
      <h1 className="sr-only">Page introuvable</h1>
      <Card className="w-full max-w-md">
        <EmptyState
          icon={Compass}
          title="Page introuvable"
          action={<Button onClick={() => navigate('/')}>Retour à l’accueil</Button>}
        >
          Cette adresse ne correspond à aucun écran de l’application.
        </EmptyState>
      </Card>
    </main>
  )
}
