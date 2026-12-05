/**
 * AP2 – Interpretiert einen rohen Payload.
 *
 * Reihenfolge:
 *  1. Ist der Payload gültiges UTF-8 UND gültiges JSON?  → format 'json'  (display eingerückt)
 *  2. Ist der Payload gültiges UTF-8?                    → format 'text'
 *  3. sonst                                              → format 'binary' (display als Hex)
 *  Zusätzlich: Ist der (getrimmte) Text eine Zahl, wird `numeric` gesetzt.
 */
import type { DecodedPayload } from '../contracts'
import { notImplemented } from '../app/notImplemented'

export function decodePayload(_payload: Uint8Array): DecodedPayload {
  // TODO(AP2): Tipp: new TextDecoder('utf-8', { fatal: true })
  notImplemented('decodePayload (AP2)')
}
