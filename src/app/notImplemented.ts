/**
 * Hilfsfunktion für das Grundgerüst: markiert noch fehlende Funktionalität.
 * Sobald alle Arbeitspakete fertig sind, darf es keine Aufrufe mehr geben
 * (Tipp: `git grep notImplemented`).
 */
export function notImplemented(what: string): never {
  throw new Error(`Noch nicht implementiert: ${what}`)
}
