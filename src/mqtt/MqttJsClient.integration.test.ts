/**
 * AP1 – Integrationstest des `MqttJsClient` gegen einen ECHTEN Broker.
 *
 * Läuft nur, wenn die Umgebungsvariable `MQTT_WS_URL` gesetzt ist; sonst wird er übersprungen
 * (`npm test` braucht also keinen Broker). Mit dem lokalen Mosquitto aus `docker-compose.yml`:
 *
 *   docker compose up -d
 *   MQTT_WS_URL=ws://localhost:9001 npm test
 *
 * Die Tests verwenden ein eindeutiges Topic-Präfix und räumen retained Nachrichten wieder auf.
 */
import { afterEach, describe, expect, it } from 'vitest'
import type { ConnectionOptions, MqttMessage } from '../contracts'
import { MqttJsClient } from './MqttJsClient'

const BROKER_URL = process.env.MQTT_WS_URL

const clients: MqttJsClient[] = []

function newClient(): MqttJsClient {
  const client = new MqttJsClient()
  clients.push(client)
  return client
}

function options(overrides: Partial<ConnectionOptions> = {}): ConnectionOptions {
  return {
    brokerUrl: BROKER_URL ?? 'ws://localhost:9001',
    clientId: `kdp-test-${Math.random().toString(36).slice(2, 10)}`,
    keepAliveSeconds: 30,
    cleanSession: true,
    autoReconnect: false,
    ...overrides,
  }
}

/** Wartet auf die erste Nachricht, die `predicate` erfüllt. */
function nextMessage(
  client: MqttJsClient,
  predicate: (m: MqttMessage) => boolean = () => true,
  timeoutMs = 5_000,
): Promise<MqttMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      off()
      reject(new Error('Keine Nachricht innerhalb des Zeitlimits empfangen'))
    }, timeoutMs)
    const off = client.onMessage((message) => {
      if (!predicate(message)) return
      clearTimeout(timer)
      off()
      resolve(message)
    })
  })
}

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

describe.skipIf(!BROKER_URL)('MqttJsClient gegen echten Broker', () => {
  const prefix = `kdp2026/test/${Math.random().toString(36).slice(2, 10)}`

  afterEach(async () => {
    await Promise.all(clients.splice(0).map((c) => c.disconnect()))
  })

  it('verbindet, abonniert und empfängt die eigene Nachricht', async () => {
    const client = newClient()
    await client.connect(options())
    expect(client.getStatus()).toBe('connected')
    await client.subscribe({ topicFilter: `${prefix}/echo`, qos: 1 })

    const received = nextMessage(client, (m) => m.topic === `${prefix}/echo`)
    await client.publish({ topic: `${prefix}/echo`, payload: 'hallo', qos: 1, retain: false })
    const message = await received

    expect(text(message.payload)).toBe('hallo')
    expect(message.qos).toBe(1)
    expect(message.retain).toBe(false)
    expect(message.payload).toBeInstanceOf(Uint8Array)
  })

  it('liefert zwischen zwei Clients Nachrichten aus und kennzeichnet retained Nachrichten', async () => {
    const publisher = newClient()
    await publisher.connect(options())
    await publisher.publish({ topic: `${prefix}/retained`, payload: '42', qos: 1, retain: true })

    const subscriber = newClient()
    await subscriber.connect(options())
    const received = nextMessage(subscriber, (m) => m.topic === `${prefix}/retained`)
    await subscriber.subscribe({ topicFilter: `${prefix}/+`, qos: 0 })
    const message = await received

    expect(text(message.payload)).toBe('42')
    expect(message.retain).toBe(true)

    // Aufräumen: leere retained Nachricht löscht sie im Broker.
    await publisher.publish({ topic: `${prefix}/retained`, payload: '', qos: 1, retain: true })
  })

  it('beendet ein Abo mit unsubscribe()', async () => {
    const client = newClient()
    await client.connect(options())
    await client.subscribe({ topicFilter: `${prefix}/abo`, qos: 0 })
    await client.unsubscribe(`${prefix}/abo`)

    const seen: MqttMessage[] = []
    client.onMessage((m) => seen.push(m))
    await client.publish({ topic: `${prefix}/abo`, payload: 'x', qos: 1, retain: false })
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(client.getSubscriptions()).toEqual([])
    expect(seen).toEqual([])
  })

  it('meldet einen nicht erreichbaren Broker verständlich', async () => {
    const client = newClient()

    await expect(client.connect(options({ brokerUrl: 'ws://localhost:1' }))).rejects.toThrow(
      'Broker nicht erreichbar',
    )

    expect(client.getStatus()).toBe('error')
    expect(client.getLastError()).toBe('Broker nicht erreichbar')
  })

  it('ist nach disconnect() "disconnected" und kann danach erneut verbinden', async () => {
    const client = newClient()
    await client.connect(options())

    await client.disconnect()
    expect(client.getStatus()).toBe('disconnected')

    await client.connect(options())
    expect(client.getStatus()).toBe('connected')
  })

  it('stellt Abos nach einer neuen Verbindung wieder her', async () => {
    const client = newClient()
    await client.connect(options())
    await client.subscribe({ topicFilter: `${prefix}/restore`, qos: 1 })
    await client.disconnect()

    await client.connect(options())
    const received = nextMessage(client, (m) => m.topic === `${prefix}/restore`)
    const other = newClient()
    await other.connect(options())
    await other.publish({ topic: `${prefix}/restore`, payload: 'wieder da', qos: 1, retain: false })

    expect(text((await received).payload)).toBe('wieder da')
  })
})
