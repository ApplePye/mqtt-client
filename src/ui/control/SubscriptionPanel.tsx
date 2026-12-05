import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { QoS } from '../../contracts'
import { useConnectionStatus, useMqttClient, useSubscriptions } from '../../app/hooks'
import { errorMessage, validateTopicFilter } from './validation'
import './control.css'

/** Verwaltet bestätigte Broker-Abonnements über Schnittstelle A. */
export function SubscriptionPanel() {
  const mqtt = useMqttClient()
  const status = useConnectionStatus()
  const subscriptions = useSubscriptions()
  const [topicFilter, setTopicFilter] = useState('')
  const [qos, setQos] = useState<QoS>(0)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function perform(action: () => Promise<void>, success: string) {
    if (pending.current || mqtt.getStatus() !== 'connected') return
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try { await action(); setNotice(success) }
    catch (error) { setError(errorMessage(error)) }
    finally { pending.current = false; setBusy(false) }
  }

  function subscribe(event: FormEvent) {
    event.preventDefault()
    const validation = validateTopicFilter(topicFilter)
    if (validation) { setError(validation); setNotice(''); return }
    void perform(() => mqtt.subscribe({ topicFilter, qos }), 'Abonnement bestätigt.')
  }

  return <section className="control-panel" aria-labelledby="subscription-heading">
    <h2 id="subscription-heading">Subscriptions</h2>
    {status !== 'connected' && <p className="control-note">Zum Verwalten der Abos zuerst verbinden.</p>}
    <form onSubmit={subscribe} noValidate>
      <fieldset disabled={status !== 'connected' || busy}>
        <label>Topic-Filter<input value={topicFilter} onChange={event => setTopicFilter(event.target.value)} placeholder="haus/+/temperatur" /></label>
        <label>Abonnement-QoS<select value={qos} onChange={event => setQos(Number(event.target.value) as QoS)}>
          <option value={0}>0 – höchstens einmal</option><option value={1}>1 – mindestens einmal</option><option value={2}>2 – genau einmal</option>
        </select></label>
        <button type="submit">Abonnieren</button>
        <ul className="control-list" aria-label="Aktive Abonnements">
          {subscriptions.map(subscription => <li key={subscription.topicFilter}>
            <span><code>{subscription.topicFilter}</code> · QoS {subscription.qos}</span>
            <button type="button" aria-label={`Abo ${subscription.topicFilter} beenden`}
              onClick={() => void perform(() => mqtt.unsubscribe(subscription.topicFilter), 'Abonnement beendet.')}>Beenden</button>
          </li>)}
        </ul>
      </fieldset>
    </form>
    {subscriptions.length === 0 && <p className="control-note">Keine aktiven Abonnements.</p>}
    {busy && <p role="status">Broker-Bestätigung wird erwartet …</p>}
    {error && <p className="control-feedback" role="alert">{error}</p>}
    {notice && <p className="control-feedback" role="status">{notice}</p>}
  </section>
}
