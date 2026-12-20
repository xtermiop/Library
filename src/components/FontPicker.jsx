import { useEffect, useId, useRef, useState } from 'react'
import { FONTS } from '../theme'
import './fontpicker.css'

// A font dropdown built from a button and a list (not a native <select>, which can't style
// option fonts on phones). Every entry is drawn in its own typeface.
// Keys come straight from FONTS and are never changed here.
const KEYS = Object.keys(FONTS)

function Check() {
  return (
    <svg className="fp-check" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function FontPicker({ value, onChange, disabled, label = 'Font', className = '' }) {
  const cur = FONTS[value] ? value : 'serif'
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [alignRight, setAlignRight] = useState(false)
  const root = useRef(null)
  const btn = useRef(null)
  const list = useRef(null)
  const uid = useId()
  const optId = (i) => `${uid}-opt-${i}`

  function openList() {
    if (disabled) return
    const r = root.current?.getBoundingClientRect()
    if (r) setAlignRight(r.left + Math.max(r.width, 260) > window.innerWidth - 12)
    setActive(Math.max(0, KEYS.indexOf(cur)))
    setOpen(true)
  }
  const close = (refocus) => {
    setOpen(false)
    if (refocus) btn.current?.focus()
  }
  function choose(i) {
    const k = KEYS[i]
    close(true)
    if (k !== cur) onChange(k)
  }

  // On open: focus the list and make sure it is on screen.
  useEffect(() => {
    if (!open || !list.current) return
    list.current.focus({ preventScroll: true })
    const r = list.current.getBoundingClientRect()
    if (r.bottom > window.innerHeight) window.scrollBy(0, r.bottom - window.innerHeight + 8)
  }, [open])

  // Keep the active entry visible inside the list (scrolls the list only, never the page).
  useEffect(() => {
    if (!open) return
    const el = document.getElementById(optId(active))
    const box = list.current
    if (!el || !box) return
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4
  }, [open, active])

  // Tap outside closes.
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', away, true)
    return () => document.removeEventListener('pointerdown', away, true)
  }, [open])

  useEffect(() => { if (disabled) setOpen(false) }, [disabled])

  function onButtonKey(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openList()
    }
  }

  function onListKey(e) {
    const last = KEYS.length - 1
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive((a) => Math.min(last, a + 1)); break
      case 'ArrowUp': e.preventDefault(); setActive((a) => Math.max(0, a - 1)); break
      case 'Home': e.preventDefault(); setActive(0); break
      case 'End': e.preventDefault(); setActive(last); break
      case 'Enter':
      case ' ': e.preventDefault(); choose(active); break
      case 'Escape': e.preventDefault(); e.stopPropagation(); close(true); break
      case 'Tab': setOpen(false); break
      default: break
    }
  }

  return (
    <div ref={root} className={`fp ${className}`}>
      <button
        ref={btn}
        type="button"
        className="fp-btn"
        aria-label={`${label}: ${FONTS[cur].label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        style={{ fontFamily: FONTS[cur].family }}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onButtonKey}
      >
        <span className="fp-name">{FONTS[cur].label}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul
          ref={list}
          className={`fp-list ${alignRight ? 'right' : ''}`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={optId(active)}
          onKeyDown={onListKey}
        >
          {KEYS.map((k, i) => (
            <li
              key={k}
              id={optId(i)}
              role="option"
              aria-selected={k === cur}
              data-font={k}
              className={`fp-opt ${i === active ? 'active' : ''}`}
              style={{ fontFamily: FONTS[k].family }}
              onPointerMove={() => i !== active && setActive(i)}
              onClick={() => choose(i)}
            >
              <span className="fp-mark">{k === cur && <Check />}</span>
              <span className="fp-name">{FONTS[k].label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
