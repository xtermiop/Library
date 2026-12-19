import { RING_COLOURS, RING_STYLES } from './theme'

// Read helpers: a book with no binding fields (older books) is treated as hardcover, single loop, silver.
export const bindingOf = (book) => (book?.binding === 'spiral' || book?.binding === 'loose' ? book.binding : 'hardcover')
export const ringStyleOf = (book) => (book?.ringStyle in RING_STYLES ? book.ringStyle : 'single')
export const ringColourOf = (book) => (book?.ringColour in RING_COLOURS ? book.ringColour : 'silver')
