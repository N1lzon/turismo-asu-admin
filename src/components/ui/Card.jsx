export default function Card({ title, subtitle, action, className = '', children }) {
  return (
    <section className={`ui-card ${className}`}>
      {title && (
        <div className="ui-card-head">
          <div>
            <h2 className="ui-card-title">{title}</h2>
            {subtitle && <p className="ui-card-sub">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="ui-card-body">{children}</div>
    </section>
  )
}
