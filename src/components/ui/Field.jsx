import { useId } from 'react'

/** Asocia label, ayuda y error con el control que devuelve `children(props)`. */
export default function Field({ label, hint, error, className = '', children }) {
  const id = useId()
  const message = error || hint
  return (
    <div className={`ui-field ${className}`}>
      <label className="ui-label" htmlFor={id}>{label}</label>
      {children({
        id,
        className: 'ui-input',
        'aria-invalid': error ? true : undefined,
        'aria-describedby': message ? `${id}-message` : undefined,
      })}
      {message && (
        <p id={`${id}-message`} className={error ? 'ui-field-error' : 'ui-hint'}>{message}</p>
      )}
    </div>
  )
}
