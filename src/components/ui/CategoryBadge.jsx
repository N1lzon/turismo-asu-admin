import { getCategory } from '../../lib/categories'

export default function CategoryBadge({ category }) {
  return (
    <span className="ui-badge ui-badge--category">
      <span className="ui-dot" style={{ color: getCategory(category).color }} />
      {getCategory(category).label}
    </span>
  )
}
