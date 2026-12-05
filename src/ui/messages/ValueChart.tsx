/**
 * AP4 – Verlaufsdiagramm für numerische Payloads eines Topics
 * (selbst gezeichnetes SVG-Liniendiagramm, KEINE Chart-Bibliothek).
 *
 * Datenquelle: useMessageStore().getHistory(topic) + decodePayload(...).numeric
 */
import { useMemo } from 'react'
import { useMessageStore } from '../../app/hooks'
import type { MqttMessage } from '../../contracts'
import { decodeMessagePayload, formatMessageTime, scaleChartValues } from './messageUtils'

export interface ValueChartProps {
  topic: string
  messages: readonly MqttMessage[]
  paused: boolean
  /** Höchstens so viele Messwerte anzeigen (die neuesten). */
  maxPoints?: number
}

export function ValueChart({ topic, messages: displayedMessages, paused, maxPoints = 40 }: ValueChartProps) {
  const store = useMessageStore()
  const pointsLimit = Number.isFinite(maxPoints) ? Math.max(1, Math.floor(maxPoints)) : 40
  const history = useMemo(() => {
    let messages: readonly MqttMessage[]
    if (paused) {
      messages = displayedMessages.filter((message) => message.topic === topic)
    } else {
      try {
        messages = store.getHistory(topic)
      } catch {
        messages = []
      }
      if (messages.length === 0) {
        messages = displayedMessages.filter((message) => message.topic === topic)
      }
    }
    return messages
      .map((message) => ({ message, numeric: decodeMessagePayload(store, message).numeric }))
      .filter((item): item is { message: MqttMessage; numeric: number } => item.numeric !== undefined && Number.isFinite(item.numeric))
      .sort((left, right) => left.message.receivedAt - right.message.receivedAt)
      .slice(-pointsLimit)
  }, [displayedMessages, paused, pointsLimit, store, topic])

  const width = 520
  const height = 220
  const padding = 44
  const scale = scaleChartValues(history.map((item) => item.numeric), width, height, padding)
  const path = scale.points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ')
  const firstTime = history[0] ? formatMessageTime(history[0].message.receivedAt) : ''
  const lastMessage = history.at(-1)?.message
  const lastTime = lastMessage ? formatMessageTime(lastMessage.receivedAt) : ''
  const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 })

  return (
    <div className="value-chart">
      <h3>Verlauf: {topic}</h3>
      {history.length === 0 || scale.min === null || scale.max === null
        ? <p className="empty-message">Keine numerischen Werte für dieses Topic.</p>
        : <svg aria-label={`Numerischer Verlauf von ${topic}`} role="img" viewBox={`0 0 ${width} ${height}`}>
            <line className="chart-grid" x1={padding} x2={width - padding} y1={padding} y2={padding} />
            <line className="chart-grid" x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} />
            <line className="chart-axis" x1={padding} x2={padding} y1={padding} y2={height - padding} />
            <line className="chart-axis" x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} />
            <text className="chart-label" textAnchor="end" x={padding - 6} y={padding + 4}>{numberFormat.format(scale.max)}</text>
            <text className="chart-label" textAnchor="end" x={padding - 6} y={height - padding + 4}>{numberFormat.format(scale.min)}</text>
            <text className="chart-label" textAnchor="start" x={padding} y={height - 10}>{firstTime}</text>
            <text className="chart-label" textAnchor="end" x={width - padding} y={height - 10}>{lastTime}</text>
            <path className="chart-line" d={path} />
            {scale.points.map((point, index) => (
              <circle className="chart-point" cx={point.x} cy={point.y} key={`${history[index].message.id}`} r="3" />
            ))}
          </svg>}
    </div>
  )
}
