/**
 * Gemeinsame Domänentypen, die von ALLEN Arbeitspaketen verwendet werden.
 *
 * ⚠️ Diese Datei gehört zum Schnittstellenvertrag (src/contracts/).
 *    Änderungen nur per Pull Request mit Zustimmung aller betroffenen Arbeitspakete!
 */

/** MQTT Quality of Service. */
export type QoS = 0 | 1 | 2

/**
 * Zustand der Broker-Verbindung.
 *
 * Erlaubte Übergänge (siehe README, AP1):
 *   disconnected → connecting → connected
 *   connected    → reconnecting → connected
 *   connecting | connected | reconnecting → disconnected
 *   jeder Zustand → error (danach ist ein erneutes connect() möglich)
 */
export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error'

/** Funktion, mit der ein registrierter Listener wieder abgemeldet wird. */
export type Unsubscribe = () => void

/** "Letzter Wille" – wird vom Broker veröffentlicht, wenn der Client unerwartet wegbricht. */
export interface LastWill {
  topic: string
  payload: string
  qos: QoS
  retain: boolean
}

/** Alles, was zum Aufbau einer Verbindung nötig ist. */
export interface ConnectionOptions {
  /**
   * WebSocket-URL des Brokers, z. B. `wss://test.mosquitto.org:8081`
   * oder `ws://localhost:9001`. Browser können MQTT nur über WebSockets sprechen!
   */
  brokerUrl: string
  clientId: string
  username?: string
  password?: string
  /** Keep-Alive-Intervall in Sekunden. */
  keepAliveSeconds: number
  cleanSession: boolean
  /** Automatisch neu verbinden, wenn die Verbindung abbricht? */
  autoReconnect: boolean
  lastWill?: LastWill
}

/** Eine eingehende MQTT-Nachricht. */
export interface MqttMessage {
  /** Eindeutige ID, vom MqttClient vergeben (z. B. fortlaufende Nummer oder UUID). */
  id: string
  topic: string
  /** Rohdaten. Die Interpretation (Text/JSON/Binär) übernimmt der MessageStore (AP2). */
  payload: Uint8Array
  qos: QoS
  retain: boolean
  /** Empfangszeitpunkt in Millisekunden seit 1970 (Date.now()). */
  receivedAt: number
}

/** Auftrag zum Veröffentlichen einer Nachricht. */
export interface PublishRequest {
  topic: string
  payload: string | Uint8Array
  qos: QoS
  retain: boolean
}

/** Ein Abonnement (Topic-Filter, darf die Wildcards `+` und `#` enthalten). */
export interface Subscription {
  topicFilter: string
  qos: QoS
}
