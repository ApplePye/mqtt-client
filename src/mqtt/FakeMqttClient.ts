/**
 * AP1 – Fake-Implementierung von `MqttClient` (Meilenstein 1!)
 *
 * Zweck: AP2, AP3 und AP4 können damit entwickeln und testen, BEVOR die echte
 * Broker-Anbindung fertig ist. Aktiv mit `npm run dev:fakes`.
 *
 * Soll-Verhalten:
 *  - connect() wechselt nach kurzer Verzögerung (z. B. 500 ms) über 'connecting' nach 'connected'.
 *    Eine brokerUrl, die "fail" enthält, führt zu 'error' (zum Testen der Fehleranzeige).
 *  - subscribe()/unsubscribe() pflegen die Abo-Liste und benachrichtigen die Listener.
 *  - Solange verbunden, wird z. B. jede Sekunde eine Zufallsnachricht erzeugt – aber NUR für
 *    Topics, die zu einem aktiven Abo passen. Beispiel-Topics:
 *      haus/kueche/temperatur   → "21.5"            (Zahl als Text)
 *      haus/wohnzimmer/licht    → "ON" / "OFF"      (Text)
 *      haus/garten/wetter       → {"temp":12.3,"wind":4}  (JSON)
 *      geraete/sensor42/raw     → zufällige Bytes   (binär)
 *  - publish() auf ein abonniertes Topic liefert die Nachricht als Echo über onMessage zurück.
 *
 * Stand: Verbindungszustand und Status-Listener sind implementiert. Abos, Nachrichten und
 * Publish folgen (Meilenstein 1, Schritte 7–9).
 */
import type {
  ConnectionOptions,
  ConnectionStatus,
  MqttClient,
  MqttMessage,
  PublishRequest,
  Subscription,
  Unsubscribe,
} from '../contracts'
import { notImplemented } from '../app/notImplemented'

const NO_SUBSCRIPTIONS: readonly Subscription[] = []

/** Simulierte Verbindungsdauer in Millisekunden. */
export const FAKE_CONNECT_DELAY_MS = 500

export class FakeMqttClient implements MqttClient {
  private status: ConnectionStatus = 'disconnected'
  private lastError: string | null = null
  private connectTimer: ReturnType<typeof setTimeout> | null = null
  private pendingConnectReject: ((reason: Error) => void) | null = null
  private readonly statusListeners = new Set<(status: ConnectionStatus) => void>()

  getStatus(): ConnectionStatus {
    return this.status
  }

  getLastError(): string | null {
    return this.lastError
  }

  getSubscriptions(): readonly Subscription[] {
    // TODO(AP1, Schritt 7): Abo-Liste
    return NO_SUBSCRIPTIONS
  }

  async connect(options: ConnectionOptions): Promise<void> {
    // Eine bestehende Verbindung (oder ein laufender Verbindungsversuch) wird vorher beendet.
    this.cancelPendingConnect()
    this.lastError = null
    this.setStatus('connecting')

    await new Promise<void>((resolve, reject) => {
      this.pendingConnectReject = reject
      this.connectTimer = setTimeout(() => {
        this.connectTimer = null
        this.pendingConnectReject = null
        if (options.brokerUrl.includes('fail')) {
          this.lastError = 'Verbindung fehlgeschlagen (Fake: brokerUrl enthält "fail")'
          this.setStatus('error')
          reject(new Error(this.lastError))
          return
        }
        this.setStatus('connected')
        resolve()
      }, FAKE_CONNECT_DELAY_MS)
    })
  }

  async disconnect(): Promise<void> {
    this.cancelPendingConnect()
    this.setStatus('disconnected')
  }

  async publish(_request: PublishRequest): Promise<void> {
    notImplemented('FakeMqttClient.publish (AP1)')
  }

  async subscribe(_subscription: Subscription): Promise<void> {
    notImplemented('FakeMqttClient.subscribe (AP1)')
  }

  async unsubscribe(_topicFilter: string): Promise<void> {
    notImplemented('FakeMqttClient.unsubscribe (AP1)')
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): Unsubscribe {
    this.statusListeners.add(listener)
    return () => {
      this.statusListeners.delete(listener)
    }
  }

  onMessage(_listener: (message: MqttMessage) => void): Unsubscribe {
    // TODO(AP1, Schritt 9): Nachrichten
    return () => {}
  }

  onSubscriptionsChange(_listener: (subscriptions: readonly Subscription[]) => void): Unsubscribe {
    // TODO(AP1, Schritt 7): Abo-Änderungen
    return () => {}
  }

  /** Setzt den Zustand und benachrichtigt die Listener nur bei einer tatsächlichen Änderung. */
  private setStatus(next: ConnectionStatus): void {
    if (this.status === next) return
    this.status = next
    for (const listener of [...this.statusListeners]) {
      listener(next)
    }
  }

  /** Bricht einen laufenden, simulierten Verbindungsaufbau ab; dessen Promise wird rejected. */
  private cancelPendingConnect(): void {
    if (this.connectTimer !== null) {
      clearTimeout(this.connectTimer)
      this.connectTimer = null
    }
    if (this.pendingConnectReject !== null) {
      const reject = this.pendingConnectReject
      this.pendingConnectReject = null
      reject(new Error('Verbindungsaufbau abgebrochen'))
    }
  }
}
