/**
 * AP4 – Detailansicht einer Nachricht
 * (Topic, QoS, Retain, Zeitstempel, Payload je nach Format: JSON eingerückt / Text / Hex;
 *  bei numerischen Payloads zusätzlich das Verlaufsdiagramm <ValueChart>).
 *
 * Nutzt: useMessageStore().decodePayload()/getHistory()  (Schnittstelle B)
 */
import type { MqttMessage } from '../../contracts'
import { Placeholder } from '../../app/Placeholder'

export interface MessageDetailProps {
  message: MqttMessage | null
}

export function MessageDetail(_props: MessageDetailProps) {
  // TODO(AP4)
  return <Placeholder owner="AP4" title="Nachrichtendetails" />
}
