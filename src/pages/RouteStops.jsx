import { useId, useState } from 'react'
import { normalize } from '../lib/format'
import CategoryBadge from '../components/ui/CategoryBadge'
import Icon from '../components/ui/Icon'
import { EmptyState } from '../components/ui/States'

const MAX_SUGGESTIONS = 8

export default function RouteStops({ stops, allPlaces, disabled, onChange }) {
  const [search, setSearch] = useState('')
  const [dragged, setDragged] = useState(null)
  const [over, setOver] = useState(null)
  const searchId = useId()

  const q = normalize(search)
  const inRoute = new Set(stops.map(p => p.id))
  const available = q
    ? allPlaces.filter(p => !inRoute.has(p.id) && (normalize(p.name).includes(q) || normalize(p.address).includes(q)))
    : []

  const commit = list => onChange(list.map(p => p.id))

  function move(from, to) {
    if (disabled || from === to || to < 0 || to >= stops.length) return
    const next = [...stops]
    next.splice(to, 0, ...next.splice(from, 1))
    commit(next)
  }

  function add(place) {
    if (disabled) return
    commit([...stops, place])
    setSearch('')
    document.getElementById(searchId)?.focus()
  }

  function endDrag() {
    setDragged(null)
    setOver(null)
  }

  return (
    <div className="stops">
      {stops.length === 0 ? (
        <EmptyState icon="pin" title="Sin paradas">Buscá un lugar abajo para agregarlo.</EmptyState>
      ) : (
        <ol className="stops-list">
          {stops.map((place, i) => (
            <li
              // La base admite el mismo lugar dos veces: se numera la repetición
              key={`${place.id}-${stops.slice(0, i).filter(p => p.id === place.id).length}`}
              className={`stop${dragged === i ? ' stop--dragged' : ''}${over === i && dragged !== i ? ' stop--over' : ''}`}
              draggable={!disabled}
              onDragStart={e => {
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', String(place.id))
                setDragged(i)
              }}
              onDragOver={e => {
                if (dragged === null) return
                e.preventDefault()
                setOver(i)
              }}
              onDrop={e => {
                e.preventDefault()
                if (dragged !== null) move(dragged, i)
                endDrag()
              }}
              onDragEnd={endDrag}
            >
              <span className="stop-grip"><Icon name="grip" size={16} /></span>
              <span className="stop-number">{i + 1}</span>
              <span className="stop-text">
                <span className="stop-name">{place.name}</span>
                <span className="stop-meta">
                  <CategoryBadge category={place.category} />
                  #{place.id}
                </span>
              </span>
              <button type="button" className="ui-icon-btn" disabled={disabled || i === 0} onClick={() => move(i, i - 1)} aria-label={`Subir ${place.name}`}>
                <Icon name="up" size={16} />
              </button>
              <button type="button" className="ui-icon-btn" disabled={disabled || i === stops.length - 1} onClick={() => move(i, i + 1)} aria-label={`Bajar ${place.name}`}>
                <Icon name="down" size={16} />
              </button>
              <button type="button" className="ui-icon-btn ui-icon-btn--danger" disabled={disabled} onClick={() => commit(stops.filter((_, j) => j !== i))} aria-label={`Quitar ${place.name} de la ruta`}>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className="stops-add">
        <label className="ui-label" htmlFor={searchId}>Agregar parada</label>
        <div className="ui-search">
          <Icon name="search" size={16} />
          <input
            id={searchId}
            type="search"
            className="ui-input"
            placeholder="Buscar lugar…"
            autoComplete="off"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              // Enter agrega el primer resultado en vez de enviar el formulario
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (available.length) add(available[0])
            }}
          />
        </div>

        {q && available.length === 0 && <p className="ui-hint" role="status">Sin resultados</p>}
        {available.length > 0 && (
          <ul className="stops-suggestions">
            {available.slice(0, MAX_SUGGESTIONS).map(place => (
              <li key={place.id}>
                <button type="button" className="stops-suggestion" onClick={() => add(place)}>
                  <Icon name="plus" size={15} />
                  <span className="stops-suggestion-name">{place.name}</span>
                  <CategoryBadge category={place.category} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
