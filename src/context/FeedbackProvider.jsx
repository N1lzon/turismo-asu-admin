import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import Icon from '../components/ui/Icon'
import { FeedbackContext } from './FeedbackContext'

const DURATION_MS = { success: 3500, warn: 7000, error: 7000 }

export default function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [question, setQuestion] = useState(null)
  const nextId = useRef(0)
  const region = useRef(null)

  const dismiss = useCallback(id => setToasts(list => list.filter(t => t.id !== id)), [])

  const toast = useCallback((message, tone = 'success') => {
    const id = ++nextId.current
    setToasts(list => [...list, { id, message, tone }].slice(-3))
    setTimeout(() => dismiss(id), DURATION_MS[tone])
  }, [dismiss])

  const confirm = useCallback(
    options => new Promise(resolve => setQuestion({ ...options, resolve })),
    [],
  )

  // Reabrir el popover lo sube por encima de cualquier <dialog> modal
  useLayoutEffect(() => {
    const el = region.current
    if (!el?.showPopover) return
    if (el.matches(':popover-open')) el.hidePopover()
    if (toasts.length) el.showPopover()
  }, [toasts])

  function answer(value) {
    question.resolve(value)
    setQuestion(null)
  }

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <div ref={region} popover="manual" className="ui-toasts" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`ui-toast ui-toast--${t.tone}`}>
            <Icon name={t.tone === 'success' ? 'check' : 'alert'} />
            <span>{t.message}</span>
            <button type="button" className="ui-icon-btn" onClick={() => dismiss(t.id)} aria-label="Descartar aviso">
              <Icon name="close" size={15} />
            </button>
          </div>
        ))}
      </div>

      {question && (
        <ConfirmDialog {...question} onConfirm={() => answer(true)} onCancel={() => answer(false)} />
      )}
    </FeedbackContext.Provider>
  )
}
