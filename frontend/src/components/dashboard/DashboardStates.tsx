interface SkeletonProps {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`}
    />
  )
}

interface SectionErrorProps {
  message: string
  onRetry: () => void
}

export function SectionError({ message, onRetry }: SectionErrorProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
      <p>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-700 transition hover:bg-red-100"
      >
        Réessayer
      </button>
    </div>
  )
}

export function EmptyHint({ children }: { children: string }) {
  return <p className="py-6 text-center text-xs text-slate-400">{children}</p>
}
