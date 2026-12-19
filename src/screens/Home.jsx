import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, importBookFile, patchSettings, isQuotaError, ensureDefaultShelf, createChecklist } from '../db'
import ProgressBar, { progressOf } from '../components/ProgressBar'
import { reportError } from '../autosave'

const REMIND_AFTER_MS = 14 * 24 * 60 * 60 * 1000
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000
const THEME_ORDER = ['system', 'light', 'dark']
const THEME_LABELS = { system: 'System', light: 'Light', dark: 'Dark' }

// Home: the shelf (a container of books). One shelf is shown for now.
export default function Home({ onOpenShelf, onOpenChecklist }) {
  const shelves = useLiveQuery(() => db.shelves.orderBy('position').toArray(), [])
  const books = useLiveQuery(() => db.books.toArray(), [])
  const lists = useLiveQuery(() => db.checklists.orderBy('position').toArray(), [])
  const allItems = useLiveQuery(() => db.checklistItems.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('main'), [])
  const [importError, setImportError] = useState(false)
  const fileRef = useRef(null)

  if (!shelves || !books || !lists || !allItems) return null

  // Backup reminder "every so often": a book changed since its last export, and 2+ weeks have passed.
  const now = Date.now()
  const needsBackup = books.some((b) => b.updatedAt > (b.lastExportAt || 0) && now - (b.lastExportAt || b.createdAt) > REMIND_AFTER_MS)
  const showReminder = needsBackup && now > (settings?.remindSnoozedUntil || 0)
  const currentTheme = THEME_ORDER.includes(settings?.theme) ? settings.theme : 'system'
  const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(currentTheme) + 1) % THEME_ORDER.length]
  const shelf = shelves[0]

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImportError(false)
    try {
      await importBookFile(file, (shelf || (await ensureDefaultShelf())).id) // lands on the shelf
    } catch (err) {
      if (isQuotaError(err)) reportError(err)
      else setImportError(true)
    }
  }

  async function newChecklist() {
    try { onOpenChecklist((await createChecklist()).id) } catch (e) { reportError(e) }
  }

  const count = shelf ? books.filter((b) => b.shelfId === shelf.id).length : 0

  return (
    <main className="screen home-screen">
      <header className="shelf-head">
        <h1>My Library</h1>
        <div className="shelf-actions">
          <button type="button" className="btn ghost" onClick={() => patchSettings({ theme: nextTheme })}>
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

      <section className="home-section" aria-labelledby="books-h">
        <h2 id="books-h" className="section-title">Books</h2>
        {shelf && (
          <button type="button" className="shelf-card" onClick={() => onOpenShelf(shelf.id)}>
            <span className="shelf-card-name">{shelf.name}</span>
            <span className="shelf-card-count">{count} {count === 1 ? 'book' : 'books'}</span>
          </button>
        )}
      </section>

      <section className="home-section" aria-labelledby="lists-h">
        <h2 id="lists-h" className="section-title">Checklists</h2>
        <ul className="ck-home-list">
          {lists.map((l) => {
            const { done, total, pct } = progressOf(allItems.filter((i) => i.checklistId === l.id))
            return (
              <li key={l.id}>
                <button type="button" className="ck-home-card" onClick={() => onOpenChecklist(l.id)}>
                  <span className="ck-home-top">
                    <span className="ck-home-title" dir="auto">{l.title.trim() || 'Untitled checklist'}</span>
                    <span className="ck-home-pct">{pct}%</span>
                  </span>
                  <ProgressBar pct={pct} small label={`${done} of ${total} done`} />
                </button>
              </li>
            )
          })}
        </ul>
        <button type="button" className="btn wide new-checklist" onClick={newChecklist}>+ New checklist</button>
      </section>
    </main>
  )
}
