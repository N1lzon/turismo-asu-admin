import { useEffect, useRef, useState } from 'react'
import { useFeedback } from '../context/FeedbackContext'

const clean = value => (typeof value === 'string' ? value.trim() : value)

function isEqual(a, b) {
  return Array.isArray(a) ? a.join() === b.join() : clean(a) === clean(b)
}

function readDraft(key) {
  return JSON.parse(sessionStorage.getItem(key) ?? '{}')
}

/**
 * Formulario que envía solo lo que cambió y después relee el registro: el backend responde
 * ok aunque descarte campos, así que el ok no alcanza para decir "guardado".
 *
 * - `toForm(registro)`: valores del formulario
 * - `validate(form, changed)`: errores por campo
 * - `save(form, changed)`: hace el PUT
 * - `refetch()`: relee el registro
 * - `draftKey`: dónde resguardar lo editado si la sesión vence al guardar
 * - `sameValue(campo, enviado, guardado)`: comparación opcional
 */
export default function useEditForm({ initial, toForm, validate, save, refetch, sameValue, onSaved, draftKey }) {
  const { toast } = useFeedback()
  const [base, setBase] = useState(() => toForm(initial))
  const [form, setForm] = useState(() => ({ ...base, ...readDraft(draftKey) }))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [ignored, setIgnored] = useState([])
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)

  const changed = Object.keys(base).filter(key => !isEqual(form[key], base[key]))

  useEffect(() => { sessionStorage.removeItem(draftKey) }, [draftKey])

  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  function set(values) {
    setForm(current => ({ ...current, ...values }))
    // Sin crear un objeto nuevo si no hay error que limpiar: movería el foco al primer inválido
    const fixed = Object.keys(values).filter(key => errors[key])
    if (fixed.length) {
      setErrors(Object.fromEntries(Object.entries(errors).filter(([key]) => !fixed.includes(key))))
    }
  }

  function discard() {
    setForm(base)
    setErrors({})
    setError(null)
    setIgnored([])
  }

  async function submit(e) {
    e.preventDefault()
    if (saving || !changed.length) return

    const invalid = validate(form, changed)
    setErrors(invalid)
    if (Object.keys(invalid).length) return

    // Antes de enviar: un 401 desmonta el formulario en cuanto llega
    const draft = JSON.stringify(Object.fromEntries(changed.map(key => [key, form[key]])))
    setSaving(true)
    setError(null)
    setIgnored([])
    try {
      await save(form, changed)
      const fresh = await refetch().catch(() => null)
      if (!fresh) {
        setBase(form)
        toast('Se envió, pero no se pudo comprobar qué quedó guardado', 'warn')
      } else {
        const saved = toForm(fresh)
        const same = key => isEqual(form[key], saved[key]) || Boolean(sameValue?.(key, form[key], saved[key]))
        const lost = changed.filter(key => !same(key))
        setBase(saved)
        if (lost.length) {
          // Lo descartado queda en pantalla, marcado como pendiente
          setForm({ ...saved, ...Object.fromEntries(lost.map(key => [key, form[key]])) })
          setIgnored(lost)
        } else {
          setForm(saved)
          toast('Cambios guardados')
        }
      }
      onSaved?.()
    } catch (err) {
      if (err.status === 401) sessionStorage.setItem(draftKey, draft)
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return { form, set, errors, error, ignored, saving, dirty: changed.length > 0, submit, discard, formRef }
}
