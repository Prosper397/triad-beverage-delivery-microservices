import { Search } from 'lucide-react'
import { useState } from 'react'

import { IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { useAction } from '@/hooks/useAction'
import type { GeocodeResult } from '@/types'

interface RechercheAdresseProps {
  geocode: (q: string, options: { signal: AbortSignal }) => Promise<GeocodeResult>
  /** `null` au lancement d'une recherche : le résultat précédent est périmé. */
  onResultat: (adresse: GeocodeResult | null) => void
}

/** Recherche d'adresse (OpenStreetMap) : l'API renvoie le meilleur résultat. */
export function RechercheAdresse({ geocode, onResultat }: RechercheAdresseProps) {
  const [texte, setTexte] = useState('')
  const [trouvee, setTrouvee] = useState<string | null>(null)
  const { enCours, erreur, executer } = useAction('Recherche d’adresse impossible.')
  const [saisieVide, setSaisieVide] = useState(false)

  /** Une nouvelle recherche annule la précédente. */
  async function rechercher(): Promise<void> {
    const q = texte.trim()
    setSaisieVide(!q)
    if (!q) return
    setTrouvee(null)
    onResultat(null)
    await executer(async (signal) => {
      const resultat = await geocode(q, { signal })
      setTrouvee(resultat.display_name)
      onResultat(resultat)
    })
  }

  const message = saisieVide ? 'Saisissez une adresse à rechercher.' : erreur

  return (
    <div className="space-y-2">
      <Input
        label="Rechercher une adresse (facultatif)"
        type="text"
        value={texte}
        onChange={(event) => setTexte(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          void rechercher()
        }}
        placeholder="Ex. Tokoin, Lomé"
        hint={trouvee ? `Adresse trouvée : ${trouvee}` : undefined}
        trailing={
          <IconButton
            icon={Search}
            label="Rechercher l’adresse"
            loading={enCours}
            onClick={() => {
              void rechercher()
            }}
          />
        }
      />
      {message ? <FormAlert variant="error">{message}</FormAlert> : null}
    </div>
  )
}
