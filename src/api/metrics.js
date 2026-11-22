import { request } from './client'

export const fetchMetrics = (token) =>
  request('/admin/metrics', { token })

export const updateMetrics = (token, data) =>
  request('/admin/metrics', { token, method: 'PUT', json: data })
