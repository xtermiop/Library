// Shared constants: swatches, paper, fonts, default text styles.

export const COVER_COLORS = [
  '#8F6440', '#6B3E2E', '#3F5B3A', '#2F4B6E',
  '#6A4C7D', '#9A3B3B', '#C9A227', '#3B3329',
]

export const PAPERS = {
  white: { label: 'White', bg: '#FFFFFF', ink: '#3B3329', line: 'rgba(59,51,41,0.2)' },
  beige: { label: 'Beige', bg: '#F5ECD7', ink: '#3B3329', line: 'rgba(59,51,41,0.2)' },
  black: { label: 'Black', bg: '#1E1B18', ink: '#EDE6D8', line: 'rgba(237,230,216,0.22)' },
  coffee: {
    label: 'Coffee-stained',
    bg: '#EADBBB',
    ink: '#3B3329',
    line: 'rgba(59,51,41,0.2)',
    // Flat CSS stains only, no images.
    css:
      'radial-gradient(circle at 18% 22%, rgba(143,100,64,0.28) 0, rgba(143,100,64,0.12) 9%, transparent 10%),' +
      'radial-gradient(circle at 82% 78%, rgba(143,100,64,0.24) 0, rgba(143,100,64,0.1) 12%, transparent 13%),' +
      'radial-gradient(circle at 70% 15%, rgba(143,100,64,0.14) 0, transparent 7%),' +
      '#EADBBB',
  },
}
export const PAPER_KEYS = Object.keys(PAPERS)

export const PAGE_TYPES = { ruled: 'Ruled', blank: 'Blank', grid: 'Grid' }

// "serif" falls back to Amiri automatically for Arabic glyphs (Lora has none).
export const FONTS = {
  serif: { label: 'Serif', family: "'Lora', 'Amiri', Georgia, serif" },
  handwriting: { label: 'Handwriting', family: "'Caveat', 'Amiri', cursive" },
}

export const TEXT_COLORS = ['auto', '#3B3329', '#8F6440', '#2F4B6E', '#3F5B3A', '#9A3B3B', '#F3EDE3']

export const DEFAULT_TEXT_STYLE = {
  font: 'serif', size: 18, bold: false, italic: false, underline: false, title: false, color: 'auto',
}
export const DEFAULT_TITLE_STYLE = {
  font: 'serif', size: 26, bold: true, italic: false, underline: false, title: true, color: 'auto',
}

export const LANGUAGES = { en: 'English', ar: 'Arabic' }

// Binding: how the book is held together. Hardcover is the default and the look books had before.
export const BINDINGS = { hardcover: 'Hardcover', spiral: 'Spiral', loose: 'Loose sheets' }
export const RING_STYLES = { single: 'Single loop', double: 'Double loop' }
// The four ring colours. The css value is the colour the coil is drawn in.
export const RING_COLOURS = {
  silver: { label: 'Silver', css: '#B8BEC6' },
  black: { label: 'Black', css: '#2A2622' },
  gold: { label: 'Gold', css: '#C9A227' },
  rose: { label: 'Rose', css: '#C98A8A' },
}
