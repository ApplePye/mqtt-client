/**
 * AP3 – Kompakte Statusanzeige für die Kopfzeile
 * (farbiger Punkt + Text, z. B. "verbunden mit test.mosquitto.org", bei Fehler die Meldung).
 *
 * Nutzt: useConnectionStatus(), useMqttClient().getLastError()  (Schnittstelle A)
 */
export function ConnectionStatusBadge() {
  // TODO(AP3)
  return <span className="placeholder-inline">AP3: Status</span>
}
