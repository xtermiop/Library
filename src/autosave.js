import { db, isQuotaError } from './db'

// Autosave: batches page text and writes it every few seconds while typing,
// and again when the app is hidden or closed. Text is never discarded on failure:
// it stays in `pending` and is retried.

const SAVE_EVERY_MS = 3000
const RETRY_MS = 5000

const pending = new Map() // pageId -> { bookId, doc }
const pendingBooks = new Map() // bookId -> book fields to write (title page, etc.)
let timer = null
let retryTimer = null

// status: 'ok' | 'failed' | 'full'
let state = { status: 'ok' }
const listeners = new Set()

export const saveStatus = {
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  getSnapshot() { return state },
}

function setStatus(status) {
  if (state.status === status) return
  state = { status }
  listeners.forEach((fn) => fn())
}

// For other writes (settings screen etc.) that fail.
export function reportError(e) {
  setStatus(isQuotaError(e) ? 'full' : 'failed')
}

export function queueSave(pageId, bookId, doc) {
  pending.set(pageId, { bookId, doc })
  if (!timer) timer = setTimeout(flush, SAVE_EVERY_MS)
}

// Book-level fields (for example the title page). Same queue, same timing and retry as page text.
export function queueBookPatch(bookId, patch) {
  pendingBooks.set(bookId, { ...(pendingBooks.get(bookId) || {}), ...patch })
  if (!timer) timer = setTimeout(flush, SAVE_EVERY_MS)
}

export async function flush() {
  clearTimeout(timer)
  timer = null
  if (!pending.size && !pendingBooks.size) return true
  const batch = [...pending]
  const bookBatch = [...pendingBooks]
  try {
    const now = Date.now()
    await db.transaction('rw', db.pages, db.books, async () => {
      for (const [id, v] of batch) {
        await db.pages.update(id, { doc: v.doc, updatedAt: now })
        await db.books.update(v.bookId, { updatedAt: now })
      }
      for (const [bookId, patch] of bookBatch) {
        await db.books.update(bookId, { ...patch, updatedAt: now })
      }
    })
    // Drop only entries that haven't changed while saving.
    for (const [id, v] of batch) if (pending.get(id) === v) pending.delete(id)
    for (const [id, v] of bookBatch) if (pendingBooks.get(id) === v) pendingBooks.delete(id)
    clearTimeout(retryTimer)
    retryTimer = null
    setStatus('ok')
    return true
  } catch (e) {
    setStatus(isQuotaError(e) ? 'full' : 'failed')
    clearTimeout(retryTimer)
    retryTimer = setTimeout(flush, RETRY_MS)
    return false
  }
}

export function startLifecycleSaving() {
  const onHide = () => { if (document.visibilityState === 'hidden') flush() }
  const onLeave = () => { flush() }
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onLeave)
  window.addEventListener('beforeunload', onLeave)
  return () => {
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onLeave)
    window.removeEventListener('beforeunload', onLeave)
  }
}
