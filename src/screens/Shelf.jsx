import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { textCss } from '../components/TextStyle'
import { onColor } from '../components/BookFaces'
import SpiralCoil from '../components/SpiralCoil'
import LooseSheets from '../components/LooseSheets'
import { PAPERS } from '../theme'
import { bindingOf, ringStyleOf, ringColourOf } from '../binding'

// One shelf, opened: each book drawn as an upright front cover, with a "+ New book" slot at the end.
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
          {books.map((b) => {
            const isSelected = selectedId === b.id
            // Cover title uses the cover text style; sized down to fit a 150 px cover, and centred.
            const loose = bindingOf(b) === 'loose'
            const titleStyle = { ...textCss(b.cover.textStyle, onColor(b.cover.colour)), textAlign: 'center' }
            titleStyle.fontSize = `min(calc(${titleStyle.fontSize} * 0.5), 30px)`
            // Loose sheets: the same cover text style, in the paper's ink, centred on the top sheet.
            const paperInk = (PAPERS[b.paper] ?? PAPERS.beige).ink
            const looseTitleStyle = { ...textCss(b.cover.textStyle, paperInk), textAlign: 'center', fontSize: titleStyle.fontSize }
            return (
              <button
                key={b.id}
                type="button"
                data-book-id={b.id}
                className={`shelf-book ${loose ? 'loose' : ''} ${bindingOf(b) === 'spiral' && ringStyleOf(b) === 'double' ? 'ring-double' : ''} ${isSelected ? 'selected' : ''}`}
                style={loose ? undefined : { backgroundColor: b.cover.colour }}
                aria-pressed={isSelected}
                aria-label={`${b.cover.title}. ${isSelected ? 'Tap again to open.' : 'Tap to select.'}`}
                onClick={(e) => tapBook(e, b.id)}
              >
                {loose ? (
                  <LooseSheets book={b} titleStyle={looseTitleStyle} />
                ) : (
                  <>
                    {bindingOf(b) === 'spiral' && (
                      <SpiralCoil className="shelf-coil" holes={10} ringStyle={ringStyleOf(b)} ringColour={ringColourOf(b)} />
                    )}
                    <span className="shelf-book-title" dir="auto" style={titleStyle}>{b.cover.title}</span>
                  </>
                )}
              </button>
            )
          })}
          {/* Always the last slot; it adds a book to THIS shelf and never creates a shelf. */}
          <button type="button" className="shelf-new" onClick={(e) => { e.stopPropagation(); onNew() }}>
            + New book
          </button>
        </div>
        <div className="shelf-board" aria-hidden="true" />
      </div>
    </main>
  )
}
