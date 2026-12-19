import { COVER_COLORS, DEFAULT_TITLE_STYLE } from './theme'

export const emptyTitlePage = () => ({ subtitle: '', author: '', date: '', dedication: '' })

// v1 -> v2, applied in place to one stored book record by the Dexie upgrade.
// The old title moves into cover.title; paper, pageType, direction, language and textStyle stay as they are.
export function migrateBookV2(b, shelfId) {
  b.shelfId = shelfId
  b.cover = {
    title: typeof b.title === 'string' && b.title ? b.title : 'Untitled',
    colour: b.coverColor || COVER_COLORS[0],
    textStyle: { ...DEFAULT_TITLE_STYLE, ...(b.titleStyle || {}) },
  }
  b.titlePage = emptyTitlePage()
  delete b.title
  delete b.coverColor
  delete b.titleStyle
  return b
}
