// Rich text helpers. A page is stored as a Tiptap (ProseMirror) JSON document.
// Older pages stored plain `text`; those are converted on read.

export const emptyDoc = () => ({ type: 'doc', content: [{ type: 'paragraph' }] })

export function textToDoc(text = '') {
  return {
    type: 'doc',
    content: text.split('\n').map((line) =>
      line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' },
    ),
  }
}

export function pageDoc(page) {
  if (page?.doc?.type === 'doc') return page.doc
  return textToDoc(page?.text || '')
}

function hasText(node) {
  if (!node) return false
  if (node.type === 'text' && node.text?.trim()) return true
  return (node.content || []).some(hasText)
}

export const docHasText = (doc) => hasText(doc)
