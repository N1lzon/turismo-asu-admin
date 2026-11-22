import { useCallback, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchPlaces } from '../api/places'
import useResource from '../hooks/useResource'
import { CATEGORIES } from '../lib/categories'
import { REQUIREMENTS } from '../lib/completeness'
import { formatNumber, normalize, plural } from '../lib/format'
import CategoryBadge from '../components/ui/CategoryBadge'
import Icon from '../components/ui/Icon'
import PageHeader from '../components/ui/PageHeader'
import Pagination from '../components/ui/Pagination'
import Thumb from '../components/ui/Thumb'
import { EmptyState, ErrorState, LoadingPage } from '../components/ui/States'
import './PlacesPage.css'

const PAGE_SIZE = 25
const NO_PLACES = []

export default function PlacesPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const { data, error, reload } = useResource(useCallback(() => fetchPlaces(token), [token]))
  const places = data ?? NO_PLACES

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
  const missing = params.get('falta') ?? ''
  const sort = params.get('orden') ?? ''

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

  // Todo menos la categoría, para que los contadores de los chips sean los del resto de filtros
  const matching = useMemo(() => {
    const q = normalize(search)
    const requirement = REQUIREMENTS.find(r => r.key === missing)
    return places.filter(p =>
      (!q || normalize(p.name).includes(q) || normalize(p.address).includes(q)) &&
      (!requirement || !requirement.test(p)),
    )
  }, [places, search, missing])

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

  const linkState = { listSearch: location.search }
  const chips = [{ key: 'all', label: 'Todos' }, ...CATEGORIES]
  const hasFilters = Boolean(search || missing || category !== 'all')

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

        <select className="ui-input places-select" aria-label="Datos faltantes" value={missing} onChange={e => update({ falta: e.target.value })}>
          <option value="">Con o sin datos faltantes</option>
          {REQUIREMENTS.map(r => <option key={r.key} value={r.key}>{r.missing}</option>)}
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
                  <tr
                    key={place.id}
                    onClick={e => {
                      // El enlace se encarga solo (y permite Ctrl+clic)
                      if (!e.target.closest('a')) navigate(`/lugares/${place.id}`, { state: linkState })
                    }}
                  >
                    <td>
                      <div className="places-name">
                        <Thumb place={place} />
                        <Link to={`/lugares/${place.id}`} state={linkState}>{place.name}</Link>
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
    </div>
  )
}
