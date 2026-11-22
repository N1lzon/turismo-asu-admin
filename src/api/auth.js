import { request } from './client'

export async function loginRequest(username, password) {
  const data = await request('/admin/auth/login', {
    method: 'POST',
    body: new URLSearchParams({ username, password }),
  })
  return data.access_token
}
