/**
 * AP4 – Nachrichtenliste (neueste oben, filterbar, pausierbar)
 *
 * Nutzt: useMessageStoreSnapshot(), useMessageStore().query()/decodePayload()  (Schnittstelle B)
 */
import { useMemo, useState } from 'react'
import { useMessageStore } from '../../app/hooks'
import type { MqttMessage } from '../../contracts'
import { decodeMessagePayload, formatMessageTime, truncatePayloadPreview } from './messageUtils'

const PAGE_SIZE = 100

export interface MessageListProps {
  messages: readonly MqttMessage[]
  /** Nur Nachrichten dieses Topics (und darunter) anzeigen; `null` = alle. */
  selectedTopic: string | null
  selectedMessageId: string | null
  onSelectMessage: (messageId: string | null) => void
  filterText: string
  onFilterTextChange: (text: string) => void
  paused: boolean
  newMessageCount: number
  onTogglePause: () => void
  onClearMessages: () => void
}

export function MessageList(props: MessageListProps) {
  return <MessageListContent key={JSON.stringify([props.filterText, props.selectedTopic])} {...props} />
}

function MessageListContent({
  messages,
  selectedTopic,
  selectedMessageId,
  onSelectMessage,
  filterText,
  onFilterTextChange,
  paused,
  newMessageCount,
  onTogglePause,
  onClearMessages,
}: MessageListProps) {
  const store = useMessageStore()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [exportError, setExportError] = useState('')

  const filteredMessages = useMemo(() => {
    const text = filterText.trim().toLocaleLowerCase()
    const query = {
      ...(selectedTopic ? { topicFilter: `${selectedTopic}/#` } : {}),
      ...(text ? { text: filterText.trim() } : {}),
    }
    let queried: readonly MqttMessage[]
    try {
      queried = store.query(query)
    } catch {
      queried = []
    }

    const displayedIds = new Set(messages.map((message) => message.id))
    const candidates = queried.length > 0
      ? queried.filter((message) => displayedIds.has(message.id))
      : messages

    return candidates
      .filter((message) => !selectedTopic || message.topic === selectedTopic || message.topic.startsWith(`${selectedTopic}/`))
      .filter((message) => {
        if (!text) return true
        const payload = decodeMessagePayload(store, message).display.toLocaleLowerCase()
        return message.topic.toLocaleLowerCase().includes(text) || payload.includes(text)
      })
      .sort((left, right) => right.receivedAt - left.receivedAt)
  }, [filterText, messages, selectedTopic, store])

  function exportMessages() {
    setExportError('')
    try {
      const query = {
        ...(selectedTopic ? { topicFilter: `${selectedTopic}/#` } : {}),
        ...(filterText.trim() ? { text: filterText.trim() } : {}),
      }
      const content = store.export('json', query)
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `mqtt-messages-${new Date().toISOString().replaceAll(':', '-')}.json`
      document.body.append(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      setExportError('Export derzeit nicht verfügbar.')
    }
  }

  const visibleMessages = filteredMessages.slice(0, visibleCount)

  return (
    <section aria-label="Nachrichten" className="message-panel message-list-panel">
      <header className="message-panel-header">
        <h2>Nachrichten <span className="topic-tree-count">({filteredMessages.length})</span></h2>
      </header>
      <div className="message-list-toolbar">
        <input
          aria-label="Nachrichten durchsuchen"
          className="message-filter"
          onChange={(event) => onFilterTextChange(event.target.value)}
          placeholder="Topic oder Payload filtern"
          type="search"
          value={filterText}
        />
        <button onClick={onTogglePause} type="button">{paused ? 'Fortsetzen' : 'Pause'}</button>
        <button onClick={onClearMessages} type="button">Leeren</button>
        <button onClick={exportMessages} type="button">Exportieren</button>
        {paused && <span className="paused-notice" role="status">{newMessageCount} neue Nachrichten</span>}
        {exportError && <span className="paused-notice" role="alert">{exportError}</span>}
      </div>
      {visibleMessages.length === 0
        ? <p className="empty-message">Keine passenden Nachrichten.</p>
        : <ul className="message-list">
            {visibleMessages.map((message) => {
              const payload = decodeMessagePayload(store, message)
              return (
                <li className={`message-row${selectedMessageId === message.id ? ' is-selected' : ''}`} key={message.id}>
                  <button
                    aria-pressed={selectedMessageId === message.id}
                    className="message-row-button"
                    onClick={() => onSelectMessage(message.id)}
                    type="button"
                  >
                    <time className="message-time" dateTime={new Date(message.receivedAt).toISOString()}>
                      {formatMessageTime(message.receivedAt)}
                    </time>
                    <span className="message-topic" title={message.topic}>{message.topic}</span>
                    <span className="message-flags">QoS {message.qos}{message.retain ? ' · Retain' : ''}</span>
                    <span className="message-preview">{truncatePayloadPreview(payload.display)}</span>
                  </button>
                </li>
              )
            })}
          </ul>}
      {filteredMessages.length > visibleCount && (
        <div className="list-footer">
          Zeige {visibleMessages.length} von {filteredMessages.length}
          <button onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} type="button">Mehr laden</button>
        </div>
      )}
    </section>
  )
}
