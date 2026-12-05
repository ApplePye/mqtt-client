/**
 * AP1 – MQTT-Verbindungsschicht
 *
 * Echte Implementierung von `MqttClient` auf Basis der Bibliothek MQTT.js
 * (https://github.com/mqttjs/MQTT.js, im Projekt bereits als Abhängigkeit `mqtt` eingetragen).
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

export class MqttJsClient implements MqttClient {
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
    // TODO(AP1): mqtt.connect(...) aufrufen, Ereignisse des Clients auf die Listener abbilden
    notImplemented('MqttJsClient.connect (AP1)')
  }

  async disconnect(): Promise<void> {
    // TODO(AP1)
    notImplemented('MqttJsClient.disconnect (AP1)')
  }

  async publish(_request: PublishRequest): Promise<void> {
    // TODO(AP1)
    notImplemented('MqttJsClient.publish (AP1)')
  }

  async subscribe(_subscription: Subscription): Promise<void> {
    // TODO(AP1)
    notImplemented('MqttJsClient.subscribe (AP1)')
  }

  async unsubscribe(_topicFilter: string): Promise<void> {
    // TODO(AP1)
    notImplemented('MqttJsClient.unsubscribe (AP1)')
  }

  onStatusChange(_listener: (status: ConnectionStatus) => void): Unsubscribe {
    // TODO(AP1): Listener merken, beim Abmelden wieder entfernen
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
