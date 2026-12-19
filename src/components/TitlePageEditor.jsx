import { useState } from 'react'
import { TitlePageContent } from './BookFaces'
import { flush } from '../autosave'

// Same limits as the Settings screen.
const FIELDS = [
  ['subtitle', 'Subtitle', 120],
  ['author', 'Author', 120],
  ['date', 'Date', 60],
  ['dedication', 'Dedication', 400],
]

// Ink for the Edit / Done tag, one per paper, so it reads on every paper.
const EDIT_INK = { white: '#7A5230', beige: '#7A5230', coffee: '#5A3A22', black: '#C9A77F' }

// The title page as the first sheet. Its Edit button opens the four fields on the page itself.
// Done closes them and saves right away. Empty fields print nothing.
export default function TitlePageEditor({ titlePage, textStyle, paper, paperKey, onChange }) {
  const [editing, setEditing] = useState(false)
  const tp = titlePage || {}

  function done() {
    setEditing(false)
    flush()
  }

  return (
    <div className="page title-leaf" style={{ background: paper.css ?? paper.bg, color: paper.ink, '--edit-ink': EDIT_INK[paperKey] ?? EDIT_INK.beige }}>
      {editing ? (
        <form className="tp-form" onSubmit={(e) => { e.preventDefault(); done() }}>
          {FIELDS.map(([key, label, max]) => (
            <label key={key} className="tp-field">
              <span className="tp-label">{label}</span>
              <input
                className="tp-input"
                dir="auto"
                value={tp[key] || ''}
                maxLength={max}
                placeholder={label}
                style={{ borderBottom: `1px solid ${paper.line}` }}
                onChange={(e) => onChange({ [key]: e.target.value })}
              />
            </label>
          ))}
        </form>
      ) : (
        <TitlePageContent titlePage={tp} textStyle={textStyle} />
      )}
      <button type="button" className="tp-edit" onClick={editing ? done : () => setEditing(true)}>
        <span className="tp-edit-label">{editing ? 'Done' : 'Edit'}</span>
      </button>
    </div>
  )
}
