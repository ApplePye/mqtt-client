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
export function topicMatches(filter: string, topic: string): boolean {
  if (!isValidTopicFilter(filter)) {
    return false
  }

  if (
    topic.startsWith('$') &&
    (filter.startsWith('#') || filter.startsWith('+'))
  ) {
    return false
  }

  const filterLevels = filter.split('/')
  const topicLevels = topic.split('/')

  for (let i = 0; i < filterLevels.length; i++) {
    const level = filterLevels[i]

    if (level === '#') {
      return true
    }

    if (i >= topicLevels.length) {
      return false
    }

    if (level !== '+' && level !== topicLevels[i]) {
      return false
    }
  }

  return filterLevels.length === topicLevels.length
}

/** Prüft, ob ein Topic-Filter syntaktisch gültig ist (z. B. für query({ topicFilter })). */
export function isValidTopicFilter(filter: string): boolean {
  if (
    filter.length === 0 ||
    filter.includes('\u0000') ||
    new TextEncoder().encode(filter).length > 65535
  ) {
    return false
  }

  const levels = filter.split('/')

  for (let i = 0; i < levels.length; i++) {
    const level = levels[i]

    if (level.includes('#')) {
      if (level !== '#' || i !== levels.length - 1) {
        return false
      }
    }

    if (level.includes('+') && level !== '+') {
      return false
    }
  }

  return true
}
