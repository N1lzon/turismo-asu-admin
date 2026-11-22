import { CATEGORIES } from '../../lib/categories'

export default function CategoryLegend() {
  return (
    <div className="ui-legend">
      {CATEGORIES.map(c => (
        <span key={c.key}>
          <span className="ui-dot" style={{ color: c.color }} />
          {c.label}
        </span>
      ))}
    </div>
  )
}
