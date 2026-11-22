import { request } from './client'

export const fetchPlaces = (token, options) =>
  request('/admin/places', { token, ...options })

export const fetchPlace = (token, id) =>
  request(`/admin/places/${id}`, { token })

export const updatePlace = (token, id, body) =>
  request(`/admin/places/${id}`, { token, method: 'PUT', json: body })

export const deletePlace = (token, id) =>
  request(`/admin/places/${id}`, { token, method: 'DELETE' })

export const uploadPhoto = (token, id, file) => {
  const form = new FormData()
  form.append('file', file)
  return request(`/admin/places/${id}/photos`, { token, method: 'POST', body: form })
}

export const deletePhoto = (token, id, url) =>
  request(`/admin/places/${id}/photos`, { token, method: 'DELETE', json: { url } })

export const fetchNearbyPlaces = (lat, lng, radius) =>
  request(`/places/nearby?${new URLSearchParams({ lat, lng, radius })}`)
