import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

import { FormAlert } from '../FormAlert'
import { Button, IconButton } from './Button'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  size?: 'sm' | 'lg'
}

/**
 * Fenêtre modale fondée sur <dialog> : focus piégé, touche Échap et retour du
 * focus sont gérés par le navigateur. À monter seulement quand elle est ouverte.
 */
export function Modal({ title, onClose, children, size = 'lg' }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // useLayoutEffect : close() doit précéder le retrait du DOM pour rendre le focus.
  useLayoutEffect(() => {
    const noeud = dialog.current
    noeud?.showModal()
    return () => noeud?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] animate-modal overflow-y-auto rounded-2xl border border-line bg-card shadow-overlay ${
        size === 'sm' ? 'max-w-md' : 'max-w-2xl'
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          <IconButton icon={X} label="Fermer" onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>
  )
}

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busy = false,
  error = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <p className="text-sm leading-relaxed text-slate-700">{message}</p>
      {error ? (
        <div className="mt-4">
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuler
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
