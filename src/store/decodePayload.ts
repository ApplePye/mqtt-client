/**
 * AP2 – Interpretiert einen rohen Payload.
 *
 * Reihenfolge:
 *  1. Gültiges UTF-8 und gültiges JSON → format 'json'
 *  2. Gültiges UTF-8 → format 'text'
 *  3. Ungültiges UTF-8 → format 'binary'
 * Zusätzlich werden numerische Werte erkannt.
 */
import type { DecodedPayload } from '../contracts'

export function decodePayload(payload: Uint8Array): DecodedPayload {
  let text: string

  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(payload)
  } catch {
    return {
      format: 'binary',
      display: Array.from(payload)
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join(' '),
    }
  }

  const trimmed = text.trim()
  const numeric = Number(trimmed)

  const numericField =
    trimmed !== '' && Number.isFinite(numeric)
      ? { numeric }
      : {}

  try {
    const json: unknown = JSON.parse(text)

    return {
      format: 'json',
      display: JSON.stringify(json, null, 2),
      json,
      ...numericField,
    }
  } catch {
    return {
      format: 'text',
      display: text,
      ...numericField,
    }
  }
}