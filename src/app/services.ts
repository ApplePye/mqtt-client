/**
 * Kompositionswurzel (Integrationsschicht – gehört keinem Arbeitspaket allein).
 *
 * Hier – und NUR hier – werden die konkreten Implementierungen erzeugt und
 * miteinander verdrahtet. Alle anderen Module kennen nur die Schnittstellen
 * aus src/contracts/.
 */
import type { MessageStore, MqttClient } from '../contracts'
import { MqttJsClient } from '../mqtt/MqttJsClient'
import { FakeMqttClient } from '../mqtt/FakeMqttClient'
import { InMemoryMessageStore } from '../store/InMemoryMessageStore'
import { FakeMessageStore } from '../store/FakeMessageStore'

export interface Services {
  mqtt: MqttClient
  messages: MessageStore
}

export function createServices(): Services {
  // `npm run dev:fakes` setzt VITE_USE_FAKES=true (siehe .env.fakes).
  const useFakes = import.meta.env.VITE_USE_FAKES === 'true'

  const mqtt: MqttClient = useFakes ? new FakeMqttClient() : new MqttJsClient()
  const messages: MessageStore = useFakes ? new FakeMessageStore() : new InMemoryMessageStore()

  // Die einzige Verbindung zwischen AP1 und AP2:
  // Jede eingehende Nachricht landet im MessageStore.
  mqtt.onMessage((message) => messages.add(message))

  return { mqtt, messages }
}
