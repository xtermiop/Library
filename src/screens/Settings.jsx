import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchBook, patchSettings, deleteBook, duplicateBook, exportBook } from '../db'
import { reportError } from '../autosave'
import { COVER_COLORS, PAPERS, PAPER_KEYS, PAGE_TYPES, LANGUAGES, BINDINGS, RING_STYLES, RING_COLOURS } from '../theme'
import { bindingOf, ringStyleOf, ringColourOf } from '../binding'
import TextStyleEditor, { textCss } from '../components/TextStyle'
import { onColor } from '../components/BookFaces'
import { Dialog } from '../components/Dialog'
import { FADE_MODES, FADE_MAX_OPACITY, fadeModeOf, fadeOpacityOf } from '../fade'

// Toolbar fade: whole-library settings, stored in the settings record next to the theme.
function ToolbarSettings({ settings }) {
  const mode = fadeModeOf(settings)
  const [opacity, setOpacity] = useState(() => fadeOpacityOf(settings))
  const setMode = (fadeMode) => patchSettings({ fadeMode }).catch(reportError)
  const setVisible = (v) => {
    setOpacity(v)
    patchSettings({ fadeOpacity: v }).catch(reportError)
  }
  return (
    <section className="settings-group" aria-labelledby="toolbar-h">
      <h2 id="toolbar-h">Toolbar</h2>
      <div className="field">
        <span id="fade-label">Fade <small>(whole library)</small></span>
        <div className="row" role="radiogroup" aria-labelledby="fade-label">
          {Object.entries(FADE_MODES).map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={mode === k} className={`chip ${mode === k ? 'on' : ''}`} onClick={() => setMode(k)}>{label}</button>
          ))}
        </div>
        <p className="hint">The toolbar fades while you write. Tap the page or the toolbar to bring it back.</p>
      </div>
      {mode !== 'off' && (
        <label className="field">
          <span>Faded toolbar visibility <output>{opacity}%</output></span>
          <input type="range" min="0" max={FADE_MAX_OPACITY} step="1" value={opacity} onChange={(e) => setVisible(Number(e.target.value))} />
        </label>
      )}
    </section>
  )
}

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

  const changeCover = (patch) => change({ cover: { ...book.cover, ...patch } })
  const changeTitlePage = (patch) => change({ titlePage: { ...book.titlePage, ...patch } })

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

      <section className="settings-group" aria-labelledby="cover-h">
        <h2 id="cover-h">{bindingOf(book) === 'loose' ? 'Title' : 'Cover'}</h2>
        <label className="field">
          <span>{bindingOf(book) === 'loose' ? 'Title (on the top sheet)' : 'Cover title'}</span>
          <input value={book.cover.title} dir="auto" maxLength={120} onChange={(e) => changeCover({ title: e.target.value })} onBlur={() => !book.cover.title.trim() && changeCover({ title: 'Untitled' })} />
        </label>

        {bindingOf(book) !== 'loose' && (
        <div className="field">
          <span>Cover colour</span>
          <div className="row">
            {COVER_COLORS.map((c) => (
              <button key={c} type="button" className={`swatch big ${book.cover.colour === c ? 'on' : ''}`} style={{ background: c }} onClick={() => changeCover({ colour: c })} title={c} />
            ))}
          </div>
        </div>

        )}
        <div className="field">
          <span>{bindingOf(book) === 'loose' ? 'Title text style' : 'Cover text style'}</span>
          <TextStyleEditor value={book.cover.textStyle} onChange={(textStyle) => changeCover({ textStyle })} />
          {bindingOf(book) === 'loose' ? (
            <div className="preview" style={{ background: 'var(--surface)' }}>
              <span dir="auto" style={textCss(book.cover.textStyle, 'var(--ink)')}>{book.cover.title}</span>
            </div>
          ) : (
            <div className="preview" style={{ background: book.cover.colour }}>
              <span dir="auto" style={textCss(book.cover.textStyle, onColor(book.cover.colour))}>{book.cover.title}</span>
            </div>
          )}
        </div>
      </section>

      <section className="settings-group" aria-labelledby="tp-h">
        <h2 id="tp-h">Title page <small>(the page inside the cover; empty fields print nothing)</small></h2>
        <label className="field">
          <span>Subtitle</span>
          <input value={book.titlePage.subtitle} dir="auto" maxLength={120} onChange={(e) => changeTitlePage({ subtitle: e.target.value })} />
        </label>
        <label className="field">
          <span>Author</span>
          <input value={book.titlePage.author} dir="auto" maxLength={120} onChange={(e) => changeTitlePage({ author: e.target.value })} />
        </label>
        <label className="field">
          <span>Date</span>
          <input value={book.titlePage.date} dir="auto" maxLength={60} onChange={(e) => changeTitlePage({ date: e.target.value })} />
        </label>
        <label className="field">
          <span>Dedication</span>
          <input value={book.titlePage.dedication} dir="auto" maxLength={400} onChange={(e) => changeTitlePage({ dedication: e.target.value })} />
        </label>
      </section>

      <div className="field">
        <span>Binding <small>(changing it never changes the text)</small></span>
        <div className="row">
          {Object.entries(BINDINGS).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`chip ${bindingOf(book) === k ? 'on' : ''}`}
              onClick={() => change({ binding: k, ringStyle: ringStyleOf(book), ringColour: ringColourOf(book) })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {bindingOf(book) === 'spiral' && (
        <>
          <div className="field">
            <span>Ring style</span>
            <div className="row">
              {Object.entries(RING_STYLES).map(([k, label]) => (
                <button key={k} type="button" className={`chip ${ringStyleOf(book) === k ? 'on' : ''}`} onClick={() => change({ ringStyle: k })}>{label}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span>Ring colour</span>
            <div className="row">
              {Object.entries(RING_COLOURS).map(([k, c]) => (
                <button key={k} type="button" className={`chip ring-chip ${ringColourOf(book) === k ? 'on' : ''}`} onClick={() => change({ ringColour: k })}>
                  <i style={{ background: c.css }} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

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

      <ToolbarSettings settings={settings} />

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
          <p>This saves “{book.cover.title}” as a .book file you can store or move, and import again from the shelf.</p>
          <p><strong>The file is not encrypted.</strong> Anyone who has it can read your writing.</p>
        </Dialog>
      )}
      {dialog === 'delete' && (
        <Dialog
          title="Delete this book?"
          confirmLabel="Delete forever"
          danger
          disabled={typed !== book.cover.title}
          onConfirm={doDelete}
          onCancel={() => setDialog(null)}
        >
          <p>All of its pages will be removed. Nothing can be recovered. Type the book title to confirm:</p>
          <p><strong dir="auto">{book.cover.title}</strong></p>
          <input value={typed} dir="auto" onChange={(e) => setTyped(e.target.value)} autoFocus />
        </Dialog>
      )}
    </main>
  )
}
