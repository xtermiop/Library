import Dexie from 'dexie'
import { migrateBookV2, emptyTitlePage } from './migrate'
import { emptyDoc, textToDoc, pageDoc } from './docs'
import { DEFAULT_TEXT_STYLE, DEFAULT_TITLE_STYLE, COVER_COLORS, PAPERS, PAGE_TYPES, LANGUAGES, BINDINGS, RING_STYLES, RING_COLOURS } from './theme'

export const db = new Dexie('book-library')
db.version(1).stores({
  books: 'id, createdAt, updatedAt',
  pages: 'id, bookId, [bookId+index]',
  settings: 'key',
})

const newId = () => crypto.randomUUID()

// v2: shelves are containers for books. Every existing book moves onto one "My shelf",
// and the single book title is split into a cover and a separate title page.
db.version(2)
  .stores({
    shelves: 'id, position',
    books: 'id, createdAt, updatedAt, shelfId',
    pages: 'id, bookId, [bookId+index]',
    settings: 'key',
  })
  .upgrade(async (tx) => {
    const shelfId = newId()
    await tx.table('shelves').add({ id: shelfId, name: DEFAULT_SHELF_NAME, createdAt: Date.now(), position: 0 })
    await tx.table('books').toCollection().modify((b) => { migrateBookV2(b, shelfId) })
  })

// v3: checklists. Only new tables; books, pages and shelves are not touched.
db.version(3).stores({
  shelves: 'id, position',
  books: 'id, createdAt, updatedAt, shelfId',
  pages: 'id, bookId, [bookId+index]',
  settings: 'key',
  checklists: 'id, createdAt, position',
  checklistItems: 'id, checklistId, position',
})

// v4: book binding (hardcover, spiral or loose). No new tables; every existing book is stamped
// "hardcover", which is how it has always looked. Its text is not touched.
db.version(4).stores({
  shelves: 'id, position',
  books: 'id, createdAt, updatedAt, shelfId',
  pages: 'id, bookId, [bookId+index]',
  settings: 'key',
  checklists: 'id, createdAt, position',
  checklistItems: 'id, checklistId, position',
})
  .upgrade(async (tx) => {
    await tx.table('books').toCollection().modify((b) => {
      if (!b.binding) b.binding = 'hardcover'
    })
  })

const DEFAULT_SHELF_NAME = 'My shelf'
export { emptyTitlePage }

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
  fadeMode: 'off', // toolbar fade: 'off' | 'on' | 'typing'
  fadeOpacity: 20, // how visible the faded toolbar is, 0 to 80 (percent)
}

export async function ensureSettings() {
  const existing = await db.settings.get('main')
  if (existing) {
    // Existing users get the toolbar fade defaults; nothing else in the record is touched.
    const fill = {}
    if (existing.fadeMode === undefined) fill.fadeMode = DEFAULT_SETTINGS.fadeMode
    if (existing.fadeOpacity === undefined) fill.fadeOpacity = DEFAULT_SETTINGS.fadeOpacity
    if (Object.keys(fill).length) {
      await db.settings.update('main', fill)
      return { ...existing, ...fill }
    }
    return existing
  }
  await db.settings.put(DEFAULT_SETTINGS) // default shelf is created on first open
  return DEFAULT_SETTINGS
}

export const patchSettings = (patch) => db.settings.update('main', patch)

// First use: create the default shelf and ask the browser for persistent storage.
export async function initStorage() {
  const s = await ensureSettings()
  await ensureDefaultShelf()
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

/* ---------- shelves ---------- */

// The UI shows one shelf for now. A fresh install gets it here; upgraded installs got it in the v2 upgrade.
export async function ensureDefaultShelf() {
  return db.transaction('rw', db.shelves, async () => {
    const first = await db.shelves.orderBy('position').first()
    if (first) return first
    const shelf = { id: newId(), name: DEFAULT_SHELF_NAME, createdAt: Date.now(), position: 0 }
    await db.shelves.add(shelf)
    return shelf
  })
}

/* ---------- books ---------- */

export async function createBook({ title, coverColor, paper, shelfId, binding, ringStyle, ringColour } = {}) {
  const now = Date.now()
  const shelf = shelfId ? { id: shelfId } : await ensureDefaultShelf()
  const book = {
    id: newId(),
    shelfId: shelf.id,
    cover: {
      title: (title || '').trim() || 'Untitled',
      colour: coverColor || COVER_COLORS[0],
      textStyle: { ...DEFAULT_TITLE_STYLE },
    },
    titlePage: emptyTitlePage(),
    paper: paper || 'beige',
    binding: BINDINGS[binding] ? binding : 'hardcover',
    ringStyle: RING_STYLES[ringStyle] ? ringStyle : 'single',
    ringColour: RING_COLOURS[ringColour] ? ringColour : 'silver',
    pageType: 'ruled',
    direction: 'ltr',
    language: 'en',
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
  const copy = {
    ...src,
    id: newId(),
    cover: { ...src.cover, title: `${src.cover.title} (copy)`, textStyle: { ...src.cover.textStyle } },
    titlePage: { ...src.titlePage },
    createdAt: now, updatedAt: now,
    lastExportAt: 0,
  }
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
  const { shelfId: _shelfId, ...bookData } = book // the shelf is local to this device
  const payload = {
    format: 'book',
    version: 2,
    exportedAt: new Date().toISOString(),
    book: bookData,
    pages: pages.map((p) => ({ index: p.index, doc: pageDoc(p) })),
  }
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' })
  const name = (book.cover.title || 'book').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'book'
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
export async function importBookFile(file, shelfId) {
  const data = JSON.parse(await file.text())
  if (data?.format !== 'book' || !data.book || !Array.isArray(data.pages)) throw new Error('bad file')
  const b = data.book
  const now = Date.now()
  const shelf = shelfId ? { id: shelfId } : await ensureDefaultShelf()
  // Version 1 files have title / coverColor / titleStyle; version 2 files have cover / titlePage.
  const c = b.cover || { title: b.title, colour: b.coverColor, textStyle: b.titleStyle }
  const tp = b.titlePage || {}
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
  const book = {
    id: newId(),
    shelfId: shelf.id,
    cover: {
      title: str(c.title, 120) || 'Untitled',
      colour: COVER_COLORS.includes(c.colour) || /^#[0-9a-f]{6}$/i.test(c.colour) ? c.colour : COVER_COLORS[0],
      textStyle: { ...DEFAULT_TITLE_STYLE, ...(c.textStyle || {}) },
    },
    titlePage: {
      subtitle: str(tp.subtitle, 120),
      author: str(tp.author, 120),
      date: str(tp.date, 60),
      dedication: str(tp.dedication, 400),
    },
    paper: PAPERS[b.paper] ? b.paper : 'beige',
    binding: BINDINGS[b.binding] ? b.binding : 'hardcover', // files from before binding existed are hardcover
    ringStyle: RING_STYLES[b.ringStyle] ? b.ringStyle : 'single',
    ringColour: RING_COLOURS[b.ringColour] ? b.ringColour : 'silver',
    pageType: PAGE_TYPES[b.pageType] ? b.pageType : 'ruled',
    direction: b.direction === 'rtl' ? 'rtl' : 'ltr',
    language: LANGUAGES[b.language] ? b.language : 'en',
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

/* ---------- checklists ---------- */

export async function createChecklist() {
  const last = await db.checklists.orderBy('position').last()
  const list = { id: newId(), title: '', createdAt: Date.now(), position: last ? last.position + 1 : 0 }
  await db.checklists.add(list)
  return list
}

export const renameChecklist = (id, title) => db.checklists.update(id, { title })

// Only checklist tables are touched; books are never affected.
export async function deleteChecklist(id) {
  await db.transaction('rw', db.checklists, db.checklistItems, async () => {
    await db.checklistItems.where('checklistId').equals(id).delete()
    await db.checklists.delete(id)
  })
}

// `after` is the item to insert below (null = at the end of the list).
// Positions are numbers; an item inserted between two others takes the midpoint.
export async function addChecklistItem(checklistId, text = '', afterId = null) {
  const items = await db.checklistItems.where('checklistId').equals(checklistId).sortBy('position')
  let position
  const i = afterId ? items.findIndex((x) => x.id === afterId) : -1
  if (i === -1) position = items.length ? items[items.length - 1].position + 1 : 0
  else {
    // Insert between this item and the next active item (done items sort separately).
    const next = items.slice(i + 1).find((x) => !x.done)
    position = next ? (items[i].position + next.position) / 2 : items[i].position + 1
  }
  const item = { id: newId(), checklistId, text, done: false, position, doneAt: 0 }
  await db.checklistItems.add(item)
  return item
}

export const updateChecklistItem = (id, patch) => db.checklistItems.update(id, patch)

export const setChecklistItemDone = (id, done) =>
  db.checklistItems.update(id, { done, doneAt: done ? Date.now() : 0 })

export const deleteChecklistItem = (id) => db.checklistItems.delete(id)
