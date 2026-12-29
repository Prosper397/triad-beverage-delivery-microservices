import { PackageMinus, ShoppingBasket, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { ProduitImage } from '@/components/produits/ProduitImage'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { FormAlert } from '@/components/ui/FormAlert'
import { ConfirmDialog } from '@/components/ui/Modal'
import { Montant } from '@/components/ui/Montant'
import { Stepper } from '@/components/ui/Stepper'
import type { LignePanier } from '@/types'
import { formatFcfa } from '@/utils/format'

import { lignesEnTrop } from '../hooks/useStockDepot'

interface PanierCardProps {
  lignes: LignePanier[]
  total: number
  onChange: (produitId: number, delta: number) => void
  onVider: () => void
  /** Stock du dépôt choisi ; null s'il est inconnu. */
  disponible: (produitId: number) => number | null
}

export function PanierCard({ lignes, total, onChange, onVider, disponible }: PanierCardProps) {
  const [confirmation, setConfirmation] = useState(false)
  const enTrop = lignesEnTrop(lignes, disponible)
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
                  {enTrop.some(({ produitId }) => produitId === produit.id) ? (
                    <p className="text-xs font-semibold text-danger">
                      {disponible(produit.id)
                        ? `Seulement ${disponible(produit.id)} en stock`
                        : 'En rupture dans ce dépôt'}
                    </p>
                  ) : null}
                </div>
                <Stepper
                  nom={`${produit.nom} (panier)`}
                  quantite={quantite}
                  onChange={(delta) => onChange(produit.id, delta)}
                  max={disponible(produit.id)}
                />
              </li>
            ))}
          </ul>
          {enTrop.length > 0 ? (
            <FormAlert variant="error">
              <p>Votre panier dépasse le stock du point de dépôt choisi.</p>
              <Button
                variant="secondary"
                size="sm"
                icon={PackageMinus}
                onClick={() => {
                  for (const { produitId, surplus } of enTrop) onChange(produitId, -surplus)
                }}
                className="mt-2"
              >
                Ajuster au stock
              </Button>
            </FormAlert>
          ) : null}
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
