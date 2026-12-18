import Dexie from 'dexie'
import { emptyDoc, textToDoc, pageDoc } from './docs'
import { DEFAULT_TEXT_STYLE, DEFAULT_TITLE_STYLE, COVER_COLORS, PAPERS, PAGE_TYPES, LANGUAGES } from './theme'

export const db = new Dexie('book-library')
db.version(1).stores({
  books: 'id, createdAt, updatedAt',
  pages: 'id, bookId, [bookId+index]',
  settings: 'key',
})

const newId = () => crypto.randomUUID()

export function isQuotaError(e) {
  return e?.name === 'QuotaExceededError' || e?.inner?.name === 'QuotaExceededError'
}

/* ---------- settings / first use ---------- */

const DEFAULT_SETTINGS = {
  key: 'main',
  shelfStyle: 'book', // hanging shelf is deferred
  theme: 'system',
  persistRequested: false,
  persisted: false,
  remindSnoozedUntil: 0,
}

export async function ensureSettings() {
  const existing = await db.settings.get('main')
  if (existing) return existing
  await db.settings.put(DEFAULT_SETTINGS) // default shelf is created on first open
  return DEFAULT_SETTINGS
}

export const patchSettings = (patch) => db.settings.update('main', patch)

// First use: create the default shelf and ask the browser for persistent storage.
export async function initStorage() {
  const s = await ensureSettings()
  if (!s.persistRequested) {
    let persisted = false
    try {
      if (navigator.storage?.persist) persisted = await navigator.storage.persist()
    } catch {
      /* browser refused or unsupported: keep going */
    }
    await patchSettings({ persistRequested: true, persisted })
  }
}

/* ---------- books ---------- */

export async function createBook({ title, coverColor, paper } = {}) {
  const now = Date.now()
  const book = {
    id: newId(),
    title: (title || '').trim() || 'Untitled',
    coverColor: coverColor || COVER_COLORS[0],
    paper: paper || 'beige',
    pageType: 'ruled',
    direction: 'ltr',
    language: 'en',
    titleStyle: { ...DEFAULT_TITLE_STYLE },
    textStyle: { ...DEFAULT_TEXT_STYLE },
    createdAt: now,
    updatedAt: now,
    lastExportAt: 0,
  }
  await db.transaction('rw', db.books, db.pages, async () => {
    await db.books.add(book)
    await db.pages.add(makePage(book.id, 1))
  })
  return book
}

export const patchBook = (id, patch) => db.books.update(id, { ...patch, updatedAt: Date.now() })

export async function deleteBook(id) {
  // Removes the book and all of its stored pages and cover data.
  await db.transaction('rw', db.books, db.pages, async () => {
    await db.pages.where('bookId').equals(id).delete()
    await db.books.delete(id)
  })
}

export async function duplicateBook(id) {
  const src = await db.books.get(id)
  const pages = await db.pages.where('bookId').equals(id).sortBy('index')
  const now = Date.now()
  const copy = { ...src, id: newId(), title: `${src.title} (copy)`, createdAt: now, updatedAt: now, lastExportAt: 0 }
  await db.transaction('rw', db.books, db.pages, async () => {
    await db.books.add(copy)
    await db.pages.bulkAdd(pages.map((p) => ({ ...p, id: newId(), bookId: copy.id })))
  })
  return copy
}

/* ---------- pages ---------- */

function makePage(bookId, index, doc = emptyDoc()) {
  return { id: newId(), bookId, index, doc, updatedAt: Date.now() }
}

export const getPages = (bookId) => db.pages.where('bookId').equals(bookId).sortBy('index')

export async function addPage(bookId) {
  const count = await db.pages.where('bookId').equals(bookId).count()
  const page = makePage(bookId, count + 1)
  await db.pages.add(page)
  await db.books.update(bookId, { updatedAt: Date.now() })
  return page
}

// Deleting renumbers the pages after it.
export async function deletePage(page) {
  await db.transaction('rw', db.pages, async () => {
    await db.pages.delete(page.id)
    await db.pages
      .where('bookId').equals(page.bookId)
      .and((p) => p.index > page.index)
      .modify((p) => { p.index -= 1 })
  })
}

/* ---------- backup (.book files) ---------- */

export async function exportBook(id) {
  const book = await db.books.get(id)
  const pages = await getPages(id)
  const payload = {
    format: 'book',
    version: 1,
    exportedAt: new Date().toISOString(),
    book,
    pages: pages.map((p) => ({ index: p.index, doc: pageDoc(p) })),
  }
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' })
  const name = (book.title || 'book').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'book'
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.book`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  await db.books.update(id, { lastExportAt: Date.now() })
}

// Throws if the file can't be read; callers show a plain message.
export async function importBookFile(file) {
  const data = JSON.parse(await file.text())
  if (data?.format !== 'book' || !data.book || !Array.isArray(data.pages)) throw new Error('bad file')
  const b = data.book
  const now = Date.now()
  const book = {
    id: newId(),
    title: String(b.title || 'Untitled'),
    coverColor: COVER_COLORS.includes(b.coverColor) || /^#[0-9a-f]{6}$/i.test(b.coverColor) ? b.coverColor : COVER_COLORS[0],
    paper: PAPERS[b.paper] ? b.paper : 'beige',
    pageType: PAGE_TYPES[b.pageType] ? b.pageType : 'ruled',
    direction: b.direction === 'rtl' ? 'rtl' : 'ltr',
    language: LANGUAGES[b.language] ? b.language : 'en',
    titleStyle: { ...DEFAULT_TITLE_STYLE, ...(b.titleStyle || {}) },
    textStyle: { ...DEFAULT_TEXT_STYLE, ...(b.textStyle || {}) },
    createdAt: now,
    updatedAt: now,
    lastExportAt: now, // it just came from a backup
  }
  const pages = data.pages
    .filter((p) => p && (p.doc?.type === 'doc' || typeof p.text === 'string'))
    .sort((x, y) => (x.index || 0) - (y.index || 0))
    .map((p, i) => makePage(book.id, i + 1, p.doc?.type === 'doc' ? p.doc : textToDoc(p.text)))
  if (!pages.length) pages.push(makePage(book.id, 1))
  await db.transaction('rw', db.books, db.pages, async () => {
    await db.books.add(book)
    await db.pages.bulkAdd(pages)
  })
  return book
}
