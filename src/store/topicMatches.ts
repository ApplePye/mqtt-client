/**
 * AP2 – Prüft, ob ein Topic zu einem MQTT-Topic-Filter passt.
 *
 * Regeln (MQTT 3.1.1, Abschnitt 4.7):
 *  - `+` steht für genau eine Ebene:      `haus/+/temp` passt zu `haus/kueche/temp`
 *  - `#` steht für beliebig viele Ebenen (auch null) und darf nur am Ende stehen:
 *                                          `haus/#` passt zu `haus`, `haus/a`, `haus/a/b`
 *  - Topics, die mit `$` beginnen (z. B. `$SYS/...`), passen NICHT zu Filtern,
 *    die mit einer Wildcard beginnen.
 *
 * @example topicMatches('haus/+/temp', 'haus/kueche/temp') // true
 */
import { notImplemented } from '../app/notImplemented'

export function topicMatches(_filter: string, _topic: string): boolean {
  // TODO(AP2)
  notImplemented('topicMatches (AP2)')
}

/** Prüft, ob ein Topic-Filter syntaktisch gültig ist (z. B. für query({ topicFilter })). */
export function isValidTopicFilter(_filter: string): boolean {
  // TODO(AP2)
  notImplemented('isValidTopicFilter (AP2)')
}
