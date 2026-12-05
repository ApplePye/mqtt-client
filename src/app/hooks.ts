/**
 * React-Hooks, über die die UI-Arbeitspakete (AP3, AP4) auf die Services zugreifen
 * (Integrationsschicht – gehört keinem Arbeitspaket allein).
 *
 * Die Hooks verwenden ausschließlich die Schnittstellen aus src/contracts/ und
 * funktionieren deshalb mit echten Implementierungen und Fakes gleichermaßen.
 */
import { useCallback, useContext, useSyncExternalStore } from 'react'
import type {
  ConnectionStatus,
  MessageStore,
  MessageStoreSnapshot,
  MqttClient,
  Subscription,
} from '../contracts'
import { ServicesContext } from './servicesContext'

function useServices() {
  const services = useContext(ServicesContext)
  if (!services) {
    throw new Error('useServices() muss innerhalb von <ServicesProvider> verwendet werden.')
  }
  return services
}

/** Zugriff auf den MqttClient (Schnittstelle A, AP1). */
export function useMqttClient(): MqttClient {
  return useServices().mqtt
}

/** Zugriff auf den MessageStore (Schnittstelle B, AP2). */
export function useMessageStore(): MessageStore {
  return useServices().messages
}

/** Aktueller Verbindungszustand; die Komponente rendert bei jeder Änderung neu. */
export function useConnectionStatus(): ConnectionStatus {
  const mqtt = useMqttClient()
  const subscribe = useCallback((onChange: () => void) => mqtt.onStatusChange(onChange), [mqtt])
  return useSyncExternalStore(subscribe, () => mqtt.getStatus())
}

/** Aktuelle Abonnements; die Komponente rendert bei jeder Änderung neu. */
export function useSubscriptions(): readonly Subscription[] {
  const mqtt = useMqttClient()
  const subscribe = useCallback((onChange: () => void) => mqtt.onSubscriptionsChange(onChange), [mqtt])
  return useSyncExternalStore(subscribe, () => mqtt.getSubscriptions())
}

/** Aktueller Store-Inhalt; die Komponente rendert bei jeder Änderung neu. */
export function useMessageStoreSnapshot(): MessageStoreSnapshot {
  const store = useMessageStore()
  const subscribe = useCallback((onChange: () => void) => store.subscribe(onChange), [store])
  return useSyncExternalStore(subscribe, () => store.getSnapshot())
}
