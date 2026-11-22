import { request } from './client'

export const fetchRoutes = (token) =>
  request('/admin/routes', { token })

export const fetchRoute = (token, id) =>
  request(`/admin/routes/${id}`, { token })

export const updateRoute = (token, id, body) =>
  request(`/admin/routes/${id}`, { token, method: 'PUT', json: body })

export const deleteRoute = (token, id) =>
  request(`/admin/routes/${id}`, { token, method: 'DELETE' })

export const createRoute = (token, body) =>
  request('/admin/routes', { token, method: 'POST', json: body })
