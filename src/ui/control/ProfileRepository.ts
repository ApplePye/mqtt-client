import type { ConnectionOptions } from '../../contracts'
import { validateConnectionOptions } from './validation'

/** Ein benanntes Verbindungsprofil mit ausdrücklicher Einwilligung für Zugangsdaten. */
export interface ConnectionProfile {
  id: string
  name: string
  options: ConnectionOptions
  rememberCredentials: boolean
}

export interface ProfileRepository {
  list(): ConnectionProfile[]
  get(id: string): ConnectionProfile | undefined
  save(profile: ConnectionProfile): void
  remove(id: string): void
}

/** Begrenzt Speicherbedarf und Parse-Aufwand für lokal ausgewählte Importdateien. */
export const MAX_PROFILE_IMPORT_BYTES = 1024 * 1024

export const EXAMPLE_BROKERS: readonly { name: string; brokerUrl: string }[] = [
  { name: 'Mosquitto Test-Broker', brokerUrl: 'wss://test.mosquitto.org:8081' },
  { name: 'HiveMQ Public Broker', brokerUrl: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'Lokaler Mosquitto', brokerUrl: 'ws://localhost:9001' },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Prüft gespeicherte und importierte Daten, bevor die UI sie verwendet. */
function readProfile(value: unknown): ConnectionProfile | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim()
    || typeof value.name !== 'string' || !value.name.trim() || !isRecord(value.options)) return
  const options = value.options
  if (typeof options.brokerUrl !== 'string' || typeof options.clientId !== 'string'
    || typeof options.keepAliveSeconds !== 'number' || typeof options.cleanSession !== 'boolean'
    || typeof options.autoReconnect !== 'boolean'
    || (options.username !== undefined && typeof options.username !== 'string')
    || (options.password !== undefined && typeof options.password !== 'string')
    || (value.rememberCredentials !== undefined && typeof value.rememberCredentials !== 'boolean')) return
  const result: ConnectionOptions = {
    brokerUrl: options.brokerUrl,
    clientId: options.clientId,
    keepAliveSeconds: options.keepAliveSeconds,
    cleanSession: options.cleanSession,
    autoReconnect: options.autoReconnect,
  }
  if (options.lastWill !== undefined) {
    const will = options.lastWill
    if (!isRecord(will) || typeof will.topic !== 'string' || typeof will.payload !== 'string'
      || (will.qos !== 0 && will.qos !== 1 && will.qos !== 2) || typeof will.retain !== 'boolean') return
    result.lastWill = { topic: will.topic, payload: will.payload, qos: will.qos, retain: will.retain }
  }
  if (validateConnectionOptions(result)) return
  const rememberCredentials = value.rememberCredentials === true
  if (rememberCredentials) {
    if (typeof options.username === 'string') result.username = options.username
    if (typeof options.password === 'string') result.password = options.password
  }
  return { id: value.id, name: value.name.trim(), options: result, rememberCredentials }
}

/** Speichert Profile unter einem gemeinsamen Schlüssel. Schreibfehler werden an die UI gemeldet. */
export class LocalStorageProfileRepository implements ProfileRepository {
  private readonly storage: Storage
  private readonly key: string

  constructor(storage: Storage, key = 'mqtt-client.profiles') {
    this.storage = storage
    this.key = key
  }

  list(): ConnectionProfile[] {
    const raw = this.storage.getItem(this.key)
    if (!raw) return []
    let values: unknown
    try { values = JSON.parse(raw) } catch { return [] }
    if (!Array.isArray(values)) return []
    const profiles = new Map<string, ConnectionProfile>()
    for (const value of values) {
      const profile = readProfile(value)
      if (profile) profiles.set(profile.id, profile)
    }
    return [...profiles.values()]
  }

  get(id: string): ConnectionProfile | undefined {
    return this.list().find(profile => profile.id === id)
  }

  save(profile: ConnectionProfile): void {
    const valid = readProfile(profile)
    if (!valid) throw new Error('Das Profil enthält ungültige Verbindungsdaten.')
    const profiles = this.list().filter(item => item.id !== valid.id)
    profiles.push(valid)
    this.storage.setItem(this.key, JSON.stringify(profiles))
  }

  remove(id: string): void {
    this.storage.setItem(this.key, JSON.stringify(this.list().filter(profile => profile.id !== id)))
  }

  /** Exportiert Profile ohne Benutzername und Passwort. */
  exportProfiles(): string {
    return JSON.stringify(this.list().map(profile => readProfile({ ...profile, rememberCredentials: false })), null, 2)
  }

  /** Importiert eine vollständige Datei atomar. Zugangsdaten werden verworfen. */
  importProfiles(json: string): number {
    if (new TextEncoder().encode(json).length > MAX_PROFILE_IMPORT_BYTES) {
      throw new Error('Die Profildatei darf höchstens 1 MiB groß sein.')
    }
    let values: unknown
    try { values = JSON.parse(json) } catch { throw new Error('Die Datei enthält kein gültiges JSON.') }
    if (!Array.isArray(values)) throw new Error('Die Datei muss eine Liste von Profilen enthalten.')
    const imported = values.map(value => {
      const profile = readProfile(value)
      if (!profile) throw new Error('Die Datei enthält ein ungültiges Profil. Es wurde nichts importiert.')
      return readProfile({ ...profile, rememberCredentials: false })!
    })
    const profiles = new Map(this.list().map(profile => [profile.id, profile]))
    for (const profile of imported) profiles.set(profile.id, profile)
    this.storage.setItem(this.key, JSON.stringify([...profiles.values()]))
    return imported.length
  }
}
