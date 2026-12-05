/**
 * AP3 – Verbindungsprofile speichern und laden.
 *
 * Interne Schnittstelle von AP3 (wird von keinem anderen Arbeitspaket genutzt).
 * Profile werden im localStorage des Browsers abgelegt.
 */
import type { ConnectionOptions } from '../../contracts'
import { notImplemented } from '../../app/notImplemented'

/** Ein gespeichertes, benanntes Verbindungsprofil. */
export interface ConnectionProfile {
  id: string
  name: string
  options: ConnectionOptions
  /** Sollen Benutzername/Passwort mitgespeichert werden? (Sicherheitshinweis in der UI!) */
  rememberCredentials: boolean
}

export interface ProfileRepository {
  list(): ConnectionProfile[]
  get(id: string): ConnectionProfile | undefined
  /** Legt an oder überschreibt (gleiche id). */
  save(profile: ConnectionProfile): void
  remove(id: string): void
}

/** Ein paar öffentliche Test-Broker als Vorschlag für die ersten Profile. */
export const EXAMPLE_BROKERS: readonly { name: string; brokerUrl: string }[] = [
  { name: 'Mosquitto Test-Broker', brokerUrl: 'wss://test.mosquitto.org:8081' },
  { name: 'HiveMQ Public Broker', brokerUrl: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'Lokaler Mosquitto', brokerUrl: 'ws://localhost:9001' },
]

export class LocalStorageProfileRepository implements ProfileRepository {
  private readonly storage: Storage
  private readonly key: string

  /** `storage` ist austauschbar, damit sich die Klasse ohne Browser testen lässt. */
  constructor(storage: Storage, key = 'mqtt-client.profiles') {
    this.storage = storage
    this.key = key
  }

  list(): ConnectionProfile[] {
    // TODO(AP3)
    return []
  }

  get(_id: string): ConnectionProfile | undefined {
    // TODO(AP3)
    return undefined
  }

  save(_profile: ConnectionProfile): void {
    notImplemented('LocalStorageProfileRepository.save (AP3)')
  }

  remove(_id: string): void {
    notImplemented('LocalStorageProfileRepository.remove (AP3)')
  }
}
