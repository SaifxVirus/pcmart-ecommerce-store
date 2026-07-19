import axios from 'axios'

export const mockApi = axios.create({
  baseURL: 'http://localhost:5000',
})

mockApi.interceptors.request.use((config) => {
  config.headers = config.headers || {}
  config.headers['X-Mock-Request'] = 'true'
  return config
})
