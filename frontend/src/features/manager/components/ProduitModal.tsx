import { useId, useState, type FormEvent } from 'react'

import { managerApiRoutes } from '@/api'
import { ProduitImage } from '@/components/produits/ProduitImage'
import { TypeBadge } from '@/components/produits/TypeBoisson'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { Modal } from '@/components/ui/Modal'
import { Montant } from '@/components/ui/Montant'
import { useAction } from '@/hooks/useAction'
import type { Produit } from '@/types'

interface ProduitModalProps {
  /** Produit à modifier ; `null` pour une création. */
  produit: Produit | null
  types: string[]
  onClose: () => void
  onSaved: (message: string) => void
}

export function ProduitModal({ produit, types, onClose, onSaved }: ProduitModalProps) {
  const listeId = useId()
  const [nom, setNom] = useState(produit?.nom ?? '')
  const [type, setType] = useState(produit?.type ?? 'soda')
  const [prix, setPrix] = useState(produit ? String(produit.prix) : '')
  const [imageUrl, setImageUrl] = useState(produit?.image_url ?? '')
  const [soumis, setSoumis] = useState(false)
  const { enCours, erreur, executer } = useAction('Enregistrement impossible.')

  const montant = Number(prix.replace(',', '.'))
  const prixValide = prix.trim() !== '' && Number.isFinite(montant) && montant >= 0
  const erreurs = {
    nom: nom.trim() ? null : 'Le nom est obligatoire.',
    type: type.trim() ? null : 'Le type est obligatoire.',
    prix: prixValide ? null : 'Le prix doit être un nombre positif.',
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSoumis(true)
    if (erreurs.nom || erreurs.type || erreurs.prix) return
    const payload = {
      nom: nom.trim(),
      type: type.trim(),
      prix: montant,
      image_url: imageUrl.trim() || null,
    }
    await executer(async () => {
      if (produit) await managerApiRoutes.modifierProduit(produit.id, payload)
      else await managerApiRoutes.creerProduit(payload)
      onSaved(produit ? `« ${payload.nom} » mis à jour` : `« ${payload.nom} » ajouté au catalogue`)
    })
  }

  return (
    <Modal title={produit ? 'Modifier le produit' : 'Ajouter un produit'} onClose={onClose}>
      <form noValidate onSubmit={enregistrer} className="grid gap-6 sm:grid-cols-[1fr_12rem]">
        <div className="space-y-4">
          <Input
            label="Nom"
            maxLength={120}
            value={nom}
            onChange={(event) => setNom(event.target.value)}
            placeholder="Coca-Cola 33cl"
            error={soumis ? erreurs.nom : null}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Type"
              maxLength={60}
              list={listeId}
              value={type}
              onChange={(event) => setType(event.target.value)}
              error={soumis ? erreurs.type : null}
            />
            <datalist id={listeId}>
              {types.map((valeur) => (
                <option key={valeur}>{valeur}</option>
              ))}
            </datalist>
            <Input
              label="Prix (FCFA)"
              inputMode="decimal"
              value={prix}
              onChange={(event) => setPrix(event.target.value)}
              placeholder="400"
              error={soumis ? erreurs.prix : null}
            />
          </div>
          <Input
            label="Photo (facultatif)"
            maxLength={500}
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            placeholder="https://…"
            hint="Collez le lien de la photo. Laissez vide pour l’image habituelle."
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-slate-800">Aperçu</p>
          <div className="overflow-hidden rounded-2xl border border-line">
            <ProduitImage decorative nom={nom} imageUrl={imageUrl} className="w-full" />
            <div className="p-3">
              <TypeBadge type={type || 'Type'} />
              <p className="mt-2 break-words font-display text-base font-semibold tracking-tight text-slate-900">
                {nom || 'Nom du produit'}
              </p>
              <p>
                <Montant valeur={prixValide ? montant : 0} className="text-xl text-brand-700" />
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 sm:col-span-2">
          {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={enCours}>
              Annuler
            </Button>
            <Button type="submit" loading={enCours}>
              {produit ? 'Enregistrer' : 'Ajouter le produit'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
