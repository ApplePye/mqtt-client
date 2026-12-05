/**
 * AP3 – Tests für das Speichern der Verbindungsprofile.
 * Tipp: Eine kleine In-Memory-Implementierung von `Storage` als Testdouble schreiben.
 * Ersetzt jedes `it.todo` durch einen echten Test (`it(..., () => { ... })`).
 */
import { describe, it } from 'vitest'

describe('LocalStorageProfileRepository', () => {
  it.todo('liefert bei leerem Storage eine leere Liste')
  it.todo('save() + list() liefert das gespeicherte Profil')
  it.todo('save() mit vorhandener id überschreibt statt zu duplizieren')
  it.todo('remove() entfernt das Profil')
  it.todo('speichert Benutzername/Passwort NICHT, wenn rememberCredentials false ist')
  it.todo('übersteht kaputte Daten im Storage (z. B. "{kein json") ohne Absturz')
})
