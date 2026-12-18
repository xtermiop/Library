import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchBook, patchSettings, deleteBook, duplicateBook, exportBook } from '../db'
import { reportError } from '../autosave'
import { COVER_COLORS, PAPERS, PAPER_KEYS, PAGE_TYPES, LANGUAGES } from '../theme'
import TextStyleEditor, { textCss } from '../components/TextStyle'
import { Dialog } from '../components/Dialog'

export default function Settings({ bookId, onBack, onDeleted, onDuplicated }) {
  const [book, setBook] = useState(null)
  const [dialog, setDialog] = useState(null) // 'export' | 'delete'
  const [typed, setTyped] = useState('')
  const settings = useLiveQuery(() => db.settings.get('main'), [])

  useEffect(() => {
    db.books.get(bookId).then((b) => (b ? setBook(b) : onDeleted()))
  }, [bookId])

  if (!book || !settings) return null

  // Every change applies to the whole book right away.
  async function change(patch) {
    setBook((b) => ({ ...b, ...patch }))
    try { await patchBook(book.id, patch) } catch (e) { reportError(e) }
  }

  function setLanguage(language) {
    // Arabic turns RTL on by default; the toggle can still be changed afterwards.
    change(language === 'ar' ? { language, direction: 'rtl' } : { language })
  }

  async function doExport() {
    try {
      await exportBook(book.id)
      setDialog(null)
    } catch (e) {
      reportError(e)
    }
  }

  async function doDuplicate() {
    try { await duplicateBook(book.id); onDuplicated() } catch (e) { reportError(e) }
  }

  async function doDelete() {
    try { await deleteBook(book.id); onDeleted() } catch (e) { reportError(e) }
  }

  const paper = PAPERS[book.paper]

  return (
    <main className="screen form-screen">
      <header className="bar">
        <button type="button" className="btn ghost" onClick={onBack}>Back</button>
        <h1>Book settings</h1>
        <span />
      </header>

      <label className="field">
        <span>Title</span>
        <input value={book.title} dir="auto" maxLength={120} onChange={(e) => change({ title: e.target.value })} onBlur={() => !book.title.trim() && change({ title: 'Untitled' })} />
      </label>

      <div className="field">
        <span>Title and cover text</span>
        <TextStyleEditor value={book.titleStyle} onChange={(titleStyle) => change({ titleStyle })} />
        <div className="preview" style={{ background: book.coverColor }}>
          <span dir="auto" style={textCss(book.titleStyle, '#F3EDE3')}>{book.title}</span>
        </div>
      </div>

      <div className="field">
        <span>Cover color</span>
        <div className="row">
          {COVER_COLORS.map((c) => (
            <button key={c} type="button" className={`swatch big ${book.coverColor === c ? 'on' : ''}`} style={{ background: c }} onClick={() => change({ coverColor: c })} title={c} />
          ))}
        </div>
      </div>

      <div className="field">
        <span>Paper <small>(applies to every page)</small></span>
        <div className="row">
          {PAPER_KEYS.map((k) => (
            <button key={k} type="button" className={`chip paper-chip ${book.paper === k ? 'on' : ''}`} onClick={() => change({ paper: k })}>
              <i style={{ background: PAPERS[k].css ?? PAPERS[k].bg }} />
              {PAPERS[k].label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Page type <small>(guidelines are toggled from the toolbar)</small></span>
        <div className="row">
          {Object.entries(PAGE_TYPES).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${book.pageType === k ? 'on' : ''}`} onClick={() => change({ pageType: k })}>{label}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Language</span>
        <div className="row">
          {Object.entries(LANGUAGES).map(([k, label]) => (
            <button key={k} type="button" className={`chip ${book.language === k ? 'on' : ''}`} onClick={() => setLanguage(k)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Text direction</span>
        <div className="row">
          <button type="button" className={`chip ${book.direction === 'ltr' ? 'on' : ''}`} onClick={() => change({ direction: 'ltr' })}>Left to right</button>
          <button type="button" className={`chip ${book.direction === 'rtl' ? 'on' : ''}`} onClick={() => change({ direction: 'rtl' })}>Right to left</button>
        </div>
      </div>

      <div className="field">
        <span>Default font and size <small>(new text; change any part in the page ribbon)</small></span>
        <TextStyleEditor compact value={book.textStyle} onChange={(textStyle) => change({ textStyle })} />
        <div className="preview" style={{ background: paper.css ?? paper.bg }}>
          <span dir="auto" style={textCss(book.textStyle, paper.ink)}>The quick brown fox · الخط العربي</span>
        </div>
      </div>

      <div className="field">
        <span>Shelf style <small>(whole library)</small></span>
        <div className="row">
          <button type="button" className={`chip ${settings.shelfStyle === 'book' ? 'on' : ''}`} onClick={() => patchSettings({ shelfStyle: 'book' })}>Book shelf</button>
        </div>
      </div>

      <div className="field">
        <span>Backup and management</span>
        <div className="row">
          <button type="button" className="btn" onClick={() => setDialog('export')}>Export book</button>
          <button type="button" className="btn" onClick={doDuplicate}>Duplicate book</button>
          <button type="button" className="btn danger" onClick={() => { setTyped(''); setDialog('delete') }}>Delete book</button>
        </div>
      </div>

      {dialog === 'export' && (
        <Dialog title="Export book" confirmLabel="Export .book file" onConfirm={doExport} onCancel={() => setDialog(null)}>
          <p>This saves “{book.title}” as a .book file you can store or move, and import again from the shelf.</p>
          <p><strong>The file is not encrypted.</strong> Anyone who has it can read your writing.</p>
        </Dialog>
      )}
      {dialog === 'delete' && (
        <Dialog
          title="Delete this book?"
          confirmLabel="Delete forever"
          danger
          disabled={typed !== book.title}
          onConfirm={doDelete}
          onCancel={() => setDialog(null)}
        >
          <p>All of its pages will be removed. Nothing can be recovered. Type the book title to confirm:</p>
          <p><strong dir="auto">{book.title}</strong></p>
          <input value={typed} dir="auto" onChange={(e) => setTyped(e.target.value)} autoFocus />
        </Dialog>
      )}
    </main>
  )
}
