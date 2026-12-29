interface LogoProps {
  /** Texte clair, pour les fonds sombres. */
  inverse?: boolean
}

export function Logo({ inverse = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-3">
      <img src="/favicon.svg" alt="" width={36} height={36} className="size-9" />
      <span
        className={`font-display text-xl font-bold ${inverse ? 'text-white' : 'text-brand-700'}`}
      >
        Triad
      </span>
    </span>
  )
}
