/**
 * AP2 – Fake-Implementierung von `MessageStore` (Meilenstein 1!)
 *
 * Zweck: AP4 kann die Nachrichtenansicht bauen, BEVOR der echte Store fertig ist.
 * Aktiv mit `npm run dev:fakes`.
 *
 * Soll-Verhalten:
 *  - Enthält von Anfang an ca. 20 fest codierte Beispielnachrichten auf mehreren Ebenen
 *    (z. B. haus/kueche/temperatur, haus/garten/wetter, geraete/sensor42/raw) mit
 *    Text-, JSON-, Zahlen- und Binär-Payloads, und einen passenden, fest codierten Topic-Baum.
 *  - add() hängt Nachrichten einfach vorne an (ohne Kapazitätsgrenze, ohne Baum-Aktualisierung
 *    ist ok) und benachrichtigt die Listener.
 *  - query()/getHistory() dürfen stark vereinfacht sein (z. B. nur exakter Topic-Vergleich).
 *  - decodePayload() darf naiv sein (TextDecoder + JSON.parse-Versuch).
 */
import type {
  DecodedPayload,
  ExportFormat,
  MessageQuery,
  MessageStore,
  MessageStoreSnapshot,
  MqttMessage,
  Unsubscribe,
} from '../contracts'

const encoder = new TextEncoder()
const now = Date.now()

const FAKE_MESSAGES: MqttMessage[] = [
  {
    id: 'msg-001',
    topic: 'haus/kueche/temperatur',
    payload: encoder.encode('23.5'),
    qos: 0,
    retain: false,
    receivedAt: now,
  },
  {
    id: 'msg-002',
    topic: 'haus/kueche/luftfeuchtigkeit',
    payload: encoder.encode('45'),
    qos: 1,
    retain: false,
    receivedAt: now - 1000,
  },
  {
    id: 'msg-003',
    topic: 'haus/garten/wetter',
    payload: encoder.encode(
      '{"temperature": 18, "humidity": 65}'
    ),
    qos: 1,
    retain: true,
    receivedAt: now - 2000,
  },
  {
    id: 'msg-004',
    topic: 'geraete/sensor42/status',
    payload: encoder.encode('online'),
    qos: 0,
    retain: true,
    receivedAt: now - 3000,
  },
  {
    id: 'msg-005',
    topic: 'geraete/sensor42/raw',
    payload: new Uint8Array([0x0a, 0xff, 0x13]),
    qos: 2,
    retain: false,
    receivedAt: now - 4000,
  },
    {
    id: 'msg-006',
    topic: 'haus/kueche/temperatur',
    payload: encoder.encode('22.8'),
    qos: 0,
    retain: false,
    receivedAt: now - 5000,
  },
  {
    id: 'msg-007',
    topic: 'haus/wohnzimmer/temperatur',
    payload: encoder.encode('21.4'),
    qos: 1,
    retain: false,
    receivedAt: now - 6000,
  },
  {
    id: 'msg-008',
    topic: 'haus/wohnzimmer/licht',
    payload: encoder.encode('ON'),
    qos: 1,
    retain: true,
    receivedAt: now - 7000,
  },
  {
    id: 'msg-009',
    topic: 'haus/garten/wetter',
    payload: encoder.encode('{"temperature":17,"humidity":70}'),
    qos: 1,
    retain: false,
    receivedAt: now - 8000,
  },
  {
    id: 'msg-010',
    topic: 'haus/garten/bodenfeuchtigkeit',
    payload: encoder.encode('38'),
    qos: 0,
    retain: false,
    receivedAt: now - 9000,
  },
  {
    id: 'msg-011',
    topic: 'geraete/sensor42/status',
    payload: encoder.encode('offline'),
    qos: 1,
    retain: false,
    receivedAt: now - 10000,
  },
  {
    id: 'msg-012',
    topic: 'geraete/sensor42/batterie',
    payload: encoder.encode('87'),
    qos: 0,
    retain: false,
    receivedAt: now - 11000,
  },
  {
    id: 'msg-013',
    topic: 'geraete/sensor43/status',
    payload: encoder.encode('online'),
    qos: 1,
    retain: true,
    receivedAt: now - 12000,
  },
  {
    id: 'msg-014',
    topic: 'geraete/sensor43/raw',
    payload: new Uint8Array([0xff, 0x00, 0xab]),
    qos: 2,
    retain: false,
    receivedAt: now - 13000,
  },
  {
    id: 'msg-015',
    topic: 'haus/kueche/temperatur',
    payload: encoder.encode('22.1'),
    qos: 0,
    retain: false,
    receivedAt: now - 14000,
  },
  {
    id: 'msg-016',
    topic: 'system/status',
    payload: encoder.encode('running'),
    qos: 1,
    retain: true,
    receivedAt: now - 15000,
  },
  {
    id: 'msg-017',
    topic: 'system/metrics',
    payload: encoder.encode('{"cpu":24,"memory":512}'),
    qos: 0,
    retain: false,
    receivedAt: now - 16000,
  },
  {
    id: 'msg-018',
    topic: 'system/logs/error',
    payload: encoder.encode('Connection timeout'),
    qos: 2,
    retain: false,
    receivedAt: now - 17000,
  },
  {
    id: 'msg-019',
    topic: 'haus/wohnzimmer/licht',
    payload: encoder.encode('OFF'),
    qos: 1,
    retain: false,
    receivedAt: now - 18000,
  },
  {
    id: 'msg-020',
    topic: 'haus/kueche/luftfeuchtigkeit',
    payload: encoder.encode('42'),
    qos: 0,
    retain: false,
    receivedAt: now - 19000,
  },
 ]

const INITIAL_SNAPSHOT: MessageStoreSnapshot = {
  messages: FAKE_MESSAGES,
  topicTree: {
    name: '',
    fullTopic: '',
    messageCount: 0,
    totalMessageCount: 20,
    children: [
      {
        name: 'geraete',
        fullTopic: 'geraete',
        messageCount: 0,
        totalMessageCount: 6,
        children: [
          {
            name: 'sensor42',
            fullTopic: 'geraete/sensor42',
            messageCount: 0,
            totalMessageCount: 4,
            children: [
              {
                name: 'batterie',
                fullTopic: 'geraete/sensor42/batterie',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[11],
                children: [],
              },
              {
                name: 'raw',
                fullTopic: 'geraete/sensor42/raw',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[4],
                children: [],
              },
              {
                name: 'status',
                fullTopic: 'geraete/sensor42/status',
                messageCount: 2,
                totalMessageCount: 2,
                lastMessage: FAKE_MESSAGES[3],
                children: [],
              },
            ],
          },
          {
            name: 'sensor43',
            fullTopic: 'geraete/sensor43',
            messageCount: 0,
            totalMessageCount: 2,
            children: [
              {
                name: 'raw',
                fullTopic: 'geraete/sensor43/raw',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[13],
                children: [],
              },
              {
                name: 'status',
                fullTopic: 'geraete/sensor43/status',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[12],
                children: [],
              },
            ],
          },
        ],
      },
      {
        name: 'haus',
        fullTopic: 'haus',
        messageCount: 0,
        totalMessageCount: 11,
        children: [
          {
            name: 'garten',
            fullTopic: 'haus/garten',
            messageCount: 0,
            totalMessageCount: 3,
            children: [
              {
                name: 'bodenfeuchtigkeit',
                fullTopic: 'haus/garten/bodenfeuchtigkeit',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[9],
                children: [],
              },
              {
                name: 'wetter',
                fullTopic: 'haus/garten/wetter',
                messageCount: 2,
                totalMessageCount: 2,
                lastMessage: FAKE_MESSAGES[2],
                children: [],
              },
            ],
          },
          {
            name: 'kueche',
            fullTopic: 'haus/kueche',
            messageCount: 0,
            totalMessageCount: 5,
            children: [
              {
                name: 'luftfeuchtigkeit',
                fullTopic: 'haus/kueche/luftfeuchtigkeit',
                messageCount: 2,
                totalMessageCount: 2,
                lastMessage: FAKE_MESSAGES[1],
                children: [],
              },
              {
                name: 'temperatur',
                fullTopic: 'haus/kueche/temperatur',
                messageCount: 3,
                totalMessageCount: 3,
                lastMessage: FAKE_MESSAGES[0],
                children: [],
              },
            ],
          },
          {
            name: 'wohnzimmer',
            fullTopic: 'haus/wohnzimmer',
            messageCount: 0,
            totalMessageCount: 3,
            children: [
              {
                name: 'licht',
                fullTopic: 'haus/wohnzimmer/licht',
                messageCount: 2,
                totalMessageCount: 2,
                lastMessage: FAKE_MESSAGES[7],
                children: [],
              },
              {
                name: 'temperatur',
                fullTopic: 'haus/wohnzimmer/temperatur',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[6],
                children: [],
              },
            ],
          },
        ],
      },
      {
        name: 'system',
        fullTopic: 'system',
        messageCount: 0,
        totalMessageCount: 3,
        children: [
          {
            name: 'logs',
            fullTopic: 'system/logs',
            messageCount: 0,
            totalMessageCount: 1,
            children: [
              {
                name: 'error',
                fullTopic: 'system/logs/error',
                messageCount: 1,
                totalMessageCount: 1,
                lastMessage: FAKE_MESSAGES[17],
                children: [],
              },
            ],
          },
          {
            name: 'metrics',
            fullTopic: 'system/metrics',
            messageCount: 1,
            totalMessageCount: 1,
            lastMessage: FAKE_MESSAGES[16],
            children: [],
          },
          {
            name: 'status',
            fullTopic: 'system/status',
            messageCount: 1,
            totalMessageCount: 1,
            lastMessage: FAKE_MESSAGES[15],
            children: [],
          },
        ],
      },
    ],
  },
  totalReceived: FAKE_MESSAGES.length,
  capacity: Infinity,
}

export class FakeMessageStore implements MessageStore {
  private snapshot: MessageStoreSnapshot = INITIAL_SNAPSHOT
  private listeners = new Set<() => void>()

  private notify(): void {
    this.listeners.forEach(listener => listener())
  }

  add(message: MqttMessage): void {
    this.snapshot = {
      ...this.snapshot,
      messages: [message, ...this.snapshot.messages]
        .slice(0, this.snapshot.capacity),
      totalReceived: this.snapshot.totalReceived + 1,
    }

    this.notify()
  }

  clear(): void {
    this.snapshot = {
      ...this.snapshot,
      messages: [],
      topicTree: {
        name: '',
        fullTopic: '',
        children: [],
        messageCount: 0,
        totalMessageCount: 0,
      },
    }

    this.notify()
  }

  setCapacity(capacity: number): void {
    if (!Number.isFinite(capacity)) {
      return
    }

    const newCapacity = Math.max(1, Math.floor(capacity))

    this.snapshot = {
      ...this.snapshot,
      capacity: newCapacity,
      messages: this.snapshot.messages.slice(0, newCapacity),
    }

    this.notify()
  }

  getSnapshot(): MessageStoreSnapshot {
    return this.snapshot
  }

  subscribe(listener: () => void): Unsubscribe {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  query(query: MessageQuery): readonly MqttMessage[] {
    let messages = this.snapshot.messages

    if (query.topicFilter !== undefined) {
      messages = messages.filter(
        message => message.topic === query.topicFilter
      )
    }

    if (query.since !== undefined) {
      const since = query.since
      messages = messages.filter(
        message => message.receivedAt >= since
      )
    }

    if (query.limit !== undefined) {
      messages = messages.slice(0, query.limit)
    }

    return messages
  }

  getHistory(topic: string): readonly MqttMessage[] {
    return this.snapshot.messages.filter(
      message => message.topic === topic
    )
  }

  decodePayload(message: MqttMessage): DecodedPayload {
    let text: string

    try {
      text = new TextDecoder('utf-8', {
        fatal: true,
      }).decode(message.payload)
    } catch {
      return {
        format: 'binary',
        display: Array.from(message.payload)
          .map(byte => byte.toString(16).padStart(2, '0'))
          .join(' '),
      }
    }

    try {
      const json = JSON.parse(text)

      return {
        format: 'json',
        display: JSON.stringify(json, null, 2),
        json,
        ...(typeof json === 'number' ? { numeric: json } : {}),
      }
    } catch {
      return {
        format: 'text',
        display: text,
      }
    }
  }

  export(format: ExportFormat, query?: MessageQuery): string {
    const messages = query
      ? this.query(query)
      : this.snapshot.messages

    const rows = messages.map(message => ({
      id: message.id,
      topic: message.topic,
      payload: this.decodePayload(message).display,
      qos: message.qos,
      retain: message.retain,
      receivedAt: message.receivedAt,
    }))

    if (format === 'json') {
      return JSON.stringify(rows, null, 2)
    }

    const escapeCsv = (value: unknown): string => {
      return '"' + String(value).replace(/"/g, '""') + '"'
    }

    const header = 'id,topic,payload,qos,retain,receivedAt'

    const csvRows = rows.map(row =>
      Object.values(row).map(escapeCsv).join(',')
    )

    return [header, ...csvRows].join('\n')
  }
}