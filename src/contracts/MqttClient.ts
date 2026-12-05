/**
 * Schnittstelle A – MqttClient
 *
 *   Bereitgestellt von: AP1 (MQTT-Verbindungsschicht)
 *   Genutzt von:        AP3 (Steuerung: Verbindung, Subscriptions, Publish),
 *                       AP5 (Dashboard: Publish, Verbindungsstatus),
 *                       Kompositionswurzel src/app/services.ts (leitet Nachrichten an AP2 weiter)
 *
 * ⚠️ Teil des Schnittstellenvertrags. Änderungen nur per Pull Request mit
 *    Zustimmung aller betroffenen Arbeitspakete!
 */
import type {
  ConnectionOptions,
  ConnectionStatus,
  MqttMessage,
  PublishRequest,
  Subscription,
  Unsubscribe,
} from './types'

export interface MqttClient {
  // ---------------------------------------------------------------------------
  // Zustand abfragen (synchron)
  // ---------------------------------------------------------------------------

  /** Aktueller Verbindungszustand. */
  getStatus(): ConnectionStatus

  /** Letzte Fehlermeldung (für Menschen lesbar) oder `null`. */
  getLastError(): string | null

  /**
   * Aktuell aktive Abonnements.
   * Muss dieselbe Array-Referenz liefern, solange sich nichts geändert hat
   * (Voraussetzung für React `useSyncExternalStore`).
   */
  getSubscriptions(): readonly Subscription[]

  // ---------------------------------------------------------------------------
  // Aktionen (asynchron)
  // ---------------------------------------------------------------------------

  /**
   * Baut eine Verbindung auf. Resolved, sobald der Broker die Verbindung bestätigt (CONNACK).
   * Rejected mit einem `Error` mit verständlicher Meldung, wenn das nicht klappt.
   * Ist bereits eine Verbindung offen, wird sie vorher geschlossen.
   */
  connect(options: ConnectionOptions): Promise<void>

  /** Trennt die Verbindung. Resolved auch, wenn keine Verbindung bestand. */
  disconnect(): Promise<void>

  /** Veröffentlicht eine Nachricht. Rejected, wenn nicht verbunden. */
  publish(request: PublishRequest): Promise<void>

  /**
   * Abonniert einen Topic-Filter. Existiert der Filter bereits, wird nur die QoS aktualisiert.
   * Abonnements bleiben über automatische Reconnects hinweg erhalten.
   */
  subscribe(subscription: Subscription): Promise<void>

  /** Beendet ein Abonnement. */
  unsubscribe(topicFilter: string): Promise<void>

  // ---------------------------------------------------------------------------
  // Ereignisse (Observer-Muster)
  // Jede on…-Methode liefert eine Funktion zum Abmelden des Listeners zurück.
  // ---------------------------------------------------------------------------

  /** Wird bei jeder Änderung des Verbindungszustands aufgerufen. */
  onStatusChange(listener: (status: ConnectionStatus) => void): Unsubscribe

  /** Wird für jede eingehende Nachricht aufgerufen. */
  onMessage(listener: (message: MqttMessage) => void): Unsubscribe

  /** Wird aufgerufen, wenn sich die Liste der Abonnements ändert. */
  onSubscriptionsChange(listener: (subscriptions: readonly Subscription[]) => void): Unsubscribe
}
