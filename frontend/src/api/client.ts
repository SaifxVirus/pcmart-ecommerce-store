// Simple: API client (axios) for development
import axios from 'axios'

const envUrl = (import.meta as any).env?.VITE_API_BASE_URL
const defaultHost = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:5000` : 'http://localhost:5000'
const baseURL = envUrl && !envUrl.includes('localhost') ? envUrl : defaultHost

export const API_BASE = baseURL

export const api = axios.create({
  baseURL,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
