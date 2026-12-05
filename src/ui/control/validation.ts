import type { ConnectionOptions } from '../../contracts'

const encoder = new TextEncoder()

function validMqttString(value: string): boolean {
  return !value.includes('\0') && !/[\uD800-\uDFFF]/u.test(value) && encoder.encode(value).length <= 65535
}

/** Prüft MQTT-Topic-Namen vor Publish und Last Will. Leerzeichen sind gültige Zeichen. */
export function validateTopic(topic: string): string | null {
  if (!topic) return 'Bitte ein Topic eingeben.'
  if (!validMqttString(topic)) return 'Das Topic enthält ungültige Zeichen oder ist länger als 65535 UTF-8-Bytes.'
  if (/[+#]/.test(topic)) return 'Ein Topic darf keine Wildcards (+ oder #) enthalten.'
  return null
}

/** Prüft Wildcards nach MQTT. Leere Ebenen und $SYS-Filter sind zulässig. */
export function validateTopicFilter(filter: string): string | null {
  if (!filter) return 'Bitte einen Topic-Filter eingeben.'
  if (!validMqttString(filter)) return 'Der Topic-Filter enthält ungültige Zeichen oder ist zu lang.'
  const levels = filter.split('/')
  for (const [index, level] of levels.entries()) {
    if (level.includes('+') && level !== '+') return '+ muss eine vollständige Topic-Ebene ersetzen.'
    if (level.includes('#') && (level !== '#' || index !== levels.length - 1)) {
      return '# muss allein auf der letzten Topic-Ebene stehen.'
    }
  }
  return null
}

/** Liefert die erste verständliche Fehlermeldung zu einem Verbindungsformular. */
export function validateConnectionOptions(options: ConnectionOptions): string | null {
  try {
    const url = new URL(options.brokerUrl)
    if (!/^wss?:\/\//.test(options.brokerUrl) || !url.hostname) throw new Error()
    if (url.username || url.password || url.hash) return 'Zugangsdaten bitte in die eigenen Felder eintragen. Die Broker-URL darf kein Fragment enthalten.'
  } catch { return 'Die Broker-URL muss eine gültige ws://- oder wss://-Adresse sein.' }
  if (!options.clientId.trim() || !validMqttString(options.clientId)) return 'Bitte eine gültige Client-ID eingeben.'
  if (!Number.isInteger(options.keepAliveSeconds) || options.keepAliveSeconds < 0 || options.keepAliveSeconds > 65535) {
    return 'Keep-Alive muss eine ganze Zahl zwischen 0 und 65535 Sekunden sein.'
  }
  if (options.lastWill) return validateTopic(options.lastWill.topic)
  return null
}

/** Einheitliche Rückmeldung, auch wenn ein Client einen anderen Wert als Error wirft. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Ersetzt die dokumentierten Platzhalter bei jeder periodischen Veröffentlichung neu. */
export function expandPayload(payload: string, counter: number, timestamp: string): string {
  return payload.replaceAll('{{counter}}', String(counter)).replaceAll('{{timestamp}}', timestamp)
}
