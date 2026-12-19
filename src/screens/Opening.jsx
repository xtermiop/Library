import { useEffect, useState } from 'react'
import { db } from '../db'
import { PAPERS } from '../theme'
import { CoverContent, TitlePageContent } from '../components/BookFaces'
import SpiralCoil from '../components/SpiralCoil'
import { bindingOf, ringStyleOf, ringColourOf } from '../binding'


// The cover lifts to reveal the title page on the right, then the writing screen opens.
export default function Opening({ bookId, onDone, onSettings, onShelf }) {
  const [book, setBook] = useState(null)
  const [lifted, setLifted] = useState(false)

  useEffect(() => {
    db.books.get(bookId).then((b) => (b ? setBook(b) : onShelf()))
  }, [bookId])

  useEffect(() => {
    if (!book) return
    const t1 = setTimeout(() => setLifted(true), 500)
    // Loose sheets have no cover to lift, so they go straight to the writing screen.
    const t2 = setTimeout(onDone, bindingOf(book) === 'loose' ? 1100 : 1900)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [book])

  if (!book) return null
  const paper = PAPERS[book.paper]

  return (
    <main className="screen opening-screen">
      <div className="stage">
        <div className="title-page" style={{ background: paper.css ?? paper.bg, color: paper.ink }}>
          <TitlePageContent titlePage={book.titlePage} textStyle={book.textStyle} />
        </div>
        {bindingOf(book) !== 'loose' && (
        <div className={`cover ${lifted ? 'lifted' : ''}`} style={{ background: book.cover.colour }}>
          <CoverContent cover={book.cover} />
          {bindingOf(book) === 'spiral' && (
            <SpiralCoil className="cover-coil" holes={14} ringStyle={ringStyleOf(book)} ringColour={ringColourOf(book)} />
          )}
        </div>
        )}
      </div>
      <div className="opening-actions">
        <button type="button" className="btn ghost" onClick={onSettings}>Book settings</button>
        <button type="button" className="btn ghost" onClick={onDone}>Skip</button>
      </div>
    </main>
  )
}
