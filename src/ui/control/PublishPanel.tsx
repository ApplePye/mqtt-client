import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import type { QoS } from '../../contracts'
import { useConnectionStatus, useMqttClient } from '../../app/hooks'
import { errorMessage, expandPayload, validateTopic } from './validation'
import './control.css'

interface Draft {
  topic: string
  payload: string
  qos: QoS
  retain: boolean
}

interface HistoryEntry extends Draft {
  id: string
  sentAt: string
}

interface RepeatedPublish {
  draft: Draft
  intervalMs: number
}

/** Publish, bestätigter Verlauf und sequenzielle periodische Nachrichten. */
export function PublishPanel() {
  const mqtt = useMqttClient()
  const status = useConnectionStatus()
  const [draft, setDraft] = useState<Draft>({ topic: '', payload: '', qos: 0, retain: false })
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [intervalSeconds, setIntervalSeconds] = useState(5)
  const [repeat, setRepeat] = useState<RepeatedPublish | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const repeating = repeat !== null

  const send = useCallback(async (message: Draft): Promise<boolean> => {
    if (pending.current || mqtt.getStatus() !== 'connected') return false
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await mqtt.publish(message)
      const entry = { ...message, id: crypto.randomUUID(), sentAt: new Date().toISOString() }
      setHistory(current => [entry, ...current].slice(0, 10))
      setNotice('Nachricht veröffentlicht.')
      return true
    } catch (error) {
      setError(errorMessage(error))
      return false
    } finally { pending.current = false; setBusy(false) }
  }, [mqtt])

  useEffect(() => mqtt.onStatusChange(next => {
    if (next !== 'connected') setRepeat(null)
  }), [mqtt])

  useEffect(() => {
    if (!repeat || status !== 'connected') return
    let cancelled = false
    let counter = 0
    let timer: ReturnType<typeof setTimeout>
    async function tick() {
      if (cancelled) return
      counter += 1
      const success = await send({
        ...repeat!.draft,
        payload: expandPayload(repeat!.draft.payload, counter, new Date().toISOString()),
      })
      if (cancelled) return
      if (!success) { setRepeat(null); return }
      timer = setTimeout(() => void tick(), repeat!.intervalMs)
    }
    timer = setTimeout(() => void tick(), repeat.intervalMs)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [repeat, send, status])

  function publish(event: FormEvent) {
    event.preventDefault()
    if (repeating) return
    const validation = validateTopic(draft.topic)
    if (validation) { setError(validation); setNotice(''); return }
    void send({ ...draft })
  }

  function formatJson() {
    setError('')
    setNotice('')
    try {
      const formatted = JSON.stringify(JSON.parse(draft.payload), null, 2)
      setDraft(current => ({ ...current, payload: formatted }))
      setNotice('JSON ist gültig und wurde formatiert.')
    } catch { setError('Die Payload enthält kein gültiges JSON.') }
  }

  function startRepeat() {
    setError('')
    setNotice('')
    const validation = validateTopic(draft.topic)
    if (validation) { setError(validation); return }
    if (!Number.isFinite(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > 86400) {
      setError('Das Intervall muss zwischen 1 und 86400 Sekunden liegen.')
      return
    }
    if (mqtt.getStatus() !== 'connected' || pending.current) return
    setRepeat({ draft: { ...draft }, intervalMs: intervalSeconds * 1000 })
  }

  function shortcut(event: KeyboardEvent<HTMLFormElement>) {
    if (event.ctrlKey && event.key === 'Enter') {
      event.preventDefault()
      if (!busy && !repeating && status === 'connected') event.currentTarget.requestSubmit()
    }
  }

  return <section className="control-panel" aria-labelledby="publish-heading">
    <h2 id="publish-heading">Publish</h2>
    {status !== 'connected' && <p className="control-note">Zum Veröffentlichen zuerst verbinden.</p>}
    <form onSubmit={publish} onKeyDown={shortcut} noValidate>
      <fieldset disabled={status !== 'connected' || busy || repeating}>
        <label>Publish-Topic<input value={draft.topic} onChange={event => setDraft(current => ({ ...current, topic: event.target.value }))} placeholder="haus/kueche/temperatur" /></label>
        <label>Payload<textarea rows={5} value={draft.payload} onChange={event => setDraft(current => ({ ...current, payload: event.target.value }))} /></label>
        <button type="button" onClick={formatJson}>JSON prüfen/formatieren</button>
        <label>Publish-QoS<select value={draft.qos} onChange={event => setDraft(current => ({ ...current, qos: Number(event.target.value) as QoS }))}>
          <option value={0}>0 – höchstens einmal</option><option value={1}>1 – mindestens einmal</option><option value={2}>2 – genau einmal</option>
        </select></label>
        <label className="control-check"><input type="checkbox" checked={draft.retain} onChange={event => setDraft(current => ({ ...current, retain: event.target.checked }))} />Nachricht behalten (Retain)</label>
        <button className="control-primary" type="submit" aria-keyshortcuts="Control+Enter">Veröffentlichen</button>
        <span className="control-note">Strg+Enter veröffentlicht die Nachricht.</span>
        <details>
          <summary>Periodisch veröffentlichen</summary>
          <label>Intervall (Sekunden)<input type="number" min="1" max="86400" step="any" value={intervalSeconds} onChange={event => setIntervalSeconds(event.target.valueAsNumber)} /></label>
          <p className="control-note">Platzhalter in der Payload: {'{{counter}}'} zählt ab 1, {'{{timestamp}}'} liefert die aktuelle ISO-Zeit. Die erste Nachricht folgt nach einem Intervall. Bei Fehler oder Verbindungsverlust stoppt der Versand.</p>
          <button type="button" onClick={startRepeat}>Periodischen Versand starten</button>
        </details>
      </fieldset>
    </form>
    {repeating && <div>
      <p role="status">Periodischer Versand aktiv.</p>
      <button type="button" onClick={() => { setRepeat(null); setNotice('Periodischer Versand gestoppt.'); }}>Periodischen Versand stoppen</button>
    </div>}
    {busy && <p role="status">Nachricht wird veröffentlicht …</p>}
    {error && <p className="control-feedback" role="alert">{error}</p>}
    {notice && <p className="control-feedback" role="status">{notice}</p>}
    <h3>Publish-Verlauf</h3>
    {history.length === 0 && <p className="control-note">Noch keine Nachrichten veröffentlicht.</p>}
    <ul className="control-list" aria-label="Publish-Verlauf">
      {history.map(entry => <li key={entry.id}>
        <button className="control-history" type="button" disabled={busy || repeating || status !== 'connected'}
          onClick={() => { setDraft({ topic: entry.topic, payload: entry.payload, qos: entry.qos, retain: entry.retain }); setError(''); setNotice('Nachricht ins Formular übernommen.'); }}>
          <time dateTime={entry.sentAt}>{new Date(entry.sentAt).toLocaleTimeString('de-DE')}</time>
          {' · '}{entry.topic}{' · QoS '}{entry.qos}{entry.retain && ' · Retain'}
          {'\n'}{entry.payload.slice(0, 100)}{entry.payload.length > 100 && '…'}
        </button>
      </li>)}
    </ul>
  </section>
}
