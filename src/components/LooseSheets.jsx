import { PAPERS } from '../theme'

// A loose-sheets book on the shelf: a plain stack of four sheets in the book's paper colour,
// filling the same box as a hardcover. The title sits centred on the top sheet. CSS only.
export default function LooseSheets({ book, titleStyle }) {
  const paper = PAPERS[book.paper] ?? PAPERS.beige
  const sheet = paper.css ?? paper.bg
  return (
    <span className="loose-stack" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={`loose-sheet s${i}`} style={{ background: sheet }}>
          {i === 3 && <span className="loose-title" dir="auto" style={titleStyle}>{book.cover.title}</span>}
        </i>
      ))}
    </span>
  )
}
