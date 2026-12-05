import { useConnectionStatus, useMqttClient } from '../../app/hooks'
import './control.css'

const labels = {
  disconnected: 'Getrennt', connecting: 'Verbindung wird aufgebaut', connected: 'Verbunden',
  reconnecting: 'Verbindung wird wiederhergestellt', error: 'Verbindungsfehler',
}

/** Zeigt Status und Clientfehler als Text und farbigen Punkt in der Kopfzeile. */
export function ConnectionStatusBadge() {
  const status = useConnectionStatus()
  const mqtt = useMqttClient()
  const error = status === 'error' ? mqtt.getLastError() : null
  return <span className="connection-status" data-status={status} role="status">
    {labels[status]}{error && ` – ${error}`}
  </span>
}
