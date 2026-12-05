/**
 * AP5 – Datenmodell der Dashboard-Kacheln und reine Auswertungslogik.
 *
 * Interne Schnittstelle von AP5 (wird von keinem anderen Arbeitspaket genutzt).
 */
import type { DecodedPayload, QoS } from '../../contracts'
import { notImplemented } from '../../app/notImplemented'

interface TileBase {
  id: string
  title: string
  /** Genaues Topic ohne Wildcards, dessen letzter Wert angezeigt wird. */
  topic: string
  /** Optional: Feld eines JSON-Payloads, Ebenen mit Punkt getrennt (z. B. `wetter.temp`). */
  jsonPath?: string
  /** Nach so vielen Sekunden ohne neue Nachricht gilt der Wert als veraltet. */
  staleAfterSeconds: number
}

export interface ValueTile extends TileBase {
  type: 'value'
  unit?: string
}

export interface SwitchTile extends TileBase {
  type: 'switch'
  /** Topic, auf das beim Schalten veröffentlicht wird. */
  commandTopic: string
  onPayload: string
  offPayload: string
  qos: QoS
  retain: boolean
}

export interface TrafficLightTile extends TileBase {
  type: 'trafficLight'
  /** Ab diesem Wert (einschließlich) gelb. */
  warnFrom: number
  /** Ab diesem Wert (einschließlich) rot. Muss >= warnFrom sein. */
  alarmFrom: number
}

export type Tile = ValueTile | SwitchTile | TrafficLightTile

export type TrafficLightColor = 'green' | 'yellow' | 'red'

/** Liefert den anzuzeigenden Wert (ggf. das JSON-Feld) oder `undefined`, wenn es ihn nicht gibt. */
export function extractValue(_payload: DecodedPayload, _jsonPath?: string): string | undefined {
  // TODO(AP5)
  notImplemented('extractValue (AP5)')
}

export function trafficLightColor(_value: number, _tile: TrafficLightTile): TrafficLightColor {
  // TODO(AP5)
  notImplemented('trafficLightColor (AP5)')
}

/** `receivedAt` und `now` in Millisekunden seit 1970. */
export function isStale(_receivedAt: number, _staleAfterSeconds: number, _now: number): boolean {
  // TODO(AP5)
  notImplemented('isStale (AP5)')
}
