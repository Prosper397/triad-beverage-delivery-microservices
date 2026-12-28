import { PositionError } from '../utils/geolocation'
import type { ApiError } from './http'

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'message' in value
  )
}

export function getErrorMessage(value: unknown, fallback: string): string {
  if (isApiError(value) && value.message.trim()) {
    return value.message
  }
  if (value instanceof PositionError) return value.message
  return fallback
}
