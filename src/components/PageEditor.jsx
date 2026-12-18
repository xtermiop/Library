import { useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { extensions } from '../editor'
import { pageDoc } from '../docs'
import { FONTS } from '../theme'

// One editable page. Guidelines are drawn behind the text and never saved with it.
export default function PageEditor({ page, book, guides, paper, onChange, onReady, onFocus }) {
  const editor = useEditor(
    {
      extensions,
      content: pageDoc(page),
      onCreate: ({ editor }) => onReady(page.id, editor),
      onUpdate: ({ editor }) => onChange(page.id, editor.getJSON()),
      onFocus: () => onFocus(page.id),
    },
    [page.id],
  )

  useEffect(() => () => onReady(page.id, null), [page.id])

  const size = book.textStyle.size
  const lh = Math.round(size * 1.75)
  const cls = ['pe', guides && book.pageType !== 'blank' ? 'guides' : '', book.pageType === 'grid' ? 'grid' : ''].join(' ')

  return (
    <div
      className={cls}
      dir={book.direction}
      lang={book.language}
      style={{
        '--page-font': FONTS[book.textStyle.font]?.family,
        '--page-size': `${size}px`,
        '--lh': `${lh}px`,
        '--line': paper.line,
        color: paper.ink,
      }}
    >
      <EditorContent editor={editor} />
    </div>
  )
}
