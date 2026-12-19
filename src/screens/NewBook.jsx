import { useState } from 'react'
import { createBook } from '../db'
import { reportError } from '../autosave'
import { COVER_COLORS, PAPERS, PAPER_KEYS } from '../theme'

export default function NewBook({ shelfId, onCancel, onCreated }) {
  const [title, setTitle] = useState('')
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0])
  const [paper, setPaper] = useState('beige')
  const [busy, setBusy] = useState(false)

  // "Start writing" is always enabled: empty fields fall back to defaults.
  async function start() {
    if (busy) return
    setBusy(true)
    try {
      const book = await createBook({ title, coverColor, paper, shelfId }) // always onto this shelf
      onCreated(book.id)
    } catch (e) {
      reportError(e)
      setBusy(false)
    }
  }

  return (
    <main className="screen form-screen">
      <header className="bar">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <h1>New book</h1>
        <span />
      </header>

      <label className="field">
        <span>Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled" dir="auto" maxLength={120} />
      </label>

      <div className="field">
        <span>Cover color</span>
        <div className="row">
          {COVER_COLORS.map((c) => (
            <button key={c} type="button" className={`swatch big ${coverColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setCoverColor(c)} title={c} />
          ))}
        </div>
      </div>

      <div className="field">
        <span>Paper</span>
        <div className="row">
          {PAPER_KEYS.map((k) => (
            <button key={k} type="button" className={`chip paper-chip ${paper === k ? 'on' : ''}`} onClick={() => setPaper(k)}>
              <i style={{ background: PAPERS[k].css ?? PAPERS[k].bg }} />
              {PAPERS[k].label}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky-actions">
        <button type="button" className="btn primary wide" onClick={start} disabled={busy}>Start writing</button>
      </div>
    </main>
  )
}
