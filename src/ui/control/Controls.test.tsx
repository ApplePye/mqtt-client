// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { ConnectionStatus, MessageStore, MqttClient, Subscription } from '../../contracts'
import { ServicesProvider } from '../../app/ServicesProvider'
import { ConnectionPanel } from './ConnectionPanel'
import { ConnectionStatusBadge } from './ConnectionStatusBadge'
import { PublishPanel } from './PublishPanel'
import { SubscriptionPanel } from './SubscriptionPanel'

/** Testdouble ausschließlich für Schnittstelle A, unabhängig von AP1 und AP2. */
class TestClient implements MqttClient {
  status: ConnectionStatus = 'disconnected'
  lastError: string | null = null
  subscriptions: readonly Subscription[] = []
  statusListeners = new Set<(status: ConnectionStatus) => void>()
  subscriptionListeners = new Set<(subscriptions: readonly Subscription[]) => void>()
  getStatus = () => this.status
  getLastError = () => this.lastError
  getSubscriptions = () => this.subscriptions
  setStatus(status: ConnectionStatus) {
    this.status = status
    this.statusListeners.forEach(listener => listener(status))
  }
  connect = vi.fn<MqttClient['connect']>(async () => { this.setStatus('connected') })
  disconnect = vi.fn<MqttClient['disconnect']>(async () => { this.setStatus('disconnected') })
  publish = vi.fn<MqttClient['publish']>(async () => {})
  subscribe = vi.fn<MqttClient['subscribe']>(async subscription => {
    this.subscriptions = [...this.subscriptions.filter(item => item.topicFilter !== subscription.topicFilter), subscription]
    this.subscriptionListeners.forEach(listener => listener(this.subscriptions))
  })
  unsubscribe = vi.fn<MqttClient['unsubscribe']>(async topicFilter => {
    this.subscriptions = this.subscriptions.filter(item => item.topicFilter !== topicFilter)
    this.subscriptionListeners.forEach(listener => listener(this.subscriptions))
  })
  onStatusChange: MqttClient['onStatusChange'] = listener => {
    this.statusListeners.add(listener)
    return () => { this.statusListeners.delete(listener) }
  }
  onSubscriptionsChange: MqttClient['onSubscriptionsChange'] = listener => {
    this.subscriptionListeners.add(listener)
    return () => { this.subscriptionListeners.delete(listener) }
  }
  onMessage: MqttClient['onMessage'] = () => () => {}
}

function mount(ui: ReactNode, client = new TestClient()) {
  // AP3 greift ausschließlich auf mqtt zu.
  return { client, ...render(<ServicesProvider services={{ mqtt: client, messages: {} as MessageStore }}>{ui}</ServicesProvider>) }
}

function connectedClient() {
  const client = new TestClient()
  client.status = 'connected'
  return client
}

beforeEach(() => localStorage.clear())
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks() })

describe('ConnectionPanel und Status', () => {
  it('validiert die URL vor dem Connect-Aufruf und zeigt Clientfehler an', async () => {
    const user = userEvent.setup()
    const { client } = mount(<ConnectionPanel />)
    const url = screen.getByLabelText('Broker-URL')
    await user.clear(url)
    await user.type(url, 'mqtt://example')
    await user.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect(client.connect).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toContain('ws://')
    await user.clear(url)
    await user.type(url, 'wss://example.test')
    client.connect.mockRejectedValueOnce(new Error('Broker nicht erreichbar'))
    await user.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect(screen.getByRole('alert').textContent).toBe('Broker nicht erreichbar')
  })

  it('übergibt alle Optionen inklusive Last Will, erzeugt IDs und trennt wieder', async () => {
    const user = userEvent.setup()
    const { client } = mount(<><ConnectionPanel /><ConnectionStatusBadge /></>)
    const initialId = (screen.getByLabelText('Client-ID') as HTMLInputElement).value
    await user.click(screen.getByRole('button', { name: 'Client-ID erzeugen' }))
    expect((screen.getByLabelText('Client-ID') as HTMLInputElement).value).not.toBe(initialId)
    await user.type(screen.getByLabelText('Benutzername'), 'alice')
    await user.type(screen.getByLabelText('Passwort'), 'secret')
    await user.click(screen.getByText('Erweitert', { selector: 'summary' }))
    await user.clear(screen.getByLabelText('Keep-Alive (Sekunden)'))
    await user.type(screen.getByLabelText('Keep-Alive (Sekunden)'), '30')
    await user.click(screen.getByLabelText('Clean Session'))
    await user.click(screen.getByLabelText('Automatisch neu verbinden'))
    await user.click(screen.getByLabelText('Last Will aktivieren'))
    await user.type(screen.getByLabelText('Last-Will-Topic'), 'client/status')
    await user.type(screen.getByLabelText('Last-Will-Payload'), 'offline')
    await user.selectOptions(screen.getByLabelText('Last-Will-QoS'), '2')
    await user.click(screen.getByLabelText('Last Will behalten (Retain)'))
    await user.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect(client.connect).toHaveBeenCalledWith(expect.objectContaining({
      username: 'alice', password: 'secret', keepAliveSeconds: 30, cleanSession: false, autoReconnect: false,
      lastWill: { topic: 'client/status', payload: 'offline', qos: 2, retain: true },
    }))
    expect(screen.getByText('Verbunden').getAttribute('data-status')).toBe('connected')
    await user.click(screen.getByRole('button', { name: 'Trennen' }))
    expect(client.disconnect).toHaveBeenCalledOnce()
  })

  it('verhindert doppelte Connect-Aufrufe während einer offenen Bestätigung', async () => {
    let finish!: () => void
    const { client } = mount(<ConnectionPanel />)
    client.connect.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    fireEvent.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect((screen.getByRole('button', { name: 'Verbinden' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.submit(screen.getByRole('button', { name: 'Verbinden' }).closest('form')!)
    expect(client.connect).toHaveBeenCalledOnce()
    await act(async () => finish())
  })

  it('bricht einen Verbindungsversuch ab und wartet sauber auf disconnect()', async () => {
    let rejectConnect!: (error: Error) => void
    let finishDisconnect!: () => void
    const client = new TestClient()
    client.connect.mockImplementation(() => {
      client.setStatus('connecting')
      return new Promise((_, reject) => { rejectConnect = reject })
    })
    client.disconnect.mockImplementation(() => {
      client.setStatus('disconnected')
      return new Promise(resolve => { finishDisconnect = resolve })
    })
    mount(<ConnectionPanel />, client)
    fireEvent.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect((screen.getByRole('button', { name: 'Trennen' }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Trennen' }))
    await act(async () => rejectConnect(new Error('Verbindungsaufbau abgebrochen')))
    expect(screen.queryByRole('alert')).toBeNull()
    expect((screen.getByRole('button', { name: 'Verbinden' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.submit(screen.getByRole('button', { name: 'Verbinden' }).closest('form')!)
    expect(client.connect).toHaveBeenCalledOnce()
    expect(client.disconnect).toHaveBeenCalledOnce()
    await act(async () => finishDisconnect())
    expect((screen.getByRole('button', { name: 'Verbinden' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('speichert, lädt, benennt um und löscht Profile ohne unbeabsichtigte Zugangsdaten', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.type(screen.getByLabelText('Profilname'), 'Mein Broker')
    await user.type(screen.getByLabelText('Passwort'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Profil speichern' }))
    expect(localStorage.getItem('mqtt-client.profiles')).not.toContain('secret')
    await user.clear(screen.getByLabelText('Profilname'))
    await user.type(screen.getByLabelText('Profilname'), 'Umbenannt')
    await user.click(screen.getByRole('button', { name: 'Umbenennen' }))
    expect(screen.getByRole('option', { name: 'Umbenannt' })).toBeTruthy()
    await user.selectOptions(screen.getByLabelText('Gespeichertes Profil'), '')
    await user.selectOptions(screen.getByLabelText('Gespeichertes Profil'), JSON.parse(localStorage.getItem('mqtt-client.profiles')!)[0].id)
    expect((screen.getByLabelText('Passwort') as HTMLInputElement).value).toBe('')
    await user.type(screen.getByLabelText('Passwort'), 'explicit-secret')
    await user.click(screen.getByLabelText('Benutzername und Passwort speichern'))
    await user.click(screen.getByRole('button', { name: 'Profil speichern' }))
    expect(localStorage.getItem('mqtt-client.profiles')).toContain('explicit-secret')
    await user.click(screen.getByRole('button', { name: 'Löschen' }))
    expect(JSON.parse(localStorage.getItem('mqtt-client.profiles')!)).toEqual([])
  })

  it('meldet Speicherfehler und kann weiterhin verbinden', async () => {
    const user = userEvent.setup()
    const { client } = mount(<ConnectionPanel />)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Speicher voll') })
    await user.type(screen.getByLabelText('Profilname'), 'Test')
    await user.click(screen.getByRole('button', { name: 'Profil speichern' }))
    expect(screen.getByRole('alert').textContent).toBe('Speicher voll')
    await user.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect(client.connect).toHaveBeenCalledOnce()
  })

  it('verwendet Broker-Vorlagen und verwirft dabei vorherige Zugangsdaten', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.type(screen.getByLabelText('Passwort'), 'secret')
    await user.selectOptions(screen.getByLabelText('Broker-Vorlage'), 'ws://localhost:9001')
    expect((screen.getByLabelText('Broker-URL') as HTMLInputElement).value).toBe('ws://localhost:9001')
    expect((screen.getByLabelText('Passwort') as HTMLInputElement).value).toBe('')
  })

  it('verwirft Zugangsdaten und Speichereinwilligung beim Wechsel der Broker-Adresse', async () => {
    const user = userEvent.setup()
    const { client } = mount(<ConnectionPanel />)
    await user.type(screen.getByLabelText('Benutzername'), 'alice')
    await user.type(screen.getByLabelText('Passwort'), 'secret')
    await user.click(screen.getByLabelText('Benutzername und Passwort speichern'))
    fireEvent.change(screen.getByLabelText('Broker-URL'), { target: { value: 'wss://another.example' } })
    expect((screen.getByLabelText('Benutzername') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Passwort') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Benutzername und Passwort speichern') as HTMLInputElement).checked).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Verbinden' }))
    expect(client.connect).toHaveBeenCalledWith(expect.objectContaining({ username: undefined, password: undefined }))
  })

  it('verwirft Zugangsdaten beim Anlegen eines neuen Profils', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.type(screen.getByLabelText('Profilname'), 'Privat')
    await user.type(screen.getByLabelText('Passwort'), 'secret')
    await user.click(screen.getByLabelText('Benutzername und Passwort speichern'))
    await user.click(screen.getByRole('button', { name: 'Profil speichern' }))
    await user.selectOptions(screen.getByLabelText('Gespeichertes Profil'), '')
    expect((screen.getByLabelText('Passwort') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Benutzername und Passwort speichern') as HTMLInputElement).checked).toBe(false)
  })

  it('lehnt übergroße Importdateien vor dem Lesen ab', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.click(screen.getByText('Profile importieren / exportieren', { selector: 'summary' }))
    const file = new File(['x'], 'large.json', { type: 'application/json' })
    Object.defineProperty(file, 'size', { value: 1024 * 1024 + 1 })
    const read = vi.fn()
    Object.defineProperty(file, 'text', { value: read })
    await user.upload(screen.getByLabelText('JSON-Datei importieren'), file)
    expect((await screen.findByRole('alert')).textContent).toContain('höchstens 1 MiB')
    expect(read).not.toHaveBeenCalled()
    expect(localStorage.getItem('mqtt-client.profiles')).toBeNull()
  })

  it('importiert eine JSON-Datei und meldet beschädigte Dateien ohne Datenverlust', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.click(screen.getByText('Profile importieren / exportieren', { selector: 'summary' }))
    const file = new File(['[]'], 'profile.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { value: async () => JSON.stringify([{
      id: 'import', name: 'Importiert', rememberCredentials: true,
      options: { brokerUrl: 'wss://example.test', clientId: 'import-client', keepAliveSeconds: 30,
        cleanSession: true, autoReconnect: false, password: 'secret' },
    }]) })
    await user.upload(screen.getByLabelText('JSON-Datei importieren'), file)
    expect(await screen.findByRole('option', { name: 'Importiert' })).toBeTruthy()
    expect(localStorage.getItem('mqtt-client.profiles')).not.toContain('secret')
    const invalid = new File(['bad'], 'invalid.json', { type: 'application/json' })
    Object.defineProperty(invalid, 'text', { value: async () => 'bad' })
    await user.upload(screen.getByLabelText('JSON-Datei importieren'), invalid)
    expect((await screen.findByRole('alert')).textContent).toContain('kein gültiges JSON')
    expect(screen.getByRole('option', { name: 'Importiert' })).toBeTruthy()
  })

  it('zeigt einen Download für Profile an und gibt die Objekt-URL wieder frei', async () => {
    const user = userEvent.setup()
    mount(<ConnectionPanel />)
    await user.type(screen.getByLabelText('Profilname'), 'Export')
    await user.click(screen.getByRole('button', { name: 'Profil speichern' }))
    await user.click(screen.getByText('Profile importieren / exportieren', { selector: 'summary' }))
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'JSON exportieren' }))
    expect(createUrl).toHaveBeenCalledOnce()
    expect(download).toHaveBeenCalledOnce()
    act(() => vi.advanceTimersByTime(1000))
    expect(revokeUrl).toHaveBeenCalledWith('blob:test')
  })

  it('zeigt alle Statuswerte einschließlich Verbindungsfehler an', () => {
    const { client } = mount(<ConnectionStatusBadge />)
    for (const status of ['connecting', 'connected', 'reconnecting', 'disconnected', 'error'] as const) {
      client.lastError = 'Anmeldung abgelehnt'
      act(() => client.setStatus(status))
      expect(screen.getByRole('status').getAttribute('data-status')).toBe(status)
    }
    expect(screen.getByRole('status').textContent).toContain('Anmeldung abgelehnt')
  })
})

describe('SubscriptionPanel', () => {
  it('ist ohne Verbindung deaktiviert', () => {
    mount(<SubscriptionPanel />)
    expect((screen.getByRole('button', { name: 'Abonnieren' }) as HTMLButtonElement).matches(':disabled')).toBe(true)
  })

  it('validiert Wildcards, übernimmt bestätigte Abos und beendet sie', async () => {
    const user = userEvent.setup()
    const client = connectedClient()
    mount(<SubscriptionPanel />, client)
    await user.type(screen.getByLabelText('Topic-Filter'), 'haus/#/bad')
    await user.click(screen.getByRole('button', { name: 'Abonnieren' }))
    expect(client.subscribe).not.toHaveBeenCalled()
    await user.clear(screen.getByLabelText('Topic-Filter'))
    await user.type(screen.getByLabelText('Topic-Filter'), 'haus/+')
    await user.selectOptions(screen.getByLabelText('Abonnement-QoS'), '1')
    await user.click(screen.getByRole('button', { name: 'Abonnieren' }))
    expect(client.subscribe).toHaveBeenCalledWith({ topicFilter: 'haus/+', qos: 1 })
    await user.click(screen.getByRole('button', { name: 'Abo haus/+ beenden' }))
    expect(client.unsubscribe).toHaveBeenCalledWith('haus/+')
    expect(screen.getByText('Keine aktiven Abonnements.')).toBeTruthy()
  })

  it('zeigt Broker-Ablehnungen und behält abgelehnte Abos aus der Liste heraus', async () => {
    const user = userEvent.setup()
    const client = connectedClient()
    client.subscribe.mockRejectedValueOnce(new Error('Abo abgelehnt'))
    mount(<SubscriptionPanel />, client)
    await user.type(screen.getByLabelText('Topic-Filter'), 'secret/#')
    await user.click(screen.getByRole('button', { name: 'Abonnieren' }))
    expect(screen.getByRole('alert').textContent).toBe('Abo abgelehnt')
    expect(client.getSubscriptions()).toEqual([])
  })
})

describe('PublishPanel', () => {
  it('ist ohne Verbindung deaktiviert und veröffentlicht keine Nachricht', () => {
    const { client } = mount(<PublishPanel />)
    expect((screen.getByRole('button', { name: 'Veröffentlichen' }) as HTMLButtonElement).matches(':disabled')).toBe(true)
    fireEvent.submit(screen.getByRole('button', { name: 'Veröffentlichen' }).closest('form')!)
    expect(client.publish).not.toHaveBeenCalled()
  })

  it('weist Topic-Wildcards und ungültiges JSON zurück und formatiert gültiges JSON', async () => {
    const user = userEvent.setup()
    const client = connectedClient()
    mount(<PublishPanel />, client)
    await user.type(screen.getByLabelText('Publish-Topic'), 'haus/+')
    await user.click(screen.getByRole('button', { name: 'Veröffentlichen' }))
    expect(client.publish).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Payload'), { target: { value: '{bad' } })
    await user.click(screen.getByRole('button', { name: 'JSON prüfen/formatieren' }))
    expect(screen.getByRole('alert').textContent).toContain('kein gültiges JSON')
    fireEvent.change(screen.getByLabelText('Payload'), { target: { value: '{"a":1}' } })
    await user.click(screen.getByRole('button', { name: 'JSON prüfen/formatieren' }))
    expect((screen.getByLabelText('Payload') as HTMLTextAreaElement).value).toBe('{\n  "a": 1\n}')
  })

  it('veröffentlicht mit QoS/Retain, begrenzt den Verlauf auf zehn und lädt einen Eintrag', async () => {
    const user = userEvent.setup()
    const client = connectedClient()
    mount(<PublishPanel />, client)
    fireEvent.change(screen.getByLabelText('Publish-Topic'), { target: { value: 'haus/licht' } })
    await user.selectOptions(screen.getByLabelText('Publish-QoS'), '2')
    await user.click(screen.getByLabelText('Nachricht behalten (Retain)'))
    for (let index = 0; index < 11; index++) {
      fireEvent.change(screen.getByLabelText('Payload'), { target: { value: 'message-' + index } })
      await user.click(screen.getByRole('button', { name: 'Veröffentlichen' }))
    }
    expect(client.publish).toHaveBeenLastCalledWith({ topic: 'haus/licht', payload: 'message-10', qos: 2, retain: true })
    const history = within(screen.getByRole('list', { name: 'Publish-Verlauf' })).getAllByRole('button')
    expect(history).toHaveLength(10)
    expect(history[0].textContent).toContain('message-10')
    await user.click(history[9])
    expect((screen.getByLabelText('Payload') as HTMLTextAreaElement).value).toBe('message-1')
  })

  it('sendet mit Strg+Enter und nimmt fehlgeschlagene Nachrichten nicht in den Verlauf auf', async () => {
    const user = userEvent.setup()
    const client = connectedClient()
    client.publish.mockRejectedValueOnce(new Error('Publish abgelehnt'))
    mount(<PublishPanel />, client)
    fireEvent.change(screen.getByLabelText('Publish-Topic'), { target: { value: 'haus/licht' } })
    await user.click(screen.getByLabelText('Payload'))
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(client.publish).toHaveBeenCalledOnce()
    expect(screen.getByRole('alert').textContent).toBe('Publish abgelehnt')
    expect(within(screen.getByRole('list', { name: 'Publish-Verlauf' })).queryAllByRole('button')).toHaveLength(0)
  })

  it('versendet periodisch mit Platzhaltern und stoppt bei Verbindungsverlust', async () => {
    vi.useFakeTimers()
    const client = connectedClient()
    mount(<PublishPanel />, client)
    fireEvent.change(screen.getByLabelText('Publish-Topic'), { target: { value: 'sensor/value' } })
    fireEvent.change(screen.getByLabelText('Payload'), { target: { value: '{{counter}} {{timestamp}}' } })
    fireEvent.click(screen.getByText('Periodisch veröffentlichen', { selector: 'summary' }))
    fireEvent.click(screen.getByRole('button', { name: 'Periodischen Versand starten' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(client.publish).toHaveBeenCalledTimes(2)
    expect(client.publish.mock.calls[0][0].payload).toMatch(/^1 \d{4}-/)
    expect(client.publish.mock.calls[1][0].payload).toMatch(/^2 \d{4}-/)
    act(() => client.setStatus('reconnecting'))
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(client.publish).toHaveBeenCalledTimes(2)
    act(() => client.setStatus('connected'))
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(client.publish).toHaveBeenCalledTimes(2)
  })

  it('stoppt periodischen Versand bei Fehler und bei manueller Beendigung', async () => {
    vi.useFakeTimers()
    const client = connectedClient()
    client.publish.mockRejectedValueOnce(new Error('Publish abgelehnt'))
    mount(<PublishPanel />, client)
    fireEvent.change(screen.getByLabelText('Publish-Topic'), { target: { value: 'sensor/value' } })
    fireEvent.click(screen.getByText('Periodisch veröffentlichen', { selector: 'summary' }))
    fireEvent.click(screen.getByRole('button', { name: 'Periodischen Versand starten' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(20000) })
    expect(client.publish).toHaveBeenCalledOnce()
    expect(screen.getByRole('alert').textContent).toBe('Publish abgelehnt')
    fireEvent.click(screen.getByRole('button', { name: 'Periodischen Versand starten' }))
    fireEvent.click(screen.getByRole('button', { name: 'Periodischen Versand stoppen' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(10000) })
    expect(client.publish).toHaveBeenCalledOnce()
  })

  it('überlappt langsame Publish-Aufrufe nicht und räumt beim Unmount auf', async () => {
    vi.useFakeTimers()
    const client = connectedClient()
    let finish!: () => void
    client.publish.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const { unmount } = mount(<PublishPanel />, client)
    fireEvent.change(screen.getByLabelText('Publish-Topic'), { target: { value: 'sensor/value' } })
    fireEvent.click(screen.getByText('Periodisch veröffentlichen', { selector: 'summary' }))
    fireEvent.click(screen.getByRole('button', { name: 'Periodischen Versand starten' }))
    await act(async () => { await vi.advanceTimersByTimeAsync(20000) })
    expect(client.publish).toHaveBeenCalledOnce()
    unmount()
    await act(async () => { finish(); await vi.advanceTimersByTimeAsync(20000) })
    expect(client.publish).toHaveBeenCalledOnce()
    expect(client.statusListeners.size).toBe(0)
  })
})
