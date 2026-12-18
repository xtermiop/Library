import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, importBookFile, patchSettings, isQuotaError } from '../db'
import { reportError } from '../autosave'

const REMIND_AFTER_MS = 14 * 24 * 60 * 60 * 1000
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000
const THEME_ORDER = ['system', 'light', 'dark']
const THEME_LABELS = { system: 'System', light: 'Light', dark: 'Dark' }

export default function Shelf({ onNew, onOpen }) {
  const books = useLiveQuery(() => db.books.orderBy('createdAt').toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('main'), [])
  const [importError, setImportError] = useState(false)
  const fileRef = useRef(null)

  if (!books) return null

  // Backup reminder "every so often": a book changed since its last export, and 2+ weeks have passed.
  const now = Date.now()
  const needsBackup = books.some((b) => b.updatedAt > (b.lastExportAt || 0) && now - (b.lastExportAt || b.createdAt) > REMIND_AFTER_MS)
  const showReminder = needsBackup && now > (settings?.remindSnoozedUntil || 0)
  const currentTheme = THEME_ORDER.includes(settings?.theme) ? settings.theme : 'system'
  const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(currentTheme) + 1) % THEME_ORDER.length]

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImportError(false)
    try {
      await importBookFile(file) // the live query adds it to the shelf
    } catch (err) {
      if (isQuotaError(err)) reportError(err)
      else setImportError(true)
    }
  }

  return (
    <main className="screen shelf-screen">
      <header className="shelf-head">
        <h1>My Library</h1>
        <div className="shelf-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => patchSettings({ theme: nextTheme })}
          >
            Theme: {THEME_LABELS[currentTheme]}
          </button>
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>Import book</button>
        </div>
        <input ref={fileRef} type="file" accept=".book" hidden onChange={onFile} />
      </header>

      {showReminder && (
        <div className="banner">
          <span>It's been a while since your last backup. Export a book from its settings to keep a copy.</span>
          <button type="button" className="btn ghost" onClick={() => patchSettings({ remindSnoozedUntil: now + SNOOZE_MS })}>Later</button>
        </div>
      )}

      {importError && (
        <div className="banner error" role="alert">
          <span>That file could not be read.</span>
          <button type="button" className="btn ghost" onClick={() => setImportError(false)}>OK</button>
        </div>
      )}

      <div className="shelf-grid">
        {books.map((b) => (
          <button key={b.id} type="button" className="slot with-book" onClick={() => onOpen(b.id)}>
            <span className="slot-label">
              <i className="dot" style={{ background: b.coverColor }} />
              {b.title}
            </span>
          </button>
        ))}
        {/* The "+ New book" slot always ends the shelf; with no books it is the empty shelf. */}
        <button type="button" className="slot empty" onClick={onNew}>
          <span className="slot-label">+ New book</span>
        </button>
      </div>
    </main>
  )
}
