/**
 * AP4 – Detailansicht einer Nachricht
 * (Topic, QoS, Retain, Zeitstempel, Payload je nach Format: JSON eingerückt / Text / Hex;
 *  bei numerischen Payloads zusätzlich das Verlaufsdiagramm <ValueChart>).
 *
 * Nutzt: useMessageStore().decodePayload()/getHistory()  (Schnittstelle B)
 */
import { useEffect, useMemo, useState } from 'react'
import type { MqttMessage } from '../../contracts'
import { useMessageStore } from '../../app/hooks'
import { decodeMessagePayload } from './messageUtils'
import { ValueChart } from './ValueChart'

export interface MessageDetailProps {
  message: MqttMessage | null
  messages: readonly MqttMessage[]
  paused: boolean
}

export function MessageDetail({ message, messages, paused }: MessageDetailProps) {
  const store = useMessageStore()
  const [copyStatus, setCopyStatus] = useState('')
  const decoded = useMemo(
    () => message ? decodeMessagePayload(store, message) : null,
    [message, store],
  )

  useEffect(() => {
    setCopyStatus('')
  }, [message?.id])

  async function copyPayload() {
    if (!decoded) return
    try {
      await navigator.clipboard.writeText(decoded.display)
      setCopyStatus('Kopiert')
    } catch {
      setCopyStatus('Kopieren nicht möglich')
    }
  }

  return (
    <section aria-label="Nachrichtendetails" className="message-panel message-detail-panel">
      <header className="message-panel-header"><h2>Details</h2></header>
      {!message || !decoded
        ? <p className="empty-message">Nachricht auswählen, um Details zu sehen.</p>
        : <div className="message-detail-content">
            <dl className="message-metadata">
              <dt>Topic</dt><dd>{message.topic}</dd>
              <dt>Empfangen</dt><dd>{new Date(message.receivedAt).toLocaleString()}</dd>
              <dt>QoS</dt><dd>{message.qos}</dd>
              <dt>Retain</dt><dd>{message.retain ? 'Ja' : 'Nein'}</dd>
              <dt>Format</dt><dd>{decoded.format === 'binary' ? 'Hex' : decoded.format.toUpperCase()}</dd>
            </dl>
            <div className="message-payload-heading">
              <strong>Payload</strong>
              <button onClick={copyPayload} type="button">In Zwischenablage kopieren</button>
            </div>
            {copyStatus && <p role="status">{copyStatus}</p>}
            <pre className="message-payload">{decoded.display || '(leer)'}</pre>
            {decoded.numeric !== undefined && <ValueChart topic={message.topic} messages={messages} paused={paused} />}
          </div>}
    </section>
  )
}
