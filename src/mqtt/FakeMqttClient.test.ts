/**
 * AP1 – Tests gegen die Schnittstelle `MqttClient`.
 *
 * Die Tests laufen gegen den FakeMqttClient, weil sie keinen echten Broker brauchen.
 * Das gleiche Verhalten muss der MqttJsClient zeigen (manuell gegen einen Broker prüfen,
 * optional: Integrationstest gegen einen lokalen Mosquitto).
 *
 * Ersetzt jedes `it.todo` durch einen echten Test (`it(..., () => { ... })`).
 */
import { describe, it } from 'vitest'

describe('FakeMqttClient', () => {
  describe('Verbindungszustand', () => {
    it.todo('ist nach dem Erzeugen "disconnected"')
    it.todo('durchläuft bei connect() die Zustände connecting → connected und benachrichtigt die Listener')
    it.todo('geht bei einer brokerUrl mit "fail" in den Zustand "error" und connect() rejected')
    it.todo('ist nach disconnect() wieder "disconnected"')
    it.todo('ruft einen abgemeldeten Listener (Rückgabewert von onStatusChange) nicht mehr auf')
  })

  describe('Abonnements', () => {
    it.todo('nimmt ein neues Abo in getSubscriptions() auf und benachrichtigt onSubscriptionsChange')
    it.todo('aktualisiert bei erneutem subscribe() mit gleichem Filter nur die QoS (kein Duplikat)')
    it.todo('entfernt ein Abo bei unsubscribe()')
    it.todo('liefert dieselbe Array-Referenz aus getSubscriptions(), solange sich nichts ändert')
  })

  describe('Nachrichten', () => {
    it.todo('liefert nur Nachrichten zu Topics, die zu einem aktiven Abo passen')
    it.todo('vergibt jeder Nachricht eine eindeutige id')
    it.todo('publish() auf ein abonniertes Topic kommt als Echo über onMessage zurück')
    it.todo('publish() im Zustand "disconnected" rejected')
  })
})
