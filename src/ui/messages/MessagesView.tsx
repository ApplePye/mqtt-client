/**
 * AP4 – Container der Nachrichtenansicht
 *
 * Hält den UI-Zustand, den sich die Teilkomponenten teilen (ausgewähltes Topic,
 * ausgewählte Nachricht, Filtertext, pausiert ja/nein) und verteilt ihn per Props.
 *
 * Nutzt: useMessageStoreSnapshot(), useMessageStore()  (Schnittstelle B)
 */
import { useState } from 'react'
import type { MqttMessage, TopicNode } from '../../contracts'
import { useMessageStore, useMessageStoreSnapshot } from '../../app/hooks'
import { MessageDetail } from './MessageDetail'
import { MessageList } from './MessageList'
import { TopicTree } from './TopicTree'
import './MessagesView.css'

export function MessagesView() {
  const store = useMessageStore()
  const snapshot = useMessageStoreSnapshot()
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null)
  const [filterText, setFilterText] = useState('')
  const [paused, setPaused] = useState(false)
  const [pausedMessages, setPausedMessages] = useState<readonly MqttMessage[] | null>(null)
  const [pausedTopicTree, setPausedTopicTree] = useState<TopicNode | null>(null)
  const [pausedTotalReceived, setPausedTotalReceived] = useState(0)

  const displayedMessages = paused ? pausedMessages ?? snapshot.messages : snapshot.messages
  const displayedTopicTree = paused ? pausedTopicTree ?? snapshot.topicTree : snapshot.topicTree
  const newMessageCount = paused ? Math.max(0, snapshot.totalReceived - pausedTotalReceived) : 0
  const selectedMessage = displayedMessages.find((message) => message.id === selectedMessageId) ?? null

  function togglePause() {
    if (paused) {
      setPaused(false)
      setPausedMessages(null)
      setPausedTopicTree(null)
      return
    }
    setPausedMessages(snapshot.messages)
    setPausedTopicTree(snapshot.topicTree)
    setPausedTotalReceived(snapshot.totalReceived)
    setPaused(true)
  }

  function clearMessages() {
    store.clear()
    setSelectedMessageId(null)
  }

  return (
    <div className="messages-view">
      <TopicTree
        topicTree={displayedTopicTree}
        selectedTopic={selectedTopic}
        onSelectTopic={(topic) => {
          setSelectedTopic(topic)
          setSelectedMessageId(null)
        }}
      />
      <MessageList
        messages={displayedMessages}
        selectedTopic={selectedTopic}
        selectedMessageId={selectedMessageId}
        onSelectMessage={setSelectedMessageId}
        filterText={filterText}
        onFilterTextChange={setFilterText}
        paused={paused}
        newMessageCount={newMessageCount}
        onTogglePause={togglePause}
        onClearMessages={clearMessages}
      />
      <MessageDetail key={selectedMessage?.id ?? 'empty'} message={selectedMessage} messages={displayedMessages} paused={paused} />
    </div>
  )
}
