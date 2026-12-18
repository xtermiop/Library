import { FONTS, TEXT_COLORS } from '../theme'

// One text-styling component, reused for the book title and cover text (full),
// and for the book's default font and size (compact).
// `textCss` turns a style object into CSS.

export function textCss(style, ink = '#3B3329') {
  const size = style.size * (style.title ? 1.5 : 1)
  return {
    fontFamily: FONTS[style.font]?.family ?? FONTS.serif.family,
    fontSize: `${size}px`,
    fontWeight: style.bold || style.title ? 700 : 400,
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecoration: style.underline ? 'underline' : 'none',
    color: style.color === 'auto' ? ink : style.color,
    textAlign: style.title ? 'center' : 'start',
  }
}

export default function TextStyleEditor({ value, onChange, compact }) {
  const set = (patch) => onChange({ ...value, ...patch })
  const toggle = (key) => set({ [key]: !value[key] })

  return (
    <div className="tse">
      <div className="tse-row">
        {Object.entries(FONTS).map(([key, f]) => (
          <button key={key} type="button" className={`chip ${value.font === key ? 'on' : ''}`} style={{ fontFamily: f.family }} onClick={() => set({ font: key })}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="tse-row">
        <button type="button" className="chip" onClick={() => set({ size: Math.max(12, value.size - 2) })}>A−</button>
        <span className="tse-size">{value.size}</span>
        <button type="button" className="chip" onClick={() => set({ size: Math.min(48, value.size + 2) })}>A+</button>
        {!compact && (
          <>
            <button type="button" className={`chip ${value.bold ? 'on' : ''}`} style={{ fontWeight: 700 }} onClick={() => toggle('bold')}>B</button>
            <button type="button" className={`chip ${value.italic ? 'on' : ''}`} style={{ fontStyle: 'italic' }} onClick={() => toggle('italic')}>I</button>
            <button type="button" className={`chip ${value.underline ? 'on' : ''}`} style={{ textDecoration: 'underline' }} onClick={() => toggle('underline')}>U</button>
            <button type="button" className={`chip ${value.title ? 'on' : ''}`} onClick={() => toggle('title')}>Title</button>
          </>
        )}
      </div>
      {!compact && (
        <div className="tse-row">
          {TEXT_COLORS.map((c) => (
            <button key={c} type="button" className={`swatch ${value.color === c ? 'on' : ''}`} style={c === 'auto' ? undefined : { background: c }} onClick={() => set({ color: c })} title={c === 'auto' ? 'Automatic' : c}>
              {c === 'auto' ? 'A' : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
