import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ConnectionProfile } from './ProfileRepository'
import { LocalStorageProfileRepository } from './ProfileRepository'

class MemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, value) }
}

const profile: ConnectionProfile = {
  id: 'test', name: 'Test-Broker', rememberCredentials: false,
  options: {
    brokerUrl: 'wss://broker.example/mqtt', clientId: 'test-client',
    keepAliveSeconds: 60, cleanSession: true, autoReconnect: true,
    username: 'alice', password: 'secret',
    lastWill: { topic: 'client/status', payload: 'offline', qos: 1, retain: true },
  },
}

describe('LocalStorageProfileRepository', () => {
  let storage: MemoryStorage
  let repository: LocalStorageProfileRepository
  beforeEach(() => {
    storage = new MemoryStorage()
    repository = new LocalStorageProfileRepository(storage)
  })

  it('liefert bei leerem Storage eine leere Liste', () => {
    expect(repository.list()).toEqual([])
    expect(repository.get('missing')).toBeUndefined()
  })

  it('save() + list() liefert das gespeicherte Profil einschließlich Last Will', () => {
    repository.save({ ...profile, rememberCredentials: true })
    expect(repository.list()).toEqual([{ ...profile, rememberCredentials: true }])
    expect(repository.get(profile.id)?.options.lastWill).toEqual(profile.options.lastWill)
  })

  it('save() mit vorhandener id überschreibt statt zu duplizieren', () => {
    repository.save(profile)
    repository.save({ ...profile, name: 'Neu' })
    expect(repository.list()).toHaveLength(1)
    expect(repository.get(profile.id)?.name).toBe('Neu')
  })

  it('remove() entfernt nur das angegebene Profil', () => {
    repository.save(profile)
    repository.save({ ...profile, id: 'other' })
    repository.remove(profile.id)
    expect(repository.list().map(item => item.id)).toEqual(['other'])
    repository.remove('missing')
    expect(repository.list()).toHaveLength(1)
  })

  it('speichert Benutzername/Passwort NICHT, wenn rememberCredentials false ist', () => {
    repository.save(profile)
    expect(storage.getItem('mqtt-client.profiles')).not.toContain('secret')
    expect(storage.getItem('mqtt-client.profiles')).not.toContain('alice')
    expect(repository.get(profile.id)?.options).not.toHaveProperty('username')
    expect(repository.get(profile.id)?.options).not.toHaveProperty('password')
    expect(profile.options.password).toBe('secret')
  })

  it('entfernt vorher gespeicherte Zugangsdaten bei widerrufener Einwilligung', () => {
    repository.save({ ...profile, rememberCredentials: true })
    repository.save(profile)
    expect(storage.getItem('mqtt-client.profiles')).not.toContain('secret')
  })

  it.each(['{kein json', '{}', 'null', '42', '[null, {}, {"options": null}]'])(
    'übersteht kaputte Daten im Storage: %s', raw => {
      storage.setItem('mqtt-client.profiles', raw)
      expect(repository.list()).toEqual([])
    },
  )

  it('rettet gültige Einträge zwischen ungültigen Daten und bereinigt alte Zugangsdaten', () => {
    storage.setItem('mqtt-client.profiles', JSON.stringify([null, profile, { ...profile, id: 'bad', options: {} }]))
    expect(repository.list()).toHaveLength(1)
    expect(repository.get(profile.id)?.options).not.toHaveProperty('password')
  })

  it('gibt unabhängige Kopien zurück', () => {
    repository.save(profile)
    repository.get(profile.id)!.options.lastWill!.topic = 'changed'
    expect(repository.get(profile.id)?.options.lastWill?.topic).toBe('client/status')
  })

  it('weist ungültige Verbindungsdaten vor dem Schreiben zurück', () => {
    repository.save(profile)
    const previous = storage.getItem('mqtt-client.profiles')
    expect(() => repository.save({ ...profile, options: { ...profile.options, brokerUrl: 'mqtt://example' } })).toThrow()
    expect(storage.getItem('mqtt-client.profiles')).toBe(previous)
  })

  it('reicht Schreib- und Lesefehler für eine sichtbare UI-Rückmeldung weiter', () => {
    vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('Speicher voll') })
    expect(() => repository.save(profile)).toThrow('Speicher voll')
    vi.spyOn(storage, 'getItem').mockImplementation(() => { throw new Error('Storage gesperrt') })
    expect(() => repository.list()).toThrow('Storage gesperrt')
  })

  it('respektiert einen benutzerdefinierten Storage-Schlüssel', () => {
    new LocalStorageProfileRepository(storage, 'custom').save(profile)
    expect(storage.getItem('custom')).toBeTruthy()
    expect(repository.list()).toEqual([])
  })

  it('lehnt einen übergroßen Import ohne Änderung bestehender Daten ab', () => {
    repository.save(profile)
    const previous = storage.getItem('mqtt-client.profiles')
    expect(() => repository.importProfiles(' '.repeat(1024 * 1024 + 1))).toThrow('höchstens 1 MiB')
    expect(storage.getItem('mqtt-client.profiles')).toBe(previous)
  })

  it('exportiert Profile auch bei Einwilligung ohne Zugangsdaten', () => {
    repository.save({ ...profile, rememberCredentials: true })
    const exported = repository.exportProfiles()
    expect(exported).not.toContain('secret')
    expect(JSON.parse(exported)[0].rememberCredentials).toBe(false)
    expect(repository.get(profile.id)?.options.password).toBe('secret')
  })

  it('importiert gültige Profile, ersetzt gleiche IDs und verwirft Zugangsdaten', () => {
    repository.save(profile)
    const count = repository.importProfiles(JSON.stringify([
      { ...profile, name: 'Import', rememberCredentials: true },
      { ...profile, id: 'second' },
    ]))
    expect(count).toBe(2)
    expect(repository.list()).toHaveLength(2)
    expect(repository.get(profile.id)?.name).toBe('Import')
    expect(storage.getItem('mqtt-client.profiles')).not.toContain('secret')
  })

  it.each(['invalid', '{}', JSON.stringify([profile, { invalid: true }])])(
    'verändert bei einem ungültigen Import keine bestehenden Profile: %s', json => {
      repository.save(profile)
      const previous = storage.getItem('mqtt-client.profiles')
      expect(() => repository.importProfiles(json)).toThrow()
      expect(storage.getItem('mqtt-client.profiles')).toBe(previous)
    },
  )
})
