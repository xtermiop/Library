import { useState } from 'react'
import { createBook } from '../db'
import { reportError } from '../autosave'
import { COVER_COLORS, PAPERS, PAPER_KEYS, BINDINGS, RING_STYLES, RING_COLOURS } from '../theme'

export default function NewBook({ shelfId, onCancel, onCreated }) {
  const [title, setTitle] = useState('')
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0])
  const [paper, setPaper] = useState('beige')
  const [binding, setBinding] = useState('hardcover')
  const [ringStyle, setRingStyle] = useState('single')
  const [ringColour, setRingColour] = useState('silver')
  const [busy, setBusy] = useState(false)

  // "Start writing" is always enabled: empty fields fall back to defaults.
  async function start() {
    if (busy) return
    setBusy(true)
    try {
      const book = await createBook({ title, coverColor, paper, shelfId, binding, ringStyle, ringColour }) // always onto this shelf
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

      {binding !== 'loose' && (
      <div className="field">
        <span>Cover color</span>
        <div className="row">
          {COVER_COLORS.map((c) => (
            <button key={c} type="button" className={`swatch big ${coverColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setCoverColor(c)} title={c} />
          ))}
        </div>
      </div>
      )}

      <div className="field">
        <span>Binding</span>
        <div className="row">
          {Object.entries(BINDINGS).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${binding === k ? 'on' : ''}`} onClick={() => setBinding(k)}>{label}</button>
          ))}
        </div>
      </div>

      {binding === 'spiral' && (
        <>
          <div className="field">
            <span>Ring style</span>
            <div className="row">
              {Object.entries(RING_STYLES).map(([k, label]) => (
                <button key={k} type="button" className={`chip ${ringStyle === k ? 'on' : ''}`} onClick={() => setRingStyle(k)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Ring colour</span>
            <div className="row">
              {Object.entries(RING_COLOURS).map(([k, c]) => (
                <button key={k} type="button" className={`chip ring-chip ${ringColour === k ? 'on' : ''}`} onClick={() => setRingColour(k)}>
                  <i style={{ background: c.css }} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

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
