import { API_URL } from './config'

export const SESSION_EXPIRED = 'jahapa:session-expired'

export class ApiError extends Error {
  constructor(message, status = null) {
    super(message)
    this.status = status
  }
}

function errorMessage(status, detail) {
  if (typeof detail === 'string') return detail
  if (status === 422) return 'El servidor rechazó los datos enviados'
  if (status >= 500) return `El servidor respondió con un error (${status})`
  return `La solicitud falló (${status})`
}

export async function request(path, { token, method = 'GET', json, body, timeout } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (json !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: json !== undefined ? JSON.stringify(json) : body,
      signal: timeout ? AbortSignal.timeout(timeout) : undefined,
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor')
  }

  const data = await res.json().catch(() => null)
  if (res.ok) return data

  // Un 401 sin token es un login fallido, no una sesión vencida
  if (res.status === 401 && token) {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED, { detail: token }))
  }
  throw new ApiError(errorMessage(res.status, data?.detail), res.status)
}
