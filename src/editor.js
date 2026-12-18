import { Mark, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import { FONTS } from './theme'

// One mark holds font, size and color, so a selection can be changed
// without touching the rest of the book.
export const FormatMark = Mark.create({
  name: 'fmt',
  addAttributes() {
    return {
      font: { default: null, parseHTML: (el) => el.dataset.font || null },
      size: { default: null, parseHTML: (el) => Number(el.dataset.size) || null },
      color: { default: null, parseHTML: (el) => el.dataset.color || null },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-fmt]' }]
  },
  renderHTML({ HTMLAttributes, mark }) {
    const { font, size, color } = mark.attrs
    const css = []
    if (font && FONTS[font]) css.push(`font-family:${FONTS[font].family}`)
    if (size) css.push(`font-size:${size}px`)
    if (color) css.push(`color:${color}`)
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-fmt': '',
        'data-font': font || '',
        'data-size': size || '',
        'data-color': color || '',
        style: css.join(';'),
      }),
      0,
    ]
  },
})

export const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2] } }),
  Underline,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  FormatMark,
  Placeholder.configure({ placeholder: 'Start writing' }),
]

// Change font / size / color for the selection (or the next typed text).
export function setFmt(editor, patch) {
  const prev = editor.getAttributes('fmt')
  editor.chain().focus().setMark('fmt', { font: null, size: null, color: null, ...prev, ...patch }).run()
}
