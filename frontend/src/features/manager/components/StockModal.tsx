import { useState, type FormEvent } from 'react'

import { managerApiRoutes } from '@/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { Modal } from '@/components/ui/Modal'
import { useAction } from '@/hooks/useAction'
import type { StockGestion } from '@/types'

export type ModeStock = 'reapprovisionner' | 'corriger'

interface StockModalProps {
  stock: StockGestion
  mode: ModeStock
  onClose: () => void
  onSaved: (stock: StockGestion) => void
}

const MAX_AJOUT = 10_000
const MAX_STOCK = 1_000_000

/** Entier compris entre les bornes, ou null si la saisie est invalide. */
function lireEntier(texte: string, min: number, max: number): number | null {
  const valeur = Number(texte)
  return texte.trim() !== '' && Number.isInteger(valeur) && valeur >= min && valeur <= max
    ? valeur
    : null
}

/** Livraison reçue au dépôt, ou correction après un comptage. */
export function StockModal({ stock, mode, onClose, onSaved }: StockModalProps) {
  const ajout = mode === 'reapprovisionner'
  const [quantite, setQuantite] = useState(ajout ? '20' : String(stock.quantite))
  const [seuil, setSeuil] = useState(String(stock.seuil_alerte))
  const [soumis, setSoumis] = useState(false)
  const { enCours, erreur, executer } = useAction('Enregistrement impossible.')

  const nombre = ajout ? lireEntier(quantite, 1, MAX_AJOUT) : lireEntier(quantite, 0, MAX_STOCK)
  const alerte = lireEntier(seuil, 0, MAX_STOCK)

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSoumis(true)
    if (nombre === null || (!ajout && alerte === null)) return
    await executer(async () => {
      const { point_depot_id: depot, produit_id: produit } = stock
      onSaved(
        ajout
          ? await managerApiRoutes.reapprovisionner(depot, produit, nombre)
          : await managerApiRoutes.corrigerStock(depot, produit, {
              // Quantité inchangée : non envoyée, pour ne pas effacer une vente récente.
              quantite: nombre === stock.quantite ? undefined : nombre,
              seuil_alerte: alerte ?? undefined,
            }),
      )
    })
  }

  return (
    <Modal title={ajout ? 'Réapprovisionner' : 'Corriger le stock'} onClose={onClose} size="sm">
      <form noValidate onSubmit={enregistrer} className="space-y-4">
        <p className="text-sm text-slate-700">
          <strong>{stock.produit}</strong> · {stock.point_depot}
          <br />
          Actuellement : {stock.quantite} en stock.
        </p>
        <Input
          label={ajout ? 'Quantité à ajouter' : 'Quantité comptée'}
          inputMode="numeric"
          value={quantite}
          onChange={(event) => setQuantite(event.target.value)}
          error={
            soumis && nombre === null
              ? ajout
                ? 'Saisissez un nombre entier entre 1 et 10 000.'
                : 'Saisissez un nombre entier, 0 ou plus.'
              : null
          }
        />
        {ajout ? null : (
          <Input
            label="Seuil d’alerte"
            hint="Le produit est signalé quand il reste cette quantité ou moins."
            inputMode="numeric"
            value={seuil}
            onChange={(event) => setSeuil(event.target.value)}
            error={soumis && alerte === null ? 'Saisissez un nombre entier, 0 ou plus.' : null}
          />
        )}
        {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={enCours}>
            Annuler
          </Button>
          <Button type="submit" loading={enCours}>
            {ajout ? 'Ajouter au stock' : 'Enregistrer'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
