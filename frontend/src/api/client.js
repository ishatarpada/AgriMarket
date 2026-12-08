import axios from 'axios'

function getCookie(name) {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop().split(';').shift()
  return ''
}

export function asArray(value) {
  return Array.isArray(value) ? value : []
}

const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase()
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = getCookie('csrftoken')
    if (csrfToken) {
      config.headers['X-CSRFToken'] = csrfToken
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    const contentType = response.headers?.['content-type'] || ''
    if (
      typeof response.data === 'string' &&
      (contentType.includes('text/html') || response.data.trimStart().startsWith('<'))
    ) {
      return Promise.reject(new Error('API returned HTML instead of JSON. Check backend proxy URL.'))
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login/')) {
      window.dispatchEvent(new CustomEvent('agrimarket:session-expired'))
    }
    return Promise.reject(error)
  },
)

export default api
