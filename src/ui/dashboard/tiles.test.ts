/**
 * AP5 – Tests für Kachel-Logik und Speicherung.
 * Ersetzt jedes `it.todo` durch einen echten Test (`it(..., () => { ... })`).
 */
import { describe, it } from 'vitest'

describe('extractValue', () => {
  it.todo('liefert ohne jsonPath den dargestellten Text')
  it.todo('liefert bei JSON das Feld zu einem verschachtelten jsonPath')
  it.todo('liefert undefined, wenn das Feld fehlt oder der Payload kein JSON ist')
})

describe('trafficLightColor', () => {
  it.todo('ist unterhalb von warnFrom grün')
  it.todo('ist ab warnFrom gelb und ab alarmFrom rot (Grenzen einschließlich)')
})

describe('isStale', () => {
  it.todo('ist erst nach Ablauf von staleAfterSeconds wahr')
})

describe('LocalStorageDashboardRepository', () => {
  it.todo('liefert bei leerem Storage eine leere Liste')
  it.todo('save() + load() erhält Kacheln und Reihenfolge')
  it.todo('exportJson() + importJson() ergibt dasselbe Dashboard')
  it.todo('importJson() wirft bei ungültigen Daten und lässt das alte Dashboard unverändert')
})
