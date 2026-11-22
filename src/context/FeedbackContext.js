import { createContext, useContext } from 'react'

export const FeedbackContext = createContext(null)

/** `toast(mensaje, tono)` y `await confirm({ title, message, confirmLabel })`. */
export function useFeedback() {
  return useContext(FeedbackContext)
}
