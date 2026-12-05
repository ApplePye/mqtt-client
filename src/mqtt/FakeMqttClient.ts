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
 * Grundgerüst: Abfragen liefern neutrale Werte, Aktionen werfen "Noch nicht implementiert".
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

export class FakeMqttClient implements MqttClient {
  getStatus(): ConnectionStatus {
    // TODO(AP1)
    return 'disconnected'
  }

  getLastError(): string | null {
    // TODO(AP1)
    return null
  }

  getSubscriptions(): readonly Subscription[] {
    // TODO(AP1)
    return NO_SUBSCRIPTIONS
  }

  async connect(_options: ConnectionOptions): Promise<void> {
    notImplemented('FakeMqttClient.connect (AP1)')
  }

  async disconnect(): Promise<void> {
    notImplemented('FakeMqttClient.disconnect (AP1)')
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

  onStatusChange(_listener: (status: ConnectionStatus) => void): Unsubscribe {
    // TODO(AP1)
    return () => {}
  }

  onMessage(_listener: (message: MqttMessage) => void): Unsubscribe {
    // TODO(AP1)
    return () => {}
  }

  onSubscriptionsChange(_listener: (subscriptions: readonly Subscription[]) => void): Unsubscribe {
    // TODO(AP1)
    return () => {}
  }
}
