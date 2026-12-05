import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { ConnectionOptions, QoS } from '../../contracts'
import { useConnectionStatus, useMqttClient } from '../../app/hooks'
import { EXAMPLE_BROKERS, LocalStorageProfileRepository, MAX_PROFILE_IMPORT_BYTES } from './ProfileRepository'
import type { ConnectionProfile } from './ProfileRepository'
import { errorMessage, validateConnectionOptions } from './validation'
import './control.css'

function defaultOptions(): ConnectionOptions {
  return {
    brokerUrl: EXAMPLE_BROKERS[0].brokerUrl,
    clientId: `mqtt-web-${crypto.randomUUID()}`,
    keepAliveSeconds: 60,
    cleanSession: true,
    autoReconnect: true,
  }
}

function openProfiles() {
  try {
    const repository = new LocalStorageProfileRepository(window.localStorage)
    return { repository, profiles: repository.list(), error: '' }
  } catch (error) {
    return { repository: null, profiles: [], error: `Profile sind nicht verfügbar: ${errorMessage(error)}` }
  }
}

/** Verbindungseinstellungen und lokale Profile über Schnittstelle A. */
export function ConnectionPanel() {
  const mqtt = useMqttClient()
  const status = useConnectionStatus()
  const [initialProfiles] = useState(openProfiles)
  const repository = initialProfiles.repository
  const [profiles, setProfiles] = useState<ConnectionProfile[]>(initialProfiles.profiles)
  const [options, setOptions] = useState(defaultOptions)
  const [selectedId, setSelectedId] = useState('')
  const [name, setName] = useState('')
  const [rememberCredentials, setRememberCredentials] = useState(false)
  const [busy, setBusy] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const operation = useRef(false)
  const connectionAttempt = useRef(0)
  const [error, setError] = useState(initialProfiles.error)
  const [notice, setNotice] = useState('')
  const active = status === 'connected' || status === 'connecting' || status === 'reconnecting'
  const locked = active || busy

  useEffect(() => {
    function refresh(event: StorageEvent) {
      try {
        if (event.storageArea !== window.localStorage || (event.key !== null && event.key !== 'mqtt-client.profiles')) return
        setProfiles(repository?.list() ?? [])
      } catch (error) { setError(errorMessage(error)) }
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [repository])

  function change<K extends keyof ConnectionOptions>(key: K, value: ConnectionOptions[K]) {
    if (key === 'brokerUrl') {
      setRememberCredentials(false)
      setOptions(current => ({ ...current, username: undefined, password: undefined, [key]: value }))
      return
    }
    setOptions(current => ({ ...current, [key]: value }))
  }

  function loadProfile(id: string) {
    setSelectedId(id)
    setError('')
    setNotice('')
    const profile = profiles.find(item => item.id === id)
    setName(profile?.name ?? '')
    setRememberCredentials(profile?.rememberCredentials ?? false)
    setOptions(profile ? structuredClone(profile.options) : defaultOptions())
  }

  function profileAction(action: () => string) {
    setError('')
    setNotice('')
    try {
      const message = action()
      setProfiles(repository!.list())
      setNotice(message)
    } catch (error) { setError(errorMessage(error)) }
  }

  function saveProfile() {
    const validation = validateConnectionOptions(options)
    if (validation || !name.trim()) {
      setError(validation ?? 'Bitte einen Profilnamen eingeben.')
      setNotice('')
      return
    }
    profileAction(() => {
      const id = selectedId || crypto.randomUUID()
      repository!.save({ id, name, options, rememberCredentials })
      setSelectedId(id)
      return 'Profil gespeichert.'
    })
  }

  function renameProfile() {
    if (!name.trim()) { setError('Bitte einen Profilnamen eingeben.'); return }
    profileAction(() => {
      const saved = repository!.get(selectedId)
      if (!saved) throw new Error('Das Profil wurde inzwischen entfernt. Bitte neu auswählen.')
      repository!.save({ ...saved, name })
      return 'Profil umbenannt.'
    })
  }

  function deleteProfile() {
    profileAction(() => {
      repository!.remove(selectedId)
      setSelectedId('')
      setName('')
      setRememberCredentials(false)
      return 'Profil gelöscht.'
    })
  }

  function exportProfiles() {
    profileAction(() => {
      const url = URL.createObjectURL(new Blob([repository!.exportProfiles()], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'mqtt-profile.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      return 'Profile ohne Zugangsdaten exportiert.'
    })
  }

  async function importProfiles(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || operation.current) return
    operation.current = true
    setBusy(true)
    try {
      if (file.size > MAX_PROFILE_IMPORT_BYTES) throw new Error('Die Profildatei darf höchstens 1 MiB groß sein.')
      const json = await file.text()
      profileAction(() => {
        const count = repository!.importProfiles(json)
        setSelectedId('')
        setName('')
        setRememberCredentials(false)
        return `${count} Profile importiert. Zugangsdaten wurden verworfen.`
      })
    } catch (error) { setError(errorMessage(error)) }
    finally { operation.current = false; setBusy(false) }
  }

  async function toggleConnection(event: FormEvent) {
    event.preventDefault()
    if (operation.current && !(connecting && status === 'connecting')) return
    setError('')
    setNotice('')
    if (!active) {
      const validation = validateConnectionOptions(options)
      if (validation) { setError(validation); return }
    }
    const attempt = ++connectionAttempt.current
    operation.current = true
    setBusy(true)
    setConnecting(!active)
    try {
      if (active) await mqtt.disconnect()
      else await mqtt.connect(structuredClone(options))
    } catch (error) {
      if (attempt === connectionAttempt.current) setError(errorMessage(error))
    } finally {
      // Ein abgebrochener connect()-Aufruf darf die laufende Trennung nicht zurücksetzen.
      if (attempt === connectionAttempt.current) {
        operation.current = false
        setBusy(false)
        setConnecting(false)
      }
    }
  }

  return <section className="control-panel" aria-labelledby="connection-heading">
    <h2 id="connection-heading">Verbindung & Profile</h2>
    <fieldset disabled={locked || !repository}>
      <label>Gespeichertes Profil
        <select value={selectedId} onChange={event => loadProfile(event.target.value)}>
          <option value="">Neues Profil</option>
          {profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
        </select>
      </label>
      <label>Profilname<input value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="control-check">
        <input type="checkbox" checked={rememberCredentials} onChange={event => setRememberCredentials(event.target.checked)} />
        Benutzername und Passwort speichern
      </label>
      <p className="control-note">Warnung: Gespeicherte Zugangsdaten liegen unverschlüsselt im Browser und sind für Skripte dieser Website zugänglich. Nur auf einem vertrauenswürdigen Gerät aktivieren.</p>
      <div className="control-actions">
        <button type="button" onClick={saveProfile}>Profil speichern</button>
        <button type="button" disabled={!selectedId} onClick={renameProfile}>Umbenennen</button>
        <button type="button" disabled={!selectedId} onClick={deleteProfile}>Löschen</button>
      </div>
      <details>
        <summary>Profile importieren / exportieren</summary>
        <p className="control-note">Export und Import übertragen keine Zugangsdaten. Gleiche Profil-IDs werden beim Import ersetzt.</p>
        <button type="button" disabled={profiles.length === 0} onClick={exportProfiles}>JSON exportieren</button>
        <label>JSON-Datei importieren<input type="file" accept=".json,application/json" onChange={event => void importProfiles(event)} /></label>
      </details>
    </fieldset>
    <form onSubmit={event => void toggleConnection(event)} noValidate>
      <fieldset disabled={locked}>
        <label>Broker-Vorlage
          <select value="" onChange={event => {
            const broker = EXAMPLE_BROKERS.find(item => item.brokerUrl === event.target.value)
            if (!broker) return
            setOptions({ ...defaultOptions(), brokerUrl: broker.brokerUrl })
            setSelectedId('')
            setName(broker.name)
            setRememberCredentials(false)
            setError('')
            setNotice('')
          }}>
            <option value="">Vorlage auswählen</option>
            {EXAMPLE_BROKERS.map(broker => <option key={broker.brokerUrl} value={broker.brokerUrl}>{broker.name}</option>)}
          </select>
        </label>
        <label>Broker-URL<input type="url" required value={options.brokerUrl} onChange={event => change('brokerUrl', event.target.value)} placeholder="wss://broker.example/mqtt" /></label>
        <label>Client-ID<input required value={options.clientId} onChange={event => change('clientId', event.target.value)} /></label>
        <button type="button" onClick={() => change('clientId', defaultOptions().clientId)}>Client-ID erzeugen</button>
        <label>Benutzername<input autoComplete="off" value={options.username ?? ''} onChange={event => change('username', event.target.value)} /></label>
        <label>Passwort<input type="password" autoComplete="off" value={options.password ?? ''} onChange={event => change('password', event.target.value)} /></label>
        <details>
          <summary>Erweitert</summary>
          <label>Keep-Alive (Sekunden)<input type="number" min="0" max="65535" step="1" value={options.keepAliveSeconds} onChange={event => change('keepAliveSeconds', event.target.valueAsNumber)} /></label>
          <label className="control-check"><input type="checkbox" checked={options.cleanSession} onChange={event => change('cleanSession', event.target.checked)} />Clean Session</label>
          <label className="control-check"><input type="checkbox" checked={options.autoReconnect} onChange={event => change('autoReconnect', event.target.checked)} />Automatisch neu verbinden</label>
          <label className="control-check"><input type="checkbox" checked={!!options.lastWill} onChange={event => change('lastWill', event.target.checked ? { topic: '', payload: '', qos: 0, retain: false } : undefined)} />Last Will aktivieren</label>
          {options.lastWill && <>
            <label>Last-Will-Topic<input value={options.lastWill.topic} onChange={event => change('lastWill', { ...options.lastWill!, topic: event.target.value })} /></label>
            <label>Last-Will-Payload<textarea rows={3} value={options.lastWill.payload} onChange={event => change('lastWill', { ...options.lastWill!, payload: event.target.value })} /></label>
            <label>Last-Will-QoS<select value={options.lastWill.qos} onChange={event => change('lastWill', { ...options.lastWill!, qos: Number(event.target.value) as QoS })}>
              <option value={0}>0 – höchstens einmal</option><option value={1}>1 – mindestens einmal</option><option value={2}>2 – genau einmal</option>
            </select></label>
            <label className="control-check"><input type="checkbox" checked={options.lastWill.retain} onChange={event => change('lastWill', { ...options.lastWill!, retain: event.target.checked })} />Last Will behalten (Retain)</label>
          </>}
        </details>
      </fieldset>
      <button className="control-primary" type="submit" disabled={busy && !(connecting && status === 'connecting')}>{active ? 'Trennen' : 'Verbinden'}</button>
      {busy && <span role="status">Bitte warten …</span>}
    </form>
    {error && <p className="control-feedback" role="alert">{error}</p>}
    {notice && <p className="control-feedback" role="status">{notice}</p>}
  </section>
}
