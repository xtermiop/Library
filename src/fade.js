import { useEffect, useState } from 'react'

// Toolbar fade settings live in the existing settings record (fields fadeMode, fadeOpacity).
export const FADE_MODES = { off: 'Off', on: 'On', typing: 'While typing' }
export const FADE_DEFAULT_MODE = 'off'
export const FADE_DEFAULT_OPACITY = 20
export const FADE_MAX_OPACITY = 80

export const fadeModeOf = (s) => (s?.fadeMode === 'on' || s?.fadeMode === 'typing' ? s.fadeMode : FADE_DEFAULT_MODE)

export function fadeOpacityOf(s) {
  const n = s?.fadeOpacity
  if (typeof n !== 'number' || !Number.isFinite(n)) return FADE_DEFAULT_OPACITY
  return Math.min(FADE_MAX_OPACITY, Math.max(0, Math.round(n)))
}

const IDLE_MS = 3000 // "On": fade after this long with no tap, key press or pointer movement
const TYPING_MS = 1500 // "While typing": come back this long after typing stops

const isTypingTarget = (t) => !!t?.closest?.('.ProseMirror, input, textarea')

// Returns true while the toolbar should look faded. The toolbar itself keeps receiving taps.
// barRef points at the toolbar element, so an open dropdown inside it never fades away mid-use.
export function useToolbarFade(mode, barRef) {
  const [faded, setFaded] = useState(false)

  useEffect(() => {
    setFaded(false)
    if (mode !== 'on' && mode !== 'typing') return undefined

    let timer = null
    let isFaded = false
    let lastWake = 0
    const show = (v) => {
      if (v !== isFaded) { isFaded = v; setFaded(v) }
    }
    const stop = () => { clearTimeout(timer); timer = null }
    const menuOpen = () => !!barRef.current?.querySelector('[aria-expanded="true"]')

    // ----- On: fade after 3 s idle; any tap, key or pointer movement brings it back -----
    const armIdle = () => {
      stop()
      timer = setTimeout(function fire() {
        if (menuOpen()) timer = setTimeout(fire, IDLE_MS)
        else show(true)
      }, IDLE_MS)
    }
    const wake = (e) => {
      const now = Date.now()
      if (e.type === 'pointermove' && !isFaded && now - lastWake < 250) return // cheap throttle
      lastWake = now
      show(false)
      armIdle()
    }

    // ----- While typing: fade on typing, come back 1.5 s after it stops; taps bring it back now -----
    const onType = (e) => {
      if (!isTypingTarget(e.target)) return
      if (!String(e.inputType || '').match(/^(insert|delete)/)) return // formatting is not typing
      show(true)
      stop()
      timer = setTimeout(() => show(false), TYPING_MS)
    }
    const onTap = () => { show(false); stop() }

    const on = []
    const add = (type, fn) => { document.addEventListener(type, fn, true); on.push([type, fn]) }
    if (mode === 'on') {
      ;['pointerdown', 'pointermove', 'keydown', 'beforeinput', 'touchstart', 'wheel'].forEach((t) => add(t, wake))
      armIdle()
    } else {
      add('beforeinput', onType)
      add('pointerdown', onTap)
      add('touchstart', onTap)
    }
    return () => {
      stop()
      on.forEach(([t, fn]) => document.removeEventListener(t, fn, true))
    }
  }, [mode, barRef])

  return faded
}
