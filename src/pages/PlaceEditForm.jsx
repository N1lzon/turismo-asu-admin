import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useFeedback } from '../context/FeedbackContext'
import { deletePlace, fetchPlace, updatePlace } from '../api/places'
import useEditForm from '../hooks/useEditForm'
import useResource from '../hooks/useResource'
import { CATEGORIES } from '../lib/categories'
import { hasCoords } from '../lib/format'
import { PLACE_LABELS, readHours, samePlaceValue, writeHours, toPlaceForm, toPlacePatch, validatePlace } from '../lib/placeForm'
import EditorNotices from '../components/editor/EditorNotices'
import SaveBar from '../components/editor/SaveBar'
import UnsavedGuard from '../components/UnsavedGuard'
import LocationPicker from '../components/map/LocationPicker'
import Card from '../components/ui/Card'
import Field from '../components/ui/Field'
import Icon from '../components/ui/Icon'
import { ErrorState, LoadingPage } from '../components/ui/States'
import PlaceHoursEditor from './PlaceHoursEditor'
import PlacePhotos from './PlacePhotos'
import '../components/editor/Editor.css'
import './PlaceEditForm.css'

function PlaceEditor({ initial, renderHeader, onDeleted, onSaved, onDirtyChange }) {
  const { token } = useAuth()
  const { toast, confirm } = useFeedback()
  const [place, setPlace] = useState(initial)
  const leaving = useRef(false)

  const { form, set, errors, error, ignored, saving, dirty, submit, discard, formRef } = useEditForm({
    initial,
    toForm: toPlaceForm,
    validate: validatePlace,
    save: (values, changed) => updatePlace(token, initial.id, toPlacePatch(values, changed)),
    refetch: async () => {
      const fresh = await fetchPlace(token, initial.id)
      setPlace(fresh)
      return fresh
    },
    draftKey: `jahapa:draft:place:${initial.id}`,
    sameValue: samePlaceValue,
    onSaved,
  })

  useEffect(() => { onDirtyChange?.(dirty) }, [dirty, onDirtyChange])

  async function handleDelete() {
    const ok = await confirm({
      title: 'Eliminar lugar',
      message: `“${place.name}” se elimina junto con sus fotos y sale de las rutas que lo incluyen. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar lugar',
    })
    if (!ok) return
    try {
      await deletePlace(token, place.id)
      leaving.current = true
      toast('Lugar eliminado')
      onDeleted()
    } catch (err) {
      toast(`No se pudo eliminar: ${err.message}`, 'error')
    }
  }

  const input = (key, inputProps) => props => (
    <input {...props} {...inputProps} value={form[key]} onChange={e => set({ [key]: e.target.value })} />
  )

  const actions = (
    <>
      {hasCoords(place) && (
        <a
          className="ui-btn ui-btn--secondary"
          href={`https://maps.google.com/?q=${encodeURIComponent(place.name)}&ll=${place.lat},${place.lng}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="external" size={15} />
          Ver en mapa
        </a>
      )}
      <button type="button" className="ui-btn ui-btn--danger-outline" onClick={handleDelete}>
        <Icon name="trash" size={15} />
        Eliminar
      </button>
    </>
  )

  // Una categoría importada fuera de la lista se muestra tal cual, no como Gastronomía
  const knownCategory = CATEGORIES.some(c => c.key === form.category)

  return (
    <div className="editor">
      {renderHeader(place, actions)}

      {/* noValidate: los errores los mostramos junto a cada campo */}
      <form ref={formRef} className="editor-form" onSubmit={submit} noValidate>
        <EditorNotices error={error} ignored={ignored} labels={PLACE_LABELS} />

        <div className="editor-grid">
          <div className="editor-col">
            <Card title="Información">
              <fieldset className="ui-fieldset" disabled={saving}>
                <div className="editor-fields">
                  <Field label={PLACE_LABELS.name} error={errors.name} className="editor-span">
                    {input('name', { required: true })}
                  </Field>
                  <Field label={PLACE_LABELS.category}>
                    {props => (
                      <select {...props} value={form.category} onChange={e => set({ category: e.target.value })}>
                        {!knownCategory && <option value={form.category} disabled>{form.category || 'Sin categoría'}</option>}
                        {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                      </select>
                    )}
                  </Field>
                  <Field label={PLACE_LABELS.phone}>
                    {input('phone', { type: 'tel', placeholder: 'Opcional' })}
                  </Field>
                  <Field label={PLACE_LABELS.address} className="editor-span">
                    {input('address', { placeholder: 'Opcional' })}
                  </Field>
                  <Field label={PLACE_LABELS.website} error={errors.website} className="editor-span">
                    {input('website', { inputMode: 'url', placeholder: 'Opcional' })}
                  </Field>
                  <Field label={PLACE_LABELS.rating} error={errors.rating}>
                    {input('rating', { type: 'number', step: '0.1', min: '0', max: '5', placeholder: '0.0 – 5.0' })}
                  </Field>
                  <Field label={PLACE_LABELS.total_ratings} error={errors.total_ratings}>
                    {input('total_ratings', { type: 'number', step: '1', min: '0', placeholder: '0' })}
                  </Field>
                </div>
              </fieldset>
            </Card>

            <Card title="Horario" subtitle="Lo que la app muestra para cada día">
              <fieldset className="ui-fieldset" disabled={saving}>
                <PlaceHoursEditor
                  rows={readHours(form.opening_hours)}
                  error={errors.opening_hours}
                  onChange={rows => set({ opening_hours: writeHours(rows) })}
                />
              </fieldset>
            </Card>

            <PlacePhotos place={place} onChanged={onSaved} />
          </div>

          <Card title="Ubicación" subtitle="Arrastrá el pin o hacé clic en el mapa">
            <LocationPicker lat={form.lat} lng={form.lng} disabled={saving} onChange={set} />
            <fieldset className="ui-fieldset place-coords" disabled={saving}>
              <div className="editor-fields">
                <Field label={PLACE_LABELS.lat} error={errors.lat}>
                  {input('lat', { type: 'number', step: 'any', placeholder: 'ej. -25.2867' })}
                </Field>
                <Field label={PLACE_LABELS.lng} error={errors.lng}>
                  {input('lng', { type: 'number', step: 'any', placeholder: 'ej. -57.647' })}
                </Field>
              </div>
            </fieldset>
          </Card>
        </div>

        <SaveBar dirty={dirty} saving={saving} onDiscard={discard} />
      </form>

      <UnsavedGuard when={dirty} bypass={leaving} />
    </div>
  )
}

export default function PlaceEditForm({ id, ...props }) {
  const { token } = useAuth()
  const { data, error, reload } = useResource(useCallback(() => fetchPlace(token, id), [token, id]))

  if (error) return <ErrorState title="No se pudo abrir el lugar" error={error} onRetry={reload} />
  if (!data) return <LoadingPage label="Cargando lugar…" />
  return <PlaceEditor key={id} initial={data} {...props} />
}
