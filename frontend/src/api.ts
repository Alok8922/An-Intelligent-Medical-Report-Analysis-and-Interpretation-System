import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('med_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export interface LabMetric {
  test: string
  result: string
  numericValue: number
  referenceRange: string
  status: 'normal' | 'high' | 'low' | 'borderline'
  note?: string
}

export interface Report {
  id: string
  original_name: string
  category: string
  status: string
  findings: any
  created_at: string
}
