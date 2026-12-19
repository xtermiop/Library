import { RING_COLOURS } from '../theme'

// A wire coil: a column of evenly spaced loops, one hole per row. CSS only.
// Single = one loop per hole. Double = two loops per hole, side by side.
export default function SpiralCoil({ holes = 14, ringStyle = 'single', ringColour = 'silver', className = '' }) {
  const colour = RING_COLOURS[ringColour]?.css ?? RING_COLOURS.silver.css
  return (
    <div className={`coil ${className}`} data-style={ringStyle} style={{ '--ring': colour }} aria-hidden="true">
      {Array.from({ length: holes }, (_, i) => (
        <i key={i} className="coil-hole">
          <b className="coil-loop" />
          {ringStyle === 'double' && <b className="coil-loop second" />}
        </i>
      ))}
    </div>
  )
}
