/**
 * AP4 – Verlaufsdiagramm für numerische Payloads eines Topics
 * (selbst gezeichnetes SVG-Liniendiagramm, KEINE Chart-Bibliothek).
 *
 * Datenquelle: useMessageStore().getHistory(topic) + decodePayload(...).numeric
 */
import { Placeholder } from '../../app/Placeholder'

export interface ValueChartProps {
  topic: string
  /** Höchstens so viele Messwerte anzeigen (die neuesten). */
  maxPoints?: number
}

export function ValueChart(_props: ValueChartProps) {
  // TODO(AP4)
  return <Placeholder owner="AP4" title="Werteverlauf" />
}
