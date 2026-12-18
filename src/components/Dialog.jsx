import { useSyncExternalStore } from 'react'
import { saveStatus } from '../autosave'

// Modal used for every confirmation and for the export screen.
export function Dialog({ title, children, confirmLabel, danger, disabled, onConfirm, onCancel, cancelLabel = 'Cancel' }) {
  return (
    <div className="scrim" onPointerUp={(e) => e.stopPropagation()}>
      <div className="dialog" role="dialog" aria-modal="true">
        <h2>{title}</h2>
        <div className="dialog-body">{children}</div>
        <div className="dialog-actions">
          <button type="button" className="btn ghost" onClick={onCancel}>{cancelLabel}</button>
          {onConfirm && (
            <button type="button" className={`btn ${danger ? 'danger' : ''}`} disabled={disabled} onClick={onConfirm}>
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Save failed / storage full. Writing is never blocked silently.
export function SaveNotice() {
  const { status } = useSyncExternalStore(saveStatus.subscribe, saveStatus.getSnapshot)
  if (status === 'ok') return null
  return (
    <div className="notice" role="status">
      {status === 'full'
        ? 'Storage is full. Your writing is still on screen. Export your books, then remove old ones to free space.'
        : "Couldn't save just now. Your writing is still on screen and will retry."}
    </div>
  )
}
