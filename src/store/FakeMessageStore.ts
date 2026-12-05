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

const EMPTY_SNAPSHOT: MessageStoreSnapshot = {
  messages: [],
  topicTree: { name: '', fullTopic: '', children: [], messageCount: 0, totalMessageCount: 0 },
  totalReceived: 0,
  capacity: Infinity,
}

export class FakeMessageStore implements MessageStore {
  add(_message: MqttMessage): void {
    notImplemented('FakeMessageStore.add (AP2)')
  }

  clear(): void {
    notImplemented('FakeMessageStore.clear (AP2)')
  }

  setCapacity(_capacity: number): void {
    notImplemented('FakeMessageStore.setCapacity (AP2)')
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
    // TODO(AP2)
    return []
  }

  getHistory(_topic: string): readonly MqttMessage[] {
    // TODO(AP2)
    return []
  }

  decodePayload(_message: MqttMessage): DecodedPayload {
    notImplemented('FakeMessageStore.decodePayload (AP2)')
  }

  export(_format: ExportFormat, _query?: MessageQuery): string {
    notImplemented('FakeMessageStore.export (AP2)')
  }
}
