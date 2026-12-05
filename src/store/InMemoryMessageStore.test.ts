/**
 * AP2 – Tests gegen die Schnittstelle MessageStore
 * und für decodePayload.
 */
import { describe, it, expect, vi } from 'vitest'
import type { MqttMessage } from '../contracts'
import { InMemoryMessageStore } from './InMemoryMessageStore'
import { decodePayload } from './decodePayload'

function createMessage(
  id: string,
  topic: string,
  payload = 'test',
  receivedAt = 1000
): MqttMessage {
  return {
    id,
    topic,
    payload: new TextEncoder().encode(payload),
    qos: 0,
    retain: false,
    receivedAt,
  }
}

describe('InMemoryMessageStore', () => {
  describe('Speichern & Kapazität', () => {
    it('ist anfangs leer (messages = [], totalReceived = 0)', () => {
      const store = new InMemoryMessageStore()
      const snapshot = store.getSnapshot()

      expect(snapshot.messages).toEqual([])
      expect(snapshot.totalReceived).toBe(0)
      expect(snapshot.capacity).toBe(1000)
    })

    it('liefert Nachrichten neueste zuerst', () => {
      const store = new InMemoryMessageStore()

      const first = createMessage('1', 'a', 'first', 1000)
      const second = createMessage('2', 'a', 'second', 2000)

      store.add(first)
      store.add(second)

      expect(store.getSnapshot().messages).toEqual([
        second,
        first,
      ])
    })

    it('verdrängt bei Überschreitung der Kapazität die älteste Nachricht', () => {
      const store = new InMemoryMessageStore(2)

      const first = createMessage('1', 'a')
      const second = createMessage('2', 'b')
      const third = createMessage('3', 'c')

      store.add(first)
      store.add(second)
      store.add(third)

      expect(store.getSnapshot().messages).toEqual([
        third,
        second,
      ])
    })

    it('zählt totalReceived auch für verdrängte Nachrichten weiter', () => {
      const store = new InMemoryMessageStore(2)

      store.add(createMessage('1', 'a'))
      store.add(createMessage('2', 'b'))
      store.add(createMessage('3', 'c'))

      expect(store.getSnapshot().messages).toHaveLength(2)
      expect(store.getSnapshot().totalReceived).toBe(3)
    })

    it('setCapacity() verkleinert den Bestand sofort', () => {
      const store = new InMemoryMessageStore(3)

      store.add(createMessage('1', 'a'))
      store.add(createMessage('2', 'b'))
      store.add(createMessage('3', 'c'))

      store.setCapacity(1)

      const snapshot = store.getSnapshot()

      expect(snapshot.capacity).toBe(1)
      expect(snapshot.messages).toHaveLength(1)
      expect(snapshot.messages[0]?.id).toBe('3')
      expect(snapshot.totalReceived).toBe(3)
    })

    it('clear() leert messages und Topic-Baum, totalReceived bleibt', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a/b'))
      store.add(createMessage('2', 'a/c'))

      store.clear()

      const snapshot = store.getSnapshot()

      expect(snapshot.messages).toEqual([])
      expect(snapshot.topicTree.children).toEqual([])
      expect(snapshot.topicTree.totalMessageCount).toBe(0)
      expect(snapshot.totalReceived).toBe(2)
    })
  })

  describe('Schnappschuss & Benachrichtigung', () => {
    it('getSnapshot() liefert dieselbe Referenz, solange sich nichts ändert', () => {
      const store = new InMemoryMessageStore()

      const first = store.getSnapshot()
      const second = store.getSnapshot()

      expect(first).toBe(second)
    })

    it('getSnapshot() liefert nach add() eine neue Referenz', () => {
      const store = new InMemoryMessageStore()

      const before = store.getSnapshot()

      store.add(createMessage('1', 'a'))

      const after = store.getSnapshot()

      expect(after).not.toBe(before)
      expect(before.messages).toHaveLength(0)
      expect(after.messages).toHaveLength(1)
    })

    it('benachrichtigt angemeldete Listener nach jeder Änderung', () => {
      const store = new InMemoryMessageStore()
      const listener = vi.fn()

      store.subscribe(listener)

      store.add(createMessage('1', 'a'))
      store.setCapacity(10)
      store.clear()

      expect(listener).toHaveBeenCalledTimes(3)
    })

    it('benachrichtigt abgemeldete Listener nicht mehr', () => {
      const store = new InMemoryMessageStore()
      const listener = vi.fn()

      const unsubscribe = store.subscribe(listener)

      store.add(createMessage('1', 'a'))
      unsubscribe()
      store.add(createMessage('2', 'b'))

      expect(listener).toHaveBeenCalledTimes(1)
    })
  })

  describe('Topic-Baum', () => {
    it('"a/b/c" erzeugt die Knoten a → b → c mit korrekten fullTopic-Werten', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a/b/c'))

      const root = store.getSnapshot().topicTree
      const a = root.children[0]
      const b = a?.children[0]
      const c = b?.children[0]

      expect(a?.name).toBe('a')
      expect(a?.fullTopic).toBe('a')

      expect(b?.name).toBe('b')
      expect(b?.fullTopic).toBe('a/b')

      expect(c?.name).toBe('c')
      expect(c?.fullTopic).toBe('a/b/c')
    })

    it('messageCount zählt nur das eigene Topic, totalMessageCount auch alle Unter-Topics', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a'))
      store.add(createMessage('2', 'a/b'))
      store.add(createMessage('3', 'a/b'))

      const root = store.getSnapshot().topicTree
      const a = root.children[0]
      const b = a?.children[0]

      expect(root.totalMessageCount).toBe(3)

      expect(a?.messageCount).toBe(1)
      expect(a?.totalMessageCount).toBe(3)

      expect(b?.messageCount).toBe(2)
      expect(b?.totalMessageCount).toBe(2)
      expect(b?.lastMessage?.id).toBe('3')
    })

    it('Kinder sind alphabetisch sortiert', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a/z'))
      store.add(createMessage('2', 'a/b'))
      store.add(createMessage('3', 'a/m'))

      const a = store.getSnapshot().topicTree.children[0]

      expect(a?.children.map((node) => node.name)).toEqual([
        'b',
        'm',
        'z',
      ])
    })

    it('verdrängte Nachrichten werden aus den Zählern herausgerechnet', () => {
      const store = new InMemoryMessageStore(2)

      store.add(createMessage('1', 'a/b'))
      store.add(createMessage('2', 'a/b'))
      store.add(createMessage('3', 'a/c'))

      const root = store.getSnapshot().topicTree
      const a = root.children[0]
      const b = a?.children.find((node) => node.name === 'b')

      expect(root.totalMessageCount).toBe(2)
      expect(a?.totalMessageCount).toBe(2)
      expect(b?.messageCount).toBe(1)

      store.add(createMessage('4', 'a/c'))

      const updatedA = store.getSnapshot().topicTree.children[0]

      expect(updatedA?.children.map((node) => node.name)).toEqual([
        'c',
      ])
    })
  })

  describe('query / getHistory / export', () => {
    it('query({ topicFilter }) unterstützt die Wildcards + und #', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'haus/kueche/temp'))
      store.add(createMessage('2', 'haus/bad/temp'))
      store.add(createMessage('3', 'haus/bad/licht'))
      store.add(createMessage('4', 'garten/temp'))

      expect(
        store.query({ topicFilter: 'haus/+/temp' })
          .map((message) => message.id)
      ).toEqual(['2', '1'])

      expect(
        store.query({ topicFilter: 'haus/#' })
      ).toHaveLength(3)
    })

    it('query({ text }) sucht ohne Beachtung der Groß-/Kleinschreibung in Topic und Payload', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'haus/Temperatur', '23'))
      store.add(createMessage('2', 'sensor', 'TEMPERATUR'))
      store.add(createMessage('3', 'licht', 'an'))

      const result = store.query({
        text: 'temperatur',
      })

      expect(result.map((message) => message.id)).toEqual([
        '2',
        '1',
      ])
    })

    it('query({ since, limit }) schränkt korrekt ein', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a', 'test', 1000))
      store.add(createMessage('2', 'a', 'test', 2000))
      store.add(createMessage('3', 'a', 'test', 3000))

      expect(
        store.query({ since: 2000 })
          .map((message) => message.id)
      ).toEqual(['3', '2'])

      expect(
        store.query({ since: 2000, limit: 1 })
          .map((message) => message.id)
      ).toEqual(['3'])
    })

    it('getHistory(topic) liefert nur Nachrichten genau dieses Topics', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a/b'))
      store.add(createMessage('2', 'a/b/c'))
      store.add(createMessage('3', 'a/b'))

      expect(
        store.getHistory('a/b').map((message) => message.id)
      ).toEqual(['3', '1'])
    })

    it('export("json") liefert gültiges JSON mit dekodierten Payloads', () => {
      const store = new InMemoryMessageStore()

      store.add(createMessage('1', 'a', 'Hello World'))
      store.add(createMessage('2', 'b', '{"temp":23}'))

      const result = JSON.parse(store.export('json'))

      expect(result).toHaveLength(2)
      expect(result[0].topic).toBe('b')
      expect(result[0].payload).toBe('{\n  "temp": 23\n}')
      expect(result[1].payload).toBe('Hello World')

      const filtered = JSON.parse(
        store.export('json', { topicFilter: 'a' })
      )

      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe('1')
    })

    it('export("csv") liefert eine Kopfzeile und maskiert Kommas/Anführungszeichen korrekt', () => {
      const store = new InMemoryMessageStore()

      store.add(
        createMessage('1', 'a', 'Hallo, "Welt"')
      )

      const csv = store.export('csv')

      expect(csv).toContain(
        'id,topic,payload,qos,retain,receivedAt'
      )

      expect(csv).toContain(
        '"Hallo, ""Welt"""'
      )
    })
  })
})

describe('decodePayload', () => {
  it('erkennt JSON und formatiert es eingerückt', () => {
    const payload = new TextEncoder().encode('{"temp":23}')
    const result = decodePayload(payload)

    expect(result.format).toBe('json')
    expect(result.json).toEqual({ temp: 23 })
    expect(result.display).toBe('{\n  "temp": 23\n}')
  })

  it('erkennt einfachen UTF-8-Text (inkl. Umlauten)', () => {
    const payload = new TextEncoder().encode('Grüße aus Köln')
    const result = decodePayload(payload)

    expect(result.format).toBe('text')
    expect(result.display).toBe('Grüße aus Köln')
  })

  it('stellt ungültiges UTF-8 als Hex dar ("0a ff 13")', () => {
    const payload = new Uint8Array([0x0a, 0xff, 0x13])
    const result = decodePayload(payload)

    expect(result.format).toBe('binary')
    expect(result.display).toBe('0a ff 13')
  })

  it('setzt numeric für "21.5" und " 42 ", aber nicht für "21.5 °C"', () => {
    const encoder = new TextEncoder()

    expect(
      decodePayload(encoder.encode('21.5')).numeric
    ).toBe(21.5)

    expect(
      decodePayload(encoder.encode(' 42 ')).numeric
    ).toBe(42)

    expect(
      decodePayload(encoder.encode('21.5 °C')).numeric
    ).toBeUndefined()
  })

  it('behandelt einen leeren Payload sinnvoll', () => {
    const result = decodePayload(new Uint8Array())

    expect(result.format).toBe('text')
    expect(result.display).toBe('')
    expect(result.numeric).toBeUndefined()
  })
})