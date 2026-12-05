import type { DecodedPayload, MessageStore, MqttMessage } from '../../contracts'

export interface ChartPoint {
  x: number
  y: number
  value: number
}

export interface ChartScale {
  points: ChartPoint[]
  min: number | null
  max: number | null
}

export function formatMessageTime(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return '—'
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestamp))
}

export function truncatePayloadPreview(value: string, maxLength = 96): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  const limit = Math.max(0, Math.floor(maxLength))
  if (normalized.length <= limit) return normalized
  if (limit === 0) return ''
  if (limit === 1) return '…'
  return `${normalized.slice(0, limit - 1)}…`
}

export function decodeMessagePayload(
  store: Pick<MessageStore, 'decodePayload'>,
  message: MqttMessage,
): DecodedPayload {
  try {
    return store.decodePayload(message)
  } catch {
    let text: string
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(message.payload)
    } catch {
      return {
        format: 'binary',
        display: Array.from(message.payload, (byte) => byte.toString(16).padStart(2, '0')).join(' '),
      }
    }

    const trimmed = text.trim()
    const numeric = trimmed.length > 0 ? Number(trimmed) : Number.NaN
    try {
      const json: unknown = JSON.parse(text)
      return {
        format: 'json',
        display: JSON.stringify(json, null, 2),
        json,
        ...(Number.isFinite(numeric) ? { numeric } : {}),
      }
    } catch {
      return {
        format: 'text',
        display: text,
        ...(Number.isFinite(numeric) ? { numeric } : {}),
      }
    }
  }
}

export function scaleChartValues(
  values: readonly number[],
  width: number,
  height: number,
  padding = 36,
): ChartScale {
  const finiteValues = values.filter(Number.isFinite)
  if (finiteValues.length === 0) return { points: [], min: null, max: null }

  const min = Math.min(...finiteValues)
  const max = Math.max(...finiteValues)
  const inset = Math.min(Math.max(0, padding), Math.max(0, Math.min(width, height) / 2))
  const plotWidth = Math.max(0, width - inset * 2)
  const plotHeight = Math.max(0, height - inset * 2)
  const range = max - min

  return {
    min,
    max,
    points: finiteValues.map((value, index) => ({
      x: finiteValues.length === 1 ? width / 2 : inset + (index / (finiteValues.length - 1)) * plotWidth,
      y: range === 0 ? inset + plotHeight / 2 : inset + ((max - value) / range) * plotHeight,
      value,
    })),
  }
}
