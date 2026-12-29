import { formatNombre } from '../../utils/format'

/** Montant mis en valeur : le chiffre domine, « FCFA » reste discret. */
export function Montant({ valeur, className = '' }: { valeur: number; className?: string }) {
  return (
    <span className={`chiffre whitespace-nowrap ${className}`}>
      {formatNombre(valeur)}
      <span className="ml-1 font-sans text-xs font-semibold tracking-normal">FCFA</span>
    </span>
  )
}
