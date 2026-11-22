import { Link } from 'react-router-dom'
import Icon from './Icon'

export default function PageHeader({ title, subtitle, back, actions }) {
  return (
    <header className="ui-header">
      <div className="ui-header-text">
        {back && (
          <Link className="ui-back" to={back.to}>
            <Icon name="left" size={15} />
            {back.label}
          </Link>
        )}
        <h1 className="ui-title">{title}</h1>
        {subtitle && <p className="ui-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-header-actions">{actions}</div>}
    </header>
  )
}
