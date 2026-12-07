import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CircleMarker, Popup } from 'react-leaflet'
import { useAuth } from '../context/AuthContext'
import { fetchMetrics } from '../api/metrics'
import { fetchPlaces } from '../api/places'
import useResource from '../hooks/useResource'
import { CATEGORIES, getCategory } from '../lib/categories'
import { formatNumber, hasCoords, plural } from '../lib/format'
import LineChart from '../components/charts/LineChart'
import BaseMap from '../components/map/BaseMap'
import Card from '../components/ui/Card'
import CategoryBadge from '../components/ui/CategoryBadge'
import PageHeader from '../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingPage } from '../components/ui/States'
import PlaceEditModal from './PlaceEditModal'
import './ReportsPage.css'

const asArray = value => (Array.isArray(value) ? value : [])
const withUnit = (value, unit) => (value == null ? '—' : `${formatNumber(value)}${unit}`)

function formatDuration(seconds) {
  if (seconds == null) return '—'
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  if (!m) return `${s} s`
  return s ? `${m} min ${s} s` : `${m} min`
}

// "2026-06" → "jun 26"; cualquier otro formato queda como viene
function formatMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return String(value ?? '')
  const month = new Date(match[1], match[2] - 1).toLocaleString('es-PY', { month: 'short' }).replace('.', '')
  return `${month} ${match[1].slice(2)}`
}

function Stat({ label, value, sub, tone }) {
  return (
    <div className={`ui-card report-stat${tone ? ` report-stat--${tone}` : ''}`}>
      <span className="report-stat-label">{label}</span>
      <span className="report-stat-value">{value}</span>
      {sub && <span className="report-stat-sub">{sub}</span>}
    </div>
  )
}

/** `items`: [{ label, value, color? }] */
function BarList({ items }) {
  if (!items.length) return <EmptyState icon="chart" title="Sin datos" />
  const max = Math.max(...items.map(i => i.value), 1)
  return (
    <ul className="report-bars">
      {items.map(({ label, value, color }, i) => (
        <li key={i} className="report-bar">
          <span className="report-bar-label">{label}</span>
          <span className="report-bar-value">{formatNumber(value)}</span>
          <span className="report-bar-track">
            <span style={{ width: `${(value / max) * 100}%`, background: color }} />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Traffic({ trafico = {} }) {
  const points = asArray(trafico.ubicaciones).filter(hasCoords)
  const maxWeight = Math.max(...points.map(p => p.weight || 0), 1)

  return (
    <>
      <div className="report-stats">
        <Stat label="Sesiones este mes" value={formatNumber(trafico.sesiones_mes)} />
        <Stat label="Duración promedio" value={formatDuration(trafico.duracion_promedio_seg)} sub="por sesión" />
        <Stat label="Lugares vistos por sesión" value={formatNumber(trafico.lugares_por_sesion)} sub="en promedio" />
      </div>

      <Card title="Mapa de ubicaciones de usuarios" subtitle="Asunción · intensidad por zona geográfica">
        {points.length ? (
          <BaseMap className="report-map">
            {points.map((p, i) => {
              const ratio = (p.weight || 0) / maxWeight
              return (
                <CircleMarker
                  key={i}
                  center={[p.lat, p.lng]}
                  radius={8 + ratio * 22}
                  pathOptions={{ color: '#86331C', weight: 1.5, opacity: 0.6, fillColor: '#B34727', fillOpacity: 0.28 + ratio * 0.52 }}
                >
                  <Popup><strong>{p.weight}</strong> sesiones en esta zona</Popup>
                </CircleMarker>
              )
            })}
          </BaseMap>
        ) : (
          <EmptyState icon="pin" title="Sin datos de ubicación" />
        )}
      </Card>
    </>
  )
}

function MostReviewed({ places, onOpenPlace }) {
  if (!places) return <EmptyState icon="alert" title="No se pudo cargar la lista de lugares" />

  const top = places
    .filter(p => p.total_ratings > 0)
    .sort((a, b) => b.total_ratings - a.total_ratings || (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 10)
  if (!top.length) return <EmptyState icon="chart" title="Ningún lugar tiene valoraciones" />

  return (
    <ol className="report-ranking">
      {top.map((place, i) => (
        <li key={place.id}>
          <span className="report-rank">{i + 1}</span>
          <button type="button" className="ui-link-btn report-rank-name" onClick={() => onOpenPlace(place.id)}>{place.name}</button>
          <CategoryBadge category={place.category} />
          <span className="report-rank-value">{formatNumber(place.total_ratings)}</span>
        </li>
      ))}
    </ol>
  )
}

function Places({ lugares = {}, places, onOpenPlace }) {
  const counts = lugares.por_categoria ?? {}
  const keys = new Set([...CATEGORIES.map(c => c.key), ...Object.keys(counts)])
  const categories = [...keys]
    .map(key => ({ label: getCategory(key).label, color: getCategory(key).color, value: counts[key] ?? 0 }))
    .sort((a, b) => b.value - a.value)
  const months = asArray(lugares.lugares_por_mes)
    .map(m => ({ label: formatMonth(m.month), value: Number(m.count) || 0 }))

  return (
    <>
      <div className="report-stats">
        <Stat label="Total de lugares" value={formatNumber(lugares.total)} />
        <Stat label="Sin fotos" value={formatNumber(lugares.sin_fotos)} sub={`de ${formatNumber(lugares.total)} registrados`} />
        <Stat label="Veces “Ver en mapa”" value={formatNumber(lugares.veces_ver_mapa)} />
      </div>

      <div className="report-columns">
        <Card title="Top 10 por valoraciones" subtitle="Según la cantidad de valoraciones de cada lugar">
          <MostReviewed places={places} onOpenPlace={onOpenPlace} />
        </Card>
        <div className="report-stack">
          <Card title="Distribución por categoría">
            <BarList items={categories} />
          </Card>
          <Card title="Lugares añadidos por mes">
            {months.length
              ? <LineChart data={months} label="Lugares añadidos por mes" />
              : <EmptyState icon="chart" title="Sin datos" />}
          </Card>
        </div>
      </div>
    </>
  )
}

function Searches({ busquedas = {} }) {
  const terms = asArray(busquedas.top_terminos)
    .slice(0, 8)
    .map(t => ({ label: t.term, value: Number(t.count) || 0 }))
  const category = busquedas.categoria_mas_consultada

  return (
    <>
      <div className="report-stats">
        <Stat label="Búsquedas este mes" value={formatNumber(busquedas.total_mes)} />
        <Stat label="Categoría más consultada" value={category ? getCategory(category).label : '—'} />
        <Stat label="Sin resultados" value={withUnit(busquedas.sin_resultados_pct, '%')} />
      </div>
      <Card title="Términos más buscados">
        <BarList items={terms} />
      </Card>
    </>
  )
}

function System({ sistema = {}, lugares = {} }) {
  const uptime = sistema.uptime_30d
  const errors = sistema.errores_5xx_semana

  return (
    <div className="report-stats">
      <Stat label="Uptime 30 días" value={withUnit(uptime, '%')} tone={uptime == null ? undefined : uptime >= 99 ? 'ok' : 'warn'} />
      <Stat label="Latencia promedio" value={withUnit(sistema.latencia_promedio_ms, ' ms')} />
      <Stat label="Errores 5xx" value={formatNumber(errors)} sub="en la semana" tone={errors == null ? undefined : errors > 0 ? 'warn' : 'ok'} />
      <Stat label="Total de fotos" value={formatNumber(lugares.total_fotos)} sub={lugares.total ? `en ${plural(lugares.total, 'lugar', 'lugares')}` : undefined} />
      <Stat label="Peso de fotos" value={withUnit(sistema.peso_fotos_gb, ' GB')} />
    </div>
  )
}

const SECTIONS = [
  { key: 'trafico', label: 'Tráfico y uso', Component: Traffic },
  { key: 'lugares', label: 'Lugares', Component: Places },
  { key: 'busquedas', label: 'Búsquedas', Component: Searches },
  { key: 'sistema', label: 'Sistema y contenido', Component: System },
]

export default function ReportsPage() {
  const { token } = useAuth()
  const [params, setParams] = useSearchParams()
  const [editingId, setEditingId] = useState(null)
  const { data, error, reload } = useResource(useCallback(async () => {
    const [metrics, places] = await Promise.all([fetchMetrics(token), fetchPlaces(token).catch(() => null)])
    return { metrics: metrics ?? {}, places }
  }, [token]))

  if (error) return <ErrorState title="No se pudieron cargar las métricas" error={error} onRetry={reload} />
  if (!data) return <LoadingPage label="Cargando métricas…" />

  const index = Math.max(0, SECTIONS.findIndex(s => s.key === params.get('seccion')))
  const { key, Component } = SECTIONS[index]

  function select(next) {
    setParams(next ? { seccion: SECTIONS[next].key } : {}, { replace: true, preventScrollReset: true })
  }

  function handleKeyDown(e) {
    const last = SECTIONS.length - 1
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    e.currentTarget.children[next].focus()
    select(next)
  }

  return (
    <div className="ui-page">
      <PageHeader title="Reportes" />

      <div className="report-tabs" role="tablist" aria-label="Secciones" onKeyDown={handleKeyDown}>
        {SECTIONS.map((section, i) => (
          <button
            key={section.key}
            id={`report-tab-${section.key}`}
            type="button"
            role="tab"
            className="report-tab"
            aria-selected={i === index}
            aria-controls="report-panel"
            tabIndex={i === index ? 0 : -1}
            onClick={() => select(i)}
          >
            {section.label}
          </button>
        ))}
      </div>

      <div id="report-panel" className="report-panel" role="tabpanel" aria-labelledby={`report-tab-${key}`}>
        <Component {...data.metrics} places={data.places} onOpenPlace={setEditingId} />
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
