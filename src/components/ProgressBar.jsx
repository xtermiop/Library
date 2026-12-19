// Shared by the home list and the checklist screen.
export function progressOf(items) {
  const total = items.length
  const done = items.filter((i) => i.done).length
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 }
}

export default function ProgressBar({ pct, label, small }) {
  return (
    <div className={`pbar ${small ? 'small' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className="pbar-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}
