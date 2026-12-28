import { useState, type FormEvent } from 'react'

import { getErrorMessage } from '../../api/errors'
import { managerApiRoutes, type DepotGestion } from '../../api/manager'
import { FormAlert } from '../FormAlert'
import { OsmMap } from '../maps/OsmMap'
import { RechercheAdresse } from '../maps/RechercheAdresse'
import { Button } from '../ui/Button'
import { Input } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface DepotModalProps {
  /** Dépôt à modifier ; `null` pour une création. */
  depot: DepotGestion | null
  onClose: () => void
  onSaved: (message: string) => void
}

/** Nombre compris entre -max et max, ou null si la saisie est invalide. */
function lireCoordonnee(texte: string, max: number): number | null {
  const valeur = Number(texte.replace(',', '.'))
  return texte.trim() !== '' && Number.isFinite(valeur) && Math.abs(valeur) <= max ? valeur : null
}

export function DepotModal({ depot, onClose, onSaved }: DepotModalProps) {
  const [nom, setNom] = useState(depot?.nom ?? '')
  const [adresse, setAdresse] = useState(depot?.adresse ?? '')
  const [latitude, setLatitude] = useState(depot ? String(depot.latitude) : '')
  const [longitude, setLongitude] = useState(depot ? String(depot.longitude) : '')
  const [soumis, setSoumis] = useState(false)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const lat = lireCoordonnee(latitude, 90)
  const lng = lireCoordonnee(longitude, 180)

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSoumis(true)
    if (!nom.trim() || lat === null || lng === null) return
    setBusy(true)
    setErreur(null)
    const payload = {
      nom: nom.trim(),
      adresse: adresse.trim() || null,
      latitude: lat,
      longitude: lng,
    }
    try {
      if (depot) await managerApiRoutes.modifierDepot(depot.id, payload)
      else await managerApiRoutes.creerDepot(payload)
      onSaved(depot ? `« ${payload.nom} » mis à jour` : `« ${payload.nom} » ajouté`)
    } catch (caught) {
      setErreur(getErrorMessage(caught, 'Enregistrement impossible.'))
      setBusy(false)
    }
  }

  return (
    <Modal title={depot ? 'Modifier le dépôt' : 'Ajouter un dépôt'} onClose={onClose}>
      <form noValidate onSubmit={enregistrer} className="space-y-4">
        <Input
          label="Nom"
          maxLength={120}
          value={nom}
          onChange={(event) => setNom(event.target.value)}
          placeholder="Point de dépôt Lomé Centre"
          error={soumis && !nom.trim() ? 'Le nom est obligatoire.' : null}
        />
        <Input
          label="Adresse"
          maxLength={255}
          value={adresse}
          onChange={(event) => setAdresse(event.target.value)}
          placeholder="Boulevard du 13 Janvier, Lomé"
        />
        <p className="text-sm text-slate-700">
          Recherchez l’adresse ci-dessous : la position sur la carte se remplit toute seule.
        </p>
        <RechercheAdresse
          geocode={managerApiRoutes.geocode}
          onResultat={(resultat) => {
            if (!resultat) return
            setLatitude(resultat.lat.toFixed(6))
            setLongitude(resultat.lon.toFixed(6))
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Latitude"
            inputMode="decimal"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            placeholder="6.131900"
            error={soumis && lat === null ? 'Recherchez une adresse, ou saisissez un nombre entre -90 et 90.' : null}
          />
          <Input
            label="Longitude"
            inputMode="decimal"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            placeholder="1.222800"
            error={soumis && lng === null ? 'Recherchez une adresse, ou saisissez un nombre entre -180 et 180.' : null}
          />
        </div>
        {lat !== null && lng !== null ? (
          <OsmMap
            markers={[{ id: 'depot', position: { lat, lng }, title: nom || 'Nouveau dépôt' }]}
            center={{ lat, lng }}
            zoom={15}
            heightClassName="h-48"
          />
        ) : (
          <p className="text-sm text-slate-600">
            La carte s’affichera dès que la position sera connue.
          </p>
        )}
        {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button type="submit" loading={busy}>
            {depot ? 'Enregistrer' : 'Ajouter le dépôt'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
