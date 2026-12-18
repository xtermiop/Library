import { useEffect, useState } from 'react'
import { db } from '../db'
import { PAPERS } from '../theme'
import { textCss } from '../components/TextStyle'

// Pick black or cream text for a cover color.
function onColor(hex) {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? '#3B3329' : '#F3EDE3'
}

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
    const t2 = setTimeout(onDone, 1900)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [book])

  if (!book) return null
  const paper = PAPERS[book.paper]

  return (
    <main className="screen opening-screen">
      <div className="stage">
        <div className="title-page" style={{ background: paper.css ?? paper.bg, color: paper.ink }}>
          <h2 dir="auto" style={textCss(book.titleStyle, paper.ink)}>{book.title}</h2>
          <small>Draft 1</small>
        </div>
        <div className={`cover ${lifted ? 'lifted' : ''}`} style={{ background: book.coverColor }}>
          <h2 dir="auto" style={textCss(book.titleStyle, onColor(book.coverColor))}>{book.title}</h2>
        </div>
      </div>
      <div className="opening-actions">
        <button type="button" className="btn ghost" onClick={onSettings}>Book settings</button>
        <button type="button" className="btn ghost" onClick={onDone}>Skip</button>
      </div>
    </main>
  )
}
