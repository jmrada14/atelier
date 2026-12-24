import { useEffect } from 'react'
import { X } from 'lucide-react'

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  isBusy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape' && !isBusy) onCancel()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, isBusy, onCancel])

  if (!open) return null

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onCancel()
      }}
    >
      <div className="modal confirm-dialog">
        <header className="modal-header">
          <h2 className="modal-title" id="confirm-dialog-title">
            {title}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </header>
        <p className="confirm-dialog__message">{message}</p>
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            onClick={onCancel}
            disabled={isBusy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${destructive ? 'btn-danger-solid' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
