/**
 * AP4 – Topic-Baum (auf-/zuklappbar, mit Nachrichtenzählern und letztem Wert)
 *
 * Nutzt: useMessageStoreSnapshot().topicTree  (Schnittstelle B)
 */
import { Placeholder } from '../../app/Placeholder'

export interface TopicTreeProps {
  /** Aktuell ausgewähltes Topic oder `null` (= alle). */
  selectedTopic: string | null
  onSelectTopic: (topic: string | null) => void
}

export function TopicTree(_props: TopicTreeProps) {
  // TODO(AP4)
  return <Placeholder owner="AP4" title="Topic-Baum" />
}
