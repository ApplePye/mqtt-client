/**
 * AP4 – Container der Nachrichtenansicht
 *
 * Hält den UI-Zustand, den sich die Teilkomponenten teilen (ausgewähltes Topic,
 * ausgewählte Nachricht, Filtertext, pausiert ja/nein) und verteilt ihn per Props.
 *
 * Nutzt: useMessageStoreSnapshot(), useMessageStore()  (Schnittstelle B)
 */
import { MessageDetail } from './MessageDetail'
import { MessageList } from './MessageList'
import { TopicTree } from './TopicTree'

export function MessagesView() {
  // TODO(AP4): Zustand mit useState verwalten und an die Teilkomponenten durchreichen
  return (
    <div className="messages-view">
      <TopicTree selectedTopic={null} onSelectTopic={() => {}} />
      <MessageList selectedTopic={null} selectedMessageId={null} onSelectMessage={() => {}} />
      <MessageDetail message={null} />
    </div>
  )
}
