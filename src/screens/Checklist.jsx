import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  db, renameChecklist, deleteChecklist, addChecklistItem, updateChecklistItem, setChecklistItemDone, deleteChecklistItem,
} from '../db'
import { reportError } from '../autosave'
import { Dialog } from '../components/Dialog'
import ProgressBar, { progressOf } from '../components/ProgressBar'

function Tick() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3.2 8.4l3 3 6.6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ItemRow({ item, autoFocus, onFocused, onEnter }) {
  const [text, setText] = useState(item.text)
  const ref = useRef(null)

  useEffect(() => { if (autoFocus) { ref.current?.focus(); onFocused() } }, [autoFocus])

  const run = (p) => p.catch(reportError)

  return (
    <li className={`ck-item ${item.done ? 'done' : ''}`}>
      <button
        type="button"
        className="ck-circle"
        role="checkbox"
        aria-checked={item.done}
        aria-label={item.done ? 'Mark as not done' : 'Mark as done'}
        onClick={() => run(setChecklistItemDone(item.id, !item.done))}
      >
        <span className="ck-ring">{item.done && <Tick />}</span>
      </button>
      <input
        ref={ref}
        className="ck-text"
        value={text}
        dir="auto"
        maxLength={500}
        aria-label="Item text"
        onChange={(e) => { setText(e.target.value); run(updateChecklistItem(item.id, { text: e.target.value })) }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          if (!text.trim()) e.currentTarget.blur() // Enter on an empty item ends the list; blur removes it
          else onEnter(item)
        }}
        onBlur={() => { if (!text.trim()) run(deleteChecklistItem(item.id)) }}
      />
    </li>
  )
}

export default function Checklist({ checklistId, onBack, onDeleted }) {
  const list = useLiveQuery(() => db.checklists.get(checklistId), [checklistId])
  const items = useLiveQuery(() => db.checklistItems.where('checklistId').equals(checklistId).sortBy('position'), [checklistId])
  const [title, setTitle] = useState(null)
  const [focusId, setFocusId] = useState(null)
  const [confirm, setConfirm] = useState(false)

  useEffect(() => { if (list && title === null) setTitle(list.title) }, [list, title])

  if (!list || !items || title === null) return null

  // Ticked items leave the active list for the Completed group; unticking puts them back at their old place.
  const active = items.filter((i) => !i.done)
  const completed = items.filter((i) => i.done).sort((a, b) => a.doneAt - b.doneAt)
  const { done, total, pct } = progressOf(items)

  async function add(afterItem) {
    try {
      const it = await addChecklistItem(checklistId, '', afterItem ? afterItem.id : null)
      setFocusId(it.id)
    } catch (e) { reportError(e) }
  }

  async function doDelete() {
    try { await deleteChecklist(checklistId); onDeleted() } catch (e) { reportError(e) }
  }

  return (
    <main className="screen form-screen checklist-screen">
      <header className="bar">
        <button type="button" className="btn ghost" onClick={onBack}>← Library</button>
        <h1>Checklist</h1>
        <button type="button" className="btn ghost danger-text" onClick={() => setConfirm(true)}>Delete</button>
      </header>

      <input
        className="ck-title"
        value={title}
        dir="auto"
        maxLength={120}
        placeholder="Checklist title"
        aria-label="Checklist title"
        onChange={(e) => { setTitle(e.target.value); renameChecklist(checklistId, e.target.value).catch(reportError) }}
      />

      <div className="ck-progress">
        <ProgressBar pct={pct} label={`${done} of ${total} done`} />
        <div className="ck-progress-text"><span>{done} / {total}</span><span>{pct}%</span></div>
      </div>

      <ul className="ck-list">
        {active.map((it) => (
          <ItemRow key={it.id} item={it} autoFocus={focusId === it.id} onFocused={() => setFocusId(null)} onEnter={add} />
        ))}
      </ul>
      <button type="button" className="ck-add" onClick={() => add(null)}>
        <span className="ck-plus" aria-hidden="true">+</span> Add item
      </button>

      {completed.length > 0 && (
        <section className="ck-completed" aria-labelledby="ck-done-h">
          <h2 id="ck-done-h" className="section-title">Completed ({completed.length})</h2>
          <ul className="ck-list">
            {completed.map((it) => (
              <ItemRow key={it.id} item={it} autoFocus={false} onFocused={() => {}} onEnter={() => add(null)} />
            ))}
          </ul>
        </section>
      )}

      {confirm && (
        <Dialog title="Delete this checklist?" confirmLabel="Delete checklist" danger onConfirm={doDelete} onCancel={() => setConfirm(false)}>
          <p>“{title.trim() || 'Untitled checklist'}” and all of its items will be removed. Your books are not affected. This can't be undone.</p>
        </Dialog>
      )}
    </main>
  )
}
