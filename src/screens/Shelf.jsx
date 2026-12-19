import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

// One shelf, opened: its books in a row, with a "+ New book" slot at the end.
// Two-tap open: the first tap selects (lifts) a book, the second tap on the same book opens it.
export default function Shelf({ shelfId, onBack, onNew, onOpen }) {
  const shelf = useLiveQuery(() => db.shelves.get(shelfId), [shelfId])
  const books = useLiveQuery(() => db.books.where('shelfId').equals(shelfId).sortBy('createdAt'), [shelfId])
  const [selectedId, setSelectedId] = useState(null)
  const rowRef = useRef(null)

  // Keyboard: arrows move the selection, Enter opens it. Listens on the document so it works
  // even when no book button has focus yet.
  useEffect(() => {
    if (!books) return
    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target
      if (t.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return
      const bookId = t.dataset?.bookId
      if (e.key === 'Escape') { setSelectedId(null); return }
      if (e.key === 'Enter') {
        const id = bookId || (t === document.body ? selectedId : null)
        if (id) { e.preventDefault(); onOpen(id) } // Enter opens straight away, no second tap
        return
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && books.length) {
        e.preventDefault()
        const i = books.findIndex((b) => b.id === (bookId || selectedId))
        const step = e.key === 'ArrowRight' ? 1 : -1
        const next = i === -1 ? (step === 1 ? 0 : books.length - 1) : Math.min(books.length - 1, Math.max(0, i + step))
        setSelectedId(books[next].id)
        rowRef.current?.querySelector(`[data-book-id="${books[next].id}"]`)?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [books, selectedId, onOpen])

  if (!books || !shelf) return null

  function tapBook(e, id) {
    e.stopPropagation() // not "empty shelf space"
    if (selectedId === id) onOpen(id)
    else setSelectedId(id)
  }

  return (
    <main className="screen shelf-screen">
      <header className="bar">
        <button type="button" className="btn ghost" onClick={onBack}>← Library</button>
        <h1>{shelf.name}</h1>
        <span />
      </header>

      {/* Tapping the empty part of the shelf clears the selection. */}
      <div className="shelf-stage" onClick={() => setSelectedId(null)}>
        <div className="shelf-row" ref={rowRef}>
          {books.map((b) => (
            <button
              key={b.id}
              type="button"
              data-book-id={b.id}
              className={`slot with-book ${selectedId === b.id ? 'selected' : ''}`}
              aria-pressed={selectedId === b.id}
              aria-label={`${b.cover.title}. ${selectedId === b.id ? 'Tap again to open.' : 'Tap to select.'}`}
              onClick={(e) => tapBook(e, b.id)}
            >
              <span className="slot-label">
                <i className="dot" style={{ background: b.cover.colour }} />
                {b.cover.title}
              </span>
            </button>
          ))}
          {/* Always the last slot; it adds a book to THIS shelf and never creates a shelf. */}
          <button type="button" className="slot empty" onClick={(e) => { e.stopPropagation(); onNew() }}>
            <span className="slot-label">+ New book</span>
          </button>
        </div>
      </div>
    </main>
  )
}
