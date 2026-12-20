import { FONTS } from '../theme'
import { textCss } from './TextStyle'

// Pick dark or cream text for a cover colour.
export function onColor(hex) {
  const n = parseInt((hex || '#8F6440').slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? '#3B3329' : '#F3EDE3'
}

// The cover: a solid colour with the cover title only.
export function CoverContent({ cover }) {
  return <h2 dir="auto" style={textCss(cover.textStyle, onColor(cover.colour))}>{cover.title}</h2>
}

// The title page: subtitle, author, date, dedication. It never repeats the cover title,
// and a field that is empty prints nothing.
export function TitlePageContent({ titlePage, textStyle }) {
  const tp = titlePage || {}
  const family = FONTS[textStyle?.font]?.family ?? FONTS.serif.family
  const f = { fontFamily: family }
  return (
    <div className="tp" style={f}>
      {tp.subtitle && <p className="tp-subtitle" dir="auto">{tp.subtitle}</p>}
      {tp.author && <p className="tp-author" dir="auto">{tp.author}</p>}
      {tp.date && <p className="tp-date" dir="auto">{tp.date}</p>}
      {tp.dedication && <p className="tp-dedication" dir="auto">{tp.dedication}</p>}
    </div>
  )
}
