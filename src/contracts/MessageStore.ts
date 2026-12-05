/**
 * Schnittstelle B – MessageStore
 *
 *   Bereitgestellt von: AP2 (Nachrichten- & Topic-Verwaltung)
 *   Befüllt von:        Kompositionswurzel src/app/services.ts (MqttClient.onMessage → add)
 *   Genutzt von:        AP4 (Nachrichtenansicht), AP5 (Dashboard)
 *
 * Der MessageStore kennt den MqttClient NICHT. Er ist reine Logik ohne Netzwerk
 * und ohne React – und damit vollständig per Unit-Test prüfbar.
 *
 * ⚠️ Teil des Schnittstellenvertrags. Änderungen nur per Pull Request mit
 *    Zustimmung aller betroffenen Arbeitspakete!
 */
import type { MqttMessage, Unsubscribe } from './types'

/** Ein Knoten im Topic-Baum. `a/b/c` ergibt die Knoten `a` → `b` → `c`. */
export interface TopicNode {
  /** Name dieser Ebene, z. B. `c`. Die Wurzel hat den Namen `''`. */
  name: string
  /** Vollständiges Topic, z. B. `a/b/c`. Die Wurzel hat `''`. */
  fullTopic: string
  /** Kindknoten, alphabetisch sortiert. */
  children: readonly TopicNode[]
  /** Anzahl gespeicherter Nachrichten GENAU auf diesem Topic. */
  messageCount: number
  /** Anzahl gespeicherter Nachrichten auf diesem Topic und allen Unter-Topics. */
  totalMessageCount: number
  /** Neueste Nachricht genau auf diesem Topic (falls vorhanden). */
  lastMessage?: MqttMessage
}

/** Unveränderlicher Schnappschuss des Store-Inhalts. */
export interface MessageStoreSnapshot {
  /** Gespeicherte Nachrichten, NEUESTE ZUERST. Höchstens `capacity` viele. */
  messages: readonly MqttMessage[]
  /** Wurzel des Topic-Baums. */
  topicTree: TopicNode
  /** Anzahl aller jemals empfangenen Nachrichten (auch bereits verdrängter). */
  totalReceived: number
  /** Maximale Anzahl gespeicherter Nachrichten. */
  capacity: number
}

/** Filterkriterien für `query`. Alle angegebenen Kriterien müssen zutreffen (UND). */
export interface MessageQuery {
  /** MQTT-Topic-Filter inkl. Wildcards `+` und `#`, z. B. `sensor/+/temp`. */
  topicFilter?: string
  /** Freitextsuche (Groß-/Kleinschreibung egal) in Topic und dekodiertem Payload. */
  text?: string
  /** Nur Nachrichten mit `receivedAt >= since`. */
  since?: number
  /** Höchstens so viele Treffer (die neuesten). */
  limit?: number
}

export type PayloadFormat = 'json' | 'text' | 'binary'

/** Ergebnis der Payload-Dekodierung. */
export interface DecodedPayload {
  format: PayloadFormat
  /**
   * Darstellbarer Text:
   *  - json:   formatiert (eingerückt)
   *  - text:   der UTF-8-Text
   *  - binary: Hex-Darstellung, z. B. `0a ff 13`
   */
  display: string
  /** Nur bei `format === 'json'`: das geparste Objekt. */
  json?: unknown
  /** Nur wenn der Payload als Zahl interpretierbar ist (z. B. `"21.5"`): der Zahlenwert. */
  numeric?: number
}

export type ExportFormat = 'json' | 'csv'

export interface MessageStore {
  /** Fügt eine Nachricht hinzu. Bei Überschreitung der Kapazität fliegt die älteste raus. */
  add(message: MqttMessage): void

  /** Löscht alle gespeicherten Nachrichten (totalReceived bleibt erhalten). */
  clear(): void

  /** Setzt die Kapazität (min. 1). Überzählige alte Nachrichten werden sofort verworfen. */
  setCapacity(capacity: number): void

  /**
   * Liefert den aktuellen Schnappschuss.
   * Muss dieselbe Objekt-Referenz liefern, solange sich nichts geändert hat
   * (Voraussetzung für React `useSyncExternalStore`).
   */
  getSnapshot(): MessageStoreSnapshot

  /** Meldet einen Listener an, der nach JEDER Änderung aufgerufen wird. */
  subscribe(listener: () => void): Unsubscribe

  /** Gefilterte Nachrichten, neueste zuerst. */
  query(query: MessageQuery): readonly MqttMessage[]

  /** Alle gespeicherten Nachrichten genau eines Topics, neueste zuerst. */
  getHistory(topic: string): readonly MqttMessage[]

  /** Dekodiert den Payload einer Nachricht (JSON → Text → Binär). */
  decodePayload(message: MqttMessage): DecodedPayload

  /** Exportiert die (gefilterten) Nachrichten als String im gewünschten Format. */
  export(format: ExportFormat, query?: MessageQuery): string
}
