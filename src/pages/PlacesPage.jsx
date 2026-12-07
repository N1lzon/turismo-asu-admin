import { useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchPlaces } from '../api/places'
import useResource from '../hooks/useResource'
import { CATEGORIES } from '../lib/categories'
import { formatNumber, normalize, plural } from '../lib/format'
import { HOURS_FILTERS, hoursState } from '../lib/openingHours'
import CategoryBadge from '../components/ui/CategoryBadge'
import Icon from '../components/ui/Icon'
import PageHeader from '../components/ui/PageHeader'
import Pagination from '../components/ui/Pagination'
import Thumb from '../components/ui/Thumb'
import { EmptyState, ErrorState, LoadingPage } from '../components/ui/States'
import PlaceEditModal from './PlaceEditModal'
import './PlacesPage.css'

const PAGE_SIZE = 25
const NO_PLACES = []

export default function PlacesPage() {
  const { token } = useAuth()
  const location = useLocation()
  const navigationType = useNavigationType()
  const { data, error, reload } = useResource(useCallback(() => fetchPlaces(token), [token]))
  const places = data ?? NO_PLACES
  const [editingId, setEditingId] = useState(null)

  // Los filtros viven en la URL para poder volver a la misma vista
  const [params, setParams] = useSearchParams()
  // El texto también en estado local: la URL se actualiza en transición y movería el cursor
  const [search, setSearch] = useState(() => params.get('q') ?? '')
  const [locationKey, setLocationKey] = useState(location.key)
  // Los filtros navegan con replace; un link o atrás/adelante tiene que pisar el texto
  if (location.key !== locationKey) {
    setLocationKey(location.key)
    if (navigationType !== 'REPLACE') setSearch(params.get('q') ?? '')
  }
  const category = params.get('categoria') ?? 'all'
  const sort = params.get('orden') ?? ''
  const hoursParam = params.get('horario')
  const hours = HOURS_FILTERS.some(f => f.key === hoursParam) ? hoursParam : 'all'

  function update(changes) {
    const next = new URLSearchParams(params)
    next.delete('pagina')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, preventScrollReset: true })
  }

  function clearFilters() {
    setSearch('')
    setParams({}, { replace: true })
  }

  function goToPage(page) {
    update({ pagina: page > 1 ? String(page) : '' })
    window.scrollTo({ top: 0 })
  }

  const hoursOf = useMemo(() => new Map(places.map(p => [p.id, hoursState(p.opening_hours)])), [places])

  const searched = useMemo(() => {
    const q = normalize(search)
    return places.filter(p => !q || normalize(p.name).includes(q) || normalize(p.address).includes(q))
  }, [places, search])

  // Cada contador cuenta con el resto de los filtros aplicados: los chips sin la categoría
  // y las opciones del horario sin el horario
  const matching = useMemo(
    () => (hours === 'all' ? searched : searched.filter(p => hoursOf.get(p.id) === hours)),
    [searched, hours, hoursOf],
  )
  const hoursCounts = useMemo(() => {
    const counts = { all: 0 }
    for (const p of searched) {
      if (category !== 'all' && p.category !== category) continue
      const state = hoursOf.get(p.id)
      counts.all++
      counts[state] = (counts[state] ?? 0) + 1
    }
    return counts
  }, [searched, category, hoursOf])

  const filtered = useMemo(() => {
    const list = category === 'all' ? [...matching] : matching.filter(p => p.category === category)
    // La API ya devuelve por nombre
    if (sort === 'recientes') list.sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    return list
  }, [matching, category, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('pagina'))) || 1))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (error) return <ErrorState title="No se pudieron cargar los lugares" error={error} onRetry={reload} />
  if (!data) return <LoadingPage label="Cargando lugares…" />

  const chips = [{ key: 'all', label: 'Todos' }, ...CATEGORIES]
  const hasFilters = Boolean(search || category !== 'all' || hours !== 'all')

  return (
    <div className="ui-page">
      <PageHeader
        title="Lugares"
        subtitle={hasFilters
          ? `${formatNumber(filtered.length)} de ${plural(places.length, 'lugar', 'lugares')}`
          : plural(places.length, 'lugar', 'lugares')}
      />

      <div className="places-toolbar">
        <div className="ui-search places-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            className="ui-input"
            aria-label="Buscar por nombre o dirección"
            placeholder="Buscar por nombre o dirección…"
            value={search}
            onChange={e => { setSearch(e.target.value); update({ q: e.target.value }) }}
          />
        </div>

        <select
          className="ui-input places-select"
          aria-label="Filtrar por horario"
          value={hours}
          onChange={e => update({ horario: e.target.value === 'all' ? '' : e.target.value })}
        >
          <option value="all">Horario: todos ({formatNumber(hoursCounts.all)})</option>
          {HOURS_FILTERS.map(({ key, label }) => (
            <option key={key} value={key}>{label} ({formatNumber(hoursCounts[key] ?? 0)})</option>
          ))}
        </select>

        <select className="ui-input places-select" aria-label="Orden" value={sort} onChange={e => update({ orden: e.target.value })}>
          <option value="">Nombre (A–Z)</option>
          <option value="recientes">Agregados recientemente</option>
        </select>
      </div>

      <div className="places-chips" role="group" aria-label="Filtrar por categoría">
        {chips.map(({ key, label, color }) => (
          <button
            key={key}
            type="button"
            className="places-chip"
            aria-pressed={category === key}
            onClick={() => update({ categoria: key === 'all' ? '' : key })}
          >
            {color && <span className="ui-dot" style={{ color }} />}
            {label}
            <span className="places-chip-count">
              {formatNumber(key === 'all' ? matching.length : matching.filter(p => p.category === key).length)}
            </span>
          </button>
        ))}
      </div>

      <div className="ui-card places-list">
        {filtered.length === 0 ? (
          <EmptyState
            title={places.length ? 'Ningún lugar coincide' : 'Todavía no hay lugares'}
            action={hasFilters && (
              <button type="button" className="ui-btn ui-btn--secondary" onClick={clearFilters}>Limpiar filtros</button>
            )}
          >
            {places.length > 0 && 'Probá con otra búsqueda o quitá los filtros.'}
          </EmptyState>
        ) : (
          <>
            <table className="places-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th className="places-col-category">Categoría</th>
                  <th>Dirección</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(place => (
                  <tr key={place.id} onClick={() => setEditingId(place.id)}>
                    <td>
                      <div className="places-name">
                        <Thumb place={place} />
                        <button type="button" className="ui-link-btn">{place.name}</button>
                      </div>
                    </td>
                    <td><CategoryBadge category={place.category} /></td>
                    <td className="places-address" title={place.address}>{place.address || 'Sin dirección'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onChange={goToPage} />
          </>
        )}
      </div>

      {editingId != null && (
        <PlaceEditModal
          key={editingId}
          id={editingId}
          onClose={() => setEditingId(null)}
          onSaved={reload}
          onDeleted={reload}
        />
      )}
    </div>
  )
}
