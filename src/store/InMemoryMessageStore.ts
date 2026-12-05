/**
 * AP2 – Nachrichten- & Topic-Verwaltung
 *
 * Echte Implementierung von `MessageStore`: hält die Nachrichten im Speicher
 * (Ringpuffer mit Kapazität), baut den Topic-Baum auf, filtert, dekodiert, exportiert.
 *
 * Grundgerüst: Abfragen liefern neutrale Werte, Aktionen werfen "Noch nicht implementiert".
 */
import type {
  DecodedPayload,
  ExportFormat,
  MessageQuery,
  MessageStore,
  MessageStoreSnapshot,
  MqttMessage,
  TopicNode,
  Unsubscribe,
} from '../contracts'
import { topicMatches } from './topicMatches'
import { decodePayload } from './decodePayload'

export const DEFAULT_CAPACITY = 1000


export class InMemoryMessageStore implements MessageStore {
  private messages: MqttMessage[] = []
  private capacity: number
  private totalReceived = 0
  private listeners = new Set<() => void>()
  private snapshot: MessageStoreSnapshot

  constructor(capacity: number = DEFAULT_CAPACITY) {
    this.capacity = this.normalizeCapacity(capacity)

    this.snapshot = {
      messages: [],
      topicTree: {
        name: '',
        fullTopic: '',
        children: [],
        messageCount: 0,
        totalMessageCount: 0,
      },
      totalReceived: 0,
      capacity: this.capacity,
    }
  }

add(message: MqttMessage): void {
  this.messages.unshift(message)
  this.totalReceived++

  if (this.messages.length > this.capacity) {
    this.messages.length = this.capacity
  }

  this.updateSnapshot()
}

  clear(): void {
    this.messages = []
    this.updateSnapshot()
  }

  setCapacity(capacity: number): void {
    const newCapacity = this.normalizeCapacity(capacity)

    if (newCapacity === this.capacity) {
      return
    }

    this.capacity = newCapacity

    if (this.messages.length > this.capacity) {
      this.messages.length = this.capacity
    }

    this.updateSnapshot()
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
    let result = [...this.messages]

    if (query.topicFilter !== undefined) {
      const filter = query.topicFilter

      result = result.filter((message) =>
        topicMatches(filter, message.topic)
      )
    }

    if (query.text !== undefined) {
      const searchText = query.text.toLowerCase()

      result = result.filter((message) => {
        const payload = this.decodePayload(message)

        return (
          message.topic.toLowerCase().includes(searchText) ||
          payload.display.toLowerCase().includes(searchText)
        )
      })
    }

    if (query.since !== undefined) {
      const since = query.since

      result = result.filter(
        (message) => message.receivedAt >= since
      )
    }

    if (query.limit !== undefined) {
      result = result.slice(0, Math.max(0, query.limit))
    }

    return result
  }

  getHistory(topic: string): readonly MqttMessage[] {
    return this.messages.filter(
      (message) => message.topic === topic
    )
  }

  decodePayload(message: MqttMessage): DecodedPayload {
    return decodePayload(message.payload)
  }

  export(format: ExportFormat, query?: MessageQuery): string {
    const messages = query
      ? this.query(query)
      : this.messages

    const rows = messages.map((message) => ({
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

    const header = 'id,topic,payload,qos,retain,receivedAt'

    const csvRows = rows.map((row) =>
      [
        row.id,
        row.topic,
        row.payload,
        row.qos,
        row.retain,
        row.receivedAt,
      ]
        .map((value) => this.escapeCsv(String(value)))
        .join(',')
    )

    return [header, ...csvRows].join('\r\n')
  }

  private updateSnapshot(): void {
  this.snapshot = {
    messages: [...this.messages],
    topicTree: this.buildTopicTree(),
    totalReceived: this.totalReceived,
    capacity: this.capacity,
  }

  for (const listener of this.listeners) {
    listener()
  }
}

  private buildTopicTree(): TopicNode {
    type MutableTopicNode = {
      name: string
      fullTopic: string
      children: MutableTopicNode[]
      messageCount: number
      totalMessageCount: number
      lastMessage?: MqttMessage
    }

    const root: MutableTopicNode = {
      name: '',
      fullTopic: '',
      children: [],
      messageCount: 0,
      totalMessageCount: 0,
    }

    for (const message of this.messages) {
      const levels = message.topic.split('/')
      let current = root

      root.totalMessageCount++

      for (let i = 0; i < levels.length; i++) {
        const name = levels[i]
        const fullTopic = levels.slice(0, i + 1).join('/')

        let child = current.children.find(
          (node) => node.name === name
        )

        if (!child) {
          child = {
            name,
            fullTopic,
            children: [],
            messageCount: 0,
            totalMessageCount: 0,
          }

          current.children.push(child)
        }

        child.totalMessageCount++
        current = child
      }

      current.messageCount++

      if (!current.lastMessage) {
        current.lastMessage = message
      }
    }

    function sortTree(node: MutableTopicNode): void {
      node.children.sort((a, b) => a.name.localeCompare(b.name))

      for (const child of node.children) {
        sortTree(child)
      }
    }

    sortTree(root)

    return root
  }
    private normalizeCapacity(capacity: number): number {
    if (!Number.isFinite(capacity)) {
      return DEFAULT_CAPACITY
    }

    return Math.max(1, Math.floor(capacity))
  }

    private escapeCsv(value: string): string {
    if (/[",\r\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`
    }

    return value
  }
}
