/**
 * AP4 – Nachrichtenliste (neueste oben, filterbar, pausierbar)
 *
 * Nutzt: useMessageStoreSnapshot(), useMessageStore().query()/decodePayload()  (Schnittstelle B)
 */
import { Placeholder } from '../../app/Placeholder'

export interface MessageListProps {
  /** Nur Nachrichten dieses Topics (und darunter) anzeigen; `null` = alle. */
  selectedTopic: string | null
  selectedMessageId: string | null
  onSelectMessage: (messageId: string) => void
}

export function MessageList(_props: MessageListProps) {
  // TODO(AP4)
  return <Placeholder owner="AP4" title="Nachrichten" />
}
