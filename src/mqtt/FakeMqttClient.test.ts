/**
 * AP1 – Tests gegen die Schnittstelle `MqttClient`.
 *
 * Die Tests laufen gegen den FakeMqttClient, weil sie keinen echten Broker brauchen.
 * Das gleiche Verhalten muss der MqttJsClient zeigen (manuell gegen einen Broker prüfen,
 * optional: Integrationstest gegen einen lokalen Mosquitto).
 *
 * Ersetzt jedes `it.todo` durch einen echten Test (`it(..., () => { ... })`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConnectionOptions, ConnectionStatus } from '../contracts'
import { FAKE_CONNECT_DELAY_MS, FakeMqttClient } from './FakeMqttClient'

const options = (brokerUrl = 'ws://localhost:9001'): ConnectionOptions => ({
  brokerUrl,
  clientId: 'test-client',
  keepAliveSeconds: 30,
  cleanSession: true,
  autoReconnect: false,
})

describe('FakeMqttClient', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('Verbindungszustand', () => {
    it('ist nach dem Erzeugen "disconnected"', () => {
      const client = new FakeMqttClient()

      expect(client.getStatus()).toBe('disconnected')
      expect(client.getLastError()).toBeNull()
    })

    it('durchläuft bei connect() die Zustände connecting → connected und benachrichtigt die Listener', async () => {
      const client = new FakeMqttClient()
      const seen: ConnectionStatus[] = []
      client.onStatusChange((status) => seen.push(status))

      const connecting = client.connect(options())
      expect(client.getStatus()).toBe('connecting')

      await vi.advanceTimersByTimeAsync(FAKE_CONNECT_DELAY_MS)
      await connecting

      expect(client.getStatus()).toBe('connected')
      expect(seen).toEqual(['connecting', 'connected'])
    })

    it('geht bei einer brokerUrl mit "fail" in den Zustand "error" und connect() rejected', async () => {
      const client = new FakeMqttClient()

      const connecting = client.connect(options('ws://fail.example:9001'))
      const outcome = expect(connecting).rejects.toThrow('Verbindung fehlgeschlagen')
      await vi.advanceTimersByTimeAsync(FAKE_CONNECT_DELAY_MS)
      await outcome

      expect(client.getStatus()).toBe('error')
      expect(client.getLastError()).toContain('Verbindung fehlgeschlagen')
    })

    it('ist nach disconnect() wieder "disconnected"', async () => {
      const client = new FakeMqttClient()
      const connecting = client.connect(options())
      await vi.advanceTimersByTimeAsync(FAKE_CONNECT_DELAY_MS)
      await connecting

      await client.disconnect()

      expect(client.getStatus()).toBe('disconnected')
    })

    it('ruft einen abgemeldeten Listener (Rückgabewert von onStatusChange) nicht mehr auf', async () => {
      const client = new FakeMqttClient()
      const listener = vi.fn()
      const unsubscribe = client.onStatusChange(listener)

      unsubscribe()
      await client.disconnect()
      const connecting = client.connect(options())
      await vi.advanceTimersByTimeAsync(FAKE_CONNECT_DELAY_MS)
      await connecting

      expect(listener).not.toHaveBeenCalled()
    })
  })

  describe('Abonnements', () => {
    it.todo('nimmt ein neues Abo in getSubscriptions() auf und benachrichtigt onSubscriptionsChange')
    it.todo('aktualisiert bei erneutem subscribe() mit gleichem Filter nur die QoS (kein Duplikat)')
    it.todo('entfernt ein Abo bei unsubscribe()')
    it.todo('liefert dieselbe Array-Referenz aus getSubscriptions(), solange sich nichts ändert')
  })

  describe('Nachrichten', () => {
    it.todo('liefert nur Nachrichten zu Topics, die zu einem aktiven Abo passen')
    it.todo('vergibt jeder Nachricht eine eindeutige id')
    it.todo('publish() auf ein abonniertes Topic kommt als Echo über onMessage zurück')
    it.todo('publish() im Zustand "disconnected" rejected')
  })
})
