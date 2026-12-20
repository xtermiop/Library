import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, addPage, deletePage, getPages } from '../db'
import { flush, queueSave, queueBookPatch, reportError } from '../autosave'
import { PAPERS } from '../theme'
import TitlePageEditor from '../components/TitlePageEditor'
import { Dialog } from '../components/Dialog'
import PageEditor from '../components/PageEditor'
import Ribbon from '../components/Ribbon'
import SpiralCoil from '../components/SpiralCoil'
import { bindingOf, ringStyleOf, ringColourOf } from '../binding'
import { pageDoc, docHasText } from '../docs'
import { fadeModeOf, fadeOpacityOf, useToolbarFade } from '../fade'

function useWide() {
  const q = '(min-width: 760px)'
  const [wide, setWide] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

export default function Write({ bookId, onShelf, onSettings }) {
  const [book, setBook] = useState(null)
  const [pages, setPages] = useState(null)
  const [leaf, setLeaf] = useState(0)
  const [activeId, setActiveId] = useState(null)
  const [editors, setEditors] = useState({})
  const [guides, setGuides] = useState(true) // ruled lines on by default
  const [confirm, setConfirm] = useState(null) // 'delete' | 'clear'
  const wide = useWide()
  const touch = useRef(null)
  const barRef = useRef(null)
  const settings = useLiveQuery(() => db.settings.get('main'), [])
  const faded = useToolbarFade(fadeModeOf(settings), barRef)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const b = await db.books.get(bookId)
        let ps = await getPages(bookId)
        if (!ps.length) ps = [await addPage(bookId)] // never show a book with no pages
        if (!alive) return
        setBook(b)
        setPages(ps)
        // Opens to the last page; a brand-new, still-empty book opens to its title page.
        const lead = bindingOf(b) === 'loose' ? 1 : 0
        setLeaf(ps.some((p) => docHasText(pageDoc(p))) ? ps.length + 1 - lead : 1 - lead)
      } catch (e) {
        reportError(e)
      }
    })()
    return () => { alive = false; flush() }
  }, [bookId])

  const onReady = useCallback((id, ed) => setEditors((e) => ({ ...e, [id]: ed })), [])

  if (!book || !pages) return null

  // Leaves: 0 = blank, 1 = title page, 2.. = pages 1..n. Wide screens show spreads of two leaves.
  // Loose sheets have no inside-cover blank leaf, so the title page is leaf 0.
  const lead = bindingOf(book) === 'loose' ? 1 : 0
  const L = pages.length + 2 - lead
  const maxLeaf = wide ? Math.floor((L - 1) / 2) * 2 : L - 1
  const cur = wide ? Math.floor(leaf / 2) * 2 : leaf
  const leafAt = (i) => {
    const j = i + lead
    if (j === 0) return { type: 'blank' }
    if (j === 1) return { type: 'title' }
    return j < pages.length + 2 ? { type: 'page', page: pages[j - 2], number: j - 1 } : { type: 'add' }
  }
  const shown = wide ? [leafAt(cur), leafAt(cur + 1)] : [leafAt(cur)]
  const shownPages = shown.filter((s) => s.type === 'page')
  const target = shownPages.find((s) => s.page.id === activeId)?.page ?? shownPages[0]?.page
  const editor = target ? editors[target.id] : null
  const paper = PAPERS[book.paper]

  const go = (d) => setLeaf(Math.max(0, Math.min(maxLeaf, cur + d * (wide ? 2 : 1))))

  function onChange(pageId, doc) {
    setPages((ps) => ps.map((p) => (p.id === pageId ? { ...p, doc } : p)))
    queueSave(pageId, book.id, doc)
  }

  // Title page fields: shown at once, and saved through the same autosave queue as page text.
  function onTitlePage(patch) {
    const titlePage = { ...book.titlePage, ...patch }
    setBook((b) => ({ ...b, titlePage }))
    queueBookPatch(book.id, { titlePage })
  }

  async function newPage() {
    try {
      await flush()
      const p = await addPage(book.id)
      setPages((ps) => [...ps, p])
      setLeaf(pages.length + 2)
    } catch (e) {
      reportError(e)
    }
  }

  async function doDelete() {
    setConfirm(null)
    if (!target || pages.length < 2) return
    try {
      await flush()
      await deletePage(target)
      const ps = await getPages(book.id) // renumbered
      setPages(ps)
      setLeaf((l) => Math.min(l, ps.length + 1))
    } catch (e) {
      reportError(e)
    }
  }

  function doClear() {
    setConfirm(null)
    const ed = target ? editors[target.id] : null
    if (ed) ed.commands.clearContent(true) // fires onUpdate, which autosaves
  }

  function onTouchStart(e) {
    const t = e.touches[0]
    touch.current = { x: t.clientX, y: t.clientY }
  }
  function onTouchEnd(e) {
    const s = touch.current
    touch.current = null
    if (!s) return
    const t = e.changedTouches[0]
    const dx = t.clientX - s.x
    const dy = t.clientY - s.y
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1)
  }

  const label = shownPages.length ? shownPages.map((s) => s.number).join('–') : 'Title page'

  return (
    <main className="screen write-screen">
      <header ref={barRef} className={`toolbar ${faded ? 'faded' : ''}`} style={{ '--fade-opacity': fadeOpacityOf(settings) / 100 }}>
        <div className="toolbar-row">
          <button type="button" className="btn ghost" onClick={onShelf}>← Shelf</button>
          <span className="where">{book.cover.title}</span>
          <button type="button" className="btn ghost" onClick={onSettings}>Settings</button>
        </div>
        <Ribbon
          editor={editor}
          base={book.textStyle}
          guides={guides}
          onGuides={() => setGuides((g) => !g)}
          onNewPage={newPage}
          onClear={() => setConfirm('clear')}
          onDelete={() => setConfirm('delete')}
          canDelete={pages.length > 1 && !!target}
        />
      </header>

      <div className={`spread ${lead ? 'loose-sheets' : ''} ${bindingOf(book) === 'spiral' ? 'spiral' : ''}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} key={cur}>
        {shown.map((s, i) => {
          if (s.type === 'blank') return <div key={`b${i}`} className="page blank-leaf" style={{ background: paper.css ?? paper.bg }} />
          if (s.type === 'title') {
            return <TitlePageEditor key="title" titlePage={book.titlePage} textStyle={book.textStyle} paper={paper} paperKey={book.paper} onChange={onTitlePage} />
          }
          if (s.type === 'add') {
            return <button key="add" type="button" className="page add-leaf" onClick={newPage}>+ New page</button>
          }
          return (
            <div key={s.page.id} className="page" style={{ background: paper.css ?? paper.bg, color: paper.ink }} onPointerDown={() => setActiveId(s.page.id)}>
              <PageEditor page={s.page} book={book} guides={guides} paper={paper} onChange={onChange} onReady={onReady} onFocus={setActiveId} />
              <span className="page-no">{s.number}</span>
            </div>
          )
        })}
        {bindingOf(book) === 'spiral' && (
          <SpiralCoil className={`spread-coil ${wide ? '' : 'edge'}`} holes={14} ringStyle={ringStyleOf(book)} ringColour={ringColourOf(book)} />
        )}
      </div>

      <nav className="pager">
        <button type="button" className="btn pager-btn" disabled={cur === 0} onClick={() => go(-1)}>← Previous</button>
        <span className="where">{label} <small>/ {pages.length}</small></span>
        <button type="button" className="btn pager-btn" disabled={cur >= maxLeaf} onClick={() => go(1)}>Next →</button>
      </nav>

      {confirm === 'delete' && target && (
        <Dialog title={`Delete page ${pages.indexOf(target) + 1}?`} confirmLabel="Delete page" danger onConfirm={doDelete} onCancel={() => setConfirm(null)}>
          The pages after it will be renumbered. This can't be undone.
        </Dialog>
      )}
      {confirm === 'clear' && target && (
        <Dialog title={`Clear page ${pages.indexOf(target) + 1}?`} confirmLabel="Clear page" danger onConfirm={doClear} onCancel={() => setConfirm(null)}>
          The page stays in the book, but its writing is erased. This can't be undone.
        </Dialog>
      )}
    </main>
  )
}
