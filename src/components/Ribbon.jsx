import { useEffect, useReducer } from 'react'
import { FONTS, TEXT_COLORS } from '../theme'
import { setFmt } from '../editor'

const SIZES = [12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48]

function AlignIcon({ kind }) {
  const widths = kind === 'justify' ? [14, 14, 14, 14] : [14, 10, 14, 8]
  const x = (w) => (kind === 'right' ? 17 - w : kind === 'center' ? 10 - w / 2 : 3)
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
      {widths.map((w, i) => (
        <rect key={i} x={x(w)} y={3 + i * 4} width={w} height="1.8" rx="0.9" fill="currentColor" />
      ))}
    </svg>
  )
}

// Word-style ribbon. Every control acts on the selection, or on the next typed text.
export default function Ribbon({ editor, base, guides, onGuides, onNewPage, onClear, onDelete, canDelete }) {
  const [, rerender] = useReducer((n) => n + 1, 0)

  useEffect(() => {
    if (!editor) return
    editor.on('transaction', rerender)
    return () => editor.off('transaction', rerender)
  }, [editor])

  const off = !editor
  const fmt = editor ? editor.getAttributes('fmt') : {}
  const curFont = fmt.font || base.font
  const curSize = fmt.size || base.size
  const run = (fn) => editor && fn(editor.chain().focus()).run()

  return (
    <div className={`ribbon ${off ? 'disabled' : ''}`}>
      <div className="ribbon-row">
        <div className="ribbon-group">
          <select aria-label="Font" value={curFont} disabled={off} onChange={(e) => setFmt(editor, { font: e.target.value })}>
            {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
          </select>
          <select aria-label="Font size" value={curSize} disabled={off} onChange={(e) => setFmt(editor, { size: Number(e.target.value) })}>
            {(SIZES.includes(curSize) ? SIZES : [...SIZES, curSize].sort((a, b) => a - b)).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="ribbon-group">
          <button type="button" className={`tool ${editor?.isActive('bold') ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleBold())} aria-label="Bold"><b>B</b></button>
          <button type="button" className={`tool ${editor?.isActive('italic') ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleItalic())} aria-label="Italic"><i>I</i></button>
          <button type="button" className={`tool ${editor?.isActive('underline') ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleUnderline())} aria-label="Underline"><u>U</u></button>
          <button type="button" className={`tool wide-text ${editor?.isActive('heading', { level: 1 }) ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleHeading({ level: 1 }))}>Title</button>
        </div>

        <div className="ribbon-group">
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="swatch"
              disabled={off}
              title={c === 'auto' ? 'Automatic color' : c}
              aria-label={c === 'auto' ? 'Automatic color' : `Color ${c}`}
              style={c === 'auto' ? undefined : { background: c }}
              onClick={() => setFmt(editor, { color: c === 'auto' ? null : c })}
            >
              {c === 'auto' ? 'A' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="ribbon-row">
        <div className="ribbon-group">
          <button type="button" className={`tool ${editor?.isActive({ textAlign: 'left' }) ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.setTextAlign('left'))} aria-label="Align left"><AlignIcon kind="left" /></button>
          <button type="button" className={`tool ${editor?.isActive({ textAlign: 'center' }) ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.setTextAlign('center'))} aria-label="Align center"><AlignIcon kind="center" /></button>
          <button type="button" className={`tool ${editor?.isActive({ textAlign: 'right' }) ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.setTextAlign('right'))} aria-label="Align right"><AlignIcon kind="right" /></button>
          <button type="button" className={`tool ${editor?.isActive({ textAlign: 'justify' }) ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.setTextAlign('justify'))} aria-label="Justify"><AlignIcon kind="justify" /></button>
        </div>

        <div className="ribbon-group">
          <button type="button" className={`tool wide-text ${editor?.isActive('bulletList') ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleBulletList())}>• List</button>
          <button type="button" className={`tool wide-text ${editor?.isActive('orderedList') ? 'on' : ''}`} disabled={off} onClick={() => run((c) => c.toggleOrderedList())}>1. List</button>
        </div>

        <div className="ribbon-group">
          <button type="button" className="tool wide-text" disabled={off || !editor?.can().undo()} onClick={() => run((c) => c.undo())}>Undo</button>
          <button type="button" className="tool wide-text" disabled={off || !editor?.can().redo()} onClick={() => run((c) => c.redo())}>Redo</button>
        </div>
      </div>

      <div className="ribbon-row">
        <button type="button" className={`chip ${guides ? 'on' : ''}`} onClick={onGuides}>Guidelines</button>
        <button type="button" className="chip" onClick={onNewPage}>+ New page</button>
        <button type="button" className="chip" disabled={off} onClick={onClear}>Clear page</button>
        <button type="button" className="chip" disabled={off || !canDelete} onClick={onDelete}>Delete page</button>
      </div>
    </div>
  )
}
