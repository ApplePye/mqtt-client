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
  Unsubscribe,
} from '../contracts'
import { notImplemented } from '../app/notImplemented'

export const DEFAULT_CAPACITY = 1000

const EMPTY_SNAPSHOT: MessageStoreSnapshot = {
  messages: [],
  topicTree: { name: '', fullTopic: '', children: [], messageCount: 0, totalMessageCount: 0 },
  totalReceived: 0,
  capacity: DEFAULT_CAPACITY,
}

export class InMemoryMessageStore implements MessageStore {
  constructor(_capacity: number = DEFAULT_CAPACITY) {
    // TODO(AP2)
  }

  add(_message: MqttMessage): void {
    // TODO(AP2): speichern, ggf. älteste verdrängen, Topic-Baum aktualisieren,
    //            neuen Schnappschuss erzeugen, Listener benachrichtigen
    notImplemented('InMemoryMessageStore.add (AP2)')
  }

  clear(): void {
    notImplemented('InMemoryMessageStore.clear (AP2)')
  }

  setCapacity(_capacity: number): void {
    notImplemented('InMemoryMessageStore.setCapacity (AP2)')
  }

  getSnapshot(): MessageStoreSnapshot {
    // TODO(AP2)
    return EMPTY_SNAPSHOT
  }

  subscribe(_listener: () => void): Unsubscribe {
    // TODO(AP2)
    return () => {}
  }

  query(_query: MessageQuery): readonly MqttMessage[] {
    // TODO(AP2): topicMatches() aus ./topicMatches verwenden
    return []
  }

  getHistory(_topic: string): readonly MqttMessage[] {
    // TODO(AP2)
    return []
  }

  decodePayload(_message: MqttMessage): DecodedPayload {
    // TODO(AP2): decodePayload() aus ./decodePayload verwenden
    notImplemented('InMemoryMessageStore.decodePayload (AP2)')
  }

  export(_format: ExportFormat, _query?: MessageQuery): string {
    notImplemented('InMemoryMessageStore.export (AP2)')
  }
}
