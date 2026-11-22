import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFeedback } from '../context/FeedbackContext'
import { deleteRoute, fetchRoute, updateRoute } from '../api/routes'
import { fetchPlaces } from '../api/places'
import useEditForm from '../hooks/useEditForm'
import useResource from '../hooks/useResource'
import EditorNotices from '../components/editor/EditorNotices'
import SaveBar from '../components/editor/SaveBar'
import UnsavedGuard from '../components/UnsavedGuard'
import RouteMap from '../components/map/RouteMap'
import Card from '../components/ui/Card'
import Field from '../components/ui/Field'
import Icon from '../components/ui/Icon'
import PageHeader from '../components/ui/PageHeader'
import { ErrorState, LoadingPage } from '../components/ui/States'
import RouteStops from './RouteStops'
import '../components/editor/Editor.css'
import './RouteEditPage.css'

const LABELS = {
  name: 'Nombre',
  description: 'Descripción',
  start_time: 'Hora de inicio recomendada',
  is_preset: 'Ruta predefinida',
  place_ids: 'Paradas',
}

function toForm(route) {
  return {
    name: route.name ?? '',
    description: route.description ?? '',
    start_time: route.start_time?.slice(0, 5) ?? '',
    is_preset: route.is_preset ?? false,
    place_ids: (route.places ?? []).map(p => p.id),
  }
}

function validate(form) {
  return form.name.trim() ? {} : { name: 'El nombre es obligatorio' }
}

function toPatch(form, changed) {
  // El nombre va siempre: el backend responde 400 si no reconoce ningún campo
  const body = { name: form.name.trim() }
  if (changed.includes('description')) body.description = form.description.trim()
  if (changed.includes('start_time')) body.start_time = form.start_time || null
  if (changed.includes('is_preset')) body.is_preset = form.is_preset
  if (changed.includes('place_ids')) body.place_ids = form.place_ids
  return body
}

function RouteEditor({ initial, allPlaces }) {
  const { token } = useAuth()
  const { toast, confirm } = useFeedback()
  const navigate = useNavigate()
  const [route, setRoute] = useState(initial)
  const leaving = useRef(false)

  const { form, set, errors, error, ignored, saving, dirty, submit, discard, formRef } = useEditForm({
    initial,
    toForm,
    draftKey: `jahapa:draft:route:${initial.id}`,
    validate,
    save: (values, changed) => updateRoute(token, initial.id, toPatch(values, changed)),
    refetch: async () => {
      const fresh = await fetchRoute(token, initial.id)
      setRoute(fresh)
      return fresh
    },
  })

  const placesById = useMemo(
    () => new Map([...(route.places ?? []), ...allPlaces].map(p => [p.id, p])),
    [route, allPlaces],
  )
  const stops = form.place_ids.map(id => placesById.get(id) ?? { id, name: `Lugar #${id}` })

  async function handleDelete() {
    const ok = await confirm({
      title: 'Eliminar ruta',
      message: `“${route.name}” se elimina. Sus lugares no se borran. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar ruta',
    })
    if (!ok) return
    try {
      await deleteRoute(token, route.id)
      leaving.current = true
      toast('Ruta eliminada')
      navigate('/rutas', { replace: true })
    } catch (err) {
      toast(`No se pudo eliminar: ${err.message}`, 'error')
    }
  }

  return (
    <div className="editor">
      <PageHeader
        title={route.name}
        back={{ to: '/rutas', label: 'Rutas' }}
        actions={
          <button type="button" className="ui-btn ui-btn--danger-outline" onClick={handleDelete}>
            <Icon name="trash" size={15} />
            Eliminar
          </button>
        }
      />

      <form ref={formRef} className="editor-form" onSubmit={submit} noValidate>
        <EditorNotices error={error} ignored={ignored} labels={LABELS} />

        <div className="editor-grid">
          <div className="editor-col">
            <Card title="Información">
              <fieldset className="ui-fieldset" disabled={saving}>
                <div className="editor-fields">
                  <Field label={LABELS.name} error={errors.name} className="editor-span">
                    {props => <input {...props} value={form.name} required onChange={e => set({ name: e.target.value })} />}
                  </Field>
                  <Field label={LABELS.description} className="editor-span">
                    {props => (
                      <textarea
                        {...props}
                        rows={3}
                        placeholder="Opcional"
                        value={form.description}
                        onChange={e => set({ description: e.target.value })}
                      />
                    )}
                  </Field>
                  <Field label={LABELS.start_time}>
                    {props => <input {...props} type="time" value={form.start_time} onChange={e => set({ start_time: e.target.value })} />}
                  </Field>
                  <label className="route-preset">
                    <input type="checkbox" checked={form.is_preset} onChange={e => set({ is_preset: e.target.checked })} />
                    Ruta predefinida de la app
                  </label>
                </div>
              </fieldset>
            </Card>

            <Card title={`Paradas (${stops.length})`} subtitle="Arrastrá o usá las flechas para cambiar el orden">
              <RouteStops stops={stops} allPlaces={allPlaces} disabled={saving} onChange={ids => set({ place_ids: ids })} />
            </Card>
          </div>

          <Card className="route-map-card" title="Recorrido" subtitle="Orden de visita en línea recta, no sigue las calles">
            <RouteMap stops={stops} className="route-map" />
          </Card>
        </div>

        <SaveBar dirty={dirty} saving={saving} onDiscard={discard} />
      </form>

      <UnsavedGuard when={dirty} bypass={leaving} />
    </div>
  )
}

export default function RouteEditPage() {
  const { id } = useParams()
  const { token } = useAuth()
  const { data, error, reload } = useResource(useCallback(async () => {
    const [route, places] = await Promise.all([fetchRoute(token, id), fetchPlaces(token)])
    return { route, places }
  }, [token, id]))

  if (error) return <ErrorState title="No se pudo abrir la ruta" error={error} onRetry={reload} />
  if (!data) return <LoadingPage label="Cargando ruta…" />
  return <RouteEditor key={id} initial={data.route} allPlaces={data.places} />
}
