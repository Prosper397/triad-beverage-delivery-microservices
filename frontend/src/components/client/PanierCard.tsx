import { ShoppingBasket, Trash2 } from 'lucide-react'
import { useState } from 'react'

import type { Produit } from '../../api/client'
import { formatFcfa } from '../../utils/format'
import { ProduitImage } from '../ProduitImage'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { ConfirmDialog } from '../ui/Modal'
import { Stepper } from '../ui/Stepper'
import { Montant } from '../ui/Montant'

export interface LignePanier {
  produit: Produit
  quantite: number
  sousTotal: number
}

interface PanierCardProps {
  lignes: LignePanier[]
  total: number
  onChange: (produitId: number, delta: number) => void
  onVider: () => void
}

export function PanierCard({ lignes, total, onChange, onVider }: PanierCardProps) {
  const [confirmation, setConfirmation] = useState(false)
  const articles = lignes.reduce((somme, ligne) => somme + ligne.quantite, 0)

  return (
    <Card id="panier">
      <CardHeader
        icon={ShoppingBasket}
        title="Mon panier"
        action={
          articles > 0 ? (
            <Badge tone="accent">
              {articles} article{articles > 1 ? 's' : ''}
            </Badge>
          ) : null
        }
      />
      {lignes.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title="Votre panier est vide"
          action={
            <Button
              variant="secondary"
              onClick={() => document.getElementById('catalogue')?.scrollIntoView()}
            >
              Voir les boissons
            </Button>
          }
        >
          Ajoutez des boissons depuis le catalogue avec le bouton +.
        </EmptyState>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-line">
            {lignes.map(({ produit, quantite, sousTotal }) => (
              <li key={produit.id} className="flex animate-fade items-center gap-3 py-3">
                <ProduitImage
                  decorative
                  nom={produit.nom}
                  imageUrl={produit.image_url}
                  className="w-14 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug text-slate-900">{produit.nom}</p>
                  <p className="text-sm text-slate-600">{formatFcfa(sousTotal)}</p>
                </div>
                <Stepper
                  nom={`${produit.nom} du panier`}
                  quantite={quantite}
                  onChange={(delta) => onChange(produit.id, delta)}
                />
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-surface px-4 py-3">
            <span className="text-sm font-medium text-slate-700">Total</span>
            <strong>
            <Montant valeur={total} className="text-2xl text-slate-900" />
          </strong>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={() => setConfirmation(true)}
            className="mt-2"
          >
            Vider le panier
          </Button>
        </>
      )}
      {confirmation ? (
        <ConfirmDialog
          title="Vider le panier ?"
          message="Toutes les boissons sélectionnées seront retirées."
          confirmLabel="Vider"
          onCancel={() => setConfirmation(false)}
          onConfirm={() => {
            onVider()
            setConfirmation(false)
          }}
        />
      ) : null}
    </Card>
  )
}
