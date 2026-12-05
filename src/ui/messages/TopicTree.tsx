/**
 * AP4 – Topic-Baum (auf-/zuklappbar, mit Nachrichtenzählern und letztem Wert)
 *
 * Nutzt: useMessageStoreSnapshot().topicTree  (Schnittstelle B)
 */
import { useState } from 'react'
import { useMessageStore } from '../../app/hooks'
import type { TopicNode } from '../../contracts'
import { decodeMessagePayload, truncatePayloadPreview } from './messageUtils'

export interface TopicTreeProps {
  /** Aktuell ausgewähltes Topic oder `null` (= alle). */
  topicTree: TopicNode
  selectedTopic: string | null
  onSelectTopic: (topic: string | null) => void
}

export function TopicTree({ topicTree, selectedTopic, onSelectTopic }: TopicTreeProps) {
  const store = useMessageStore()
  const [expandedTopics, setExpandedTopics] = useState<ReadonlySet<string>>(() => new Set())

  function toggleExpanded(topic: string) {
    setExpandedTopics((current) => {
      const next = new Set(current)
      if (next.has(topic)) next.delete(topic)
      else next.add(topic)
      return next
    })
  }

  function renderNode(node: TopicNode, depth: number) {
    const expanded = expandedTopics.has(node.fullTopic)
    const hasChildren = node.children.length > 0
    const preview = node.lastMessage
      ? truncatePayloadPreview(decodeMessagePayload(store, node.lastMessage).display, 48)
      : ''

    return (
      <div className="topic-tree-node" key={node.fullTopic}>
        <div className="topic-tree-row" style={{ paddingInlineStart: depth * 12 }}>
          <button
            aria-label={`${expanded ? 'Zuklappen' : 'Aufklappen'} ${node.name}`}
            aria-expanded={hasChildren ? expanded : undefined}
            className="topic-tree-toggle"
            disabled={!hasChildren}
            onClick={() => toggleExpanded(node.fullTopic)}
            type="button"
          >
            {hasChildren ? (expanded ? '▾' : '▸') : '·'}
          </button>
          <button
            aria-pressed={selectedTopic === node.fullTopic}
            className={`topic-tree-select${selectedTopic === node.fullTopic ? ' is-selected' : ''}`}
            onClick={() => onSelectTopic(node.fullTopic)}
            type="button"
          >
            <span className="topic-tree-name">{node.name}</span>
            <span className="topic-tree-count" title={`${node.messageCount} auf diesem Topic`}>
              {node.totalMessageCount}
            </span>
            {preview && <span className="topic-tree-preview">{preview}</span>}
          </button>
        </div>
        {expanded && node.children.map((child) => renderNode(child, depth + 1))}
      </div>
    )
  }

  return (
    <section aria-label="Topics" className="message-panel topic-panel">
      <header className="message-panel-header">
        <h2>Topics</h2>
        <button
          aria-pressed={selectedTopic === null}
          onClick={() => onSelectTopic(null)}
          type="button"
        >
          Alle
        </button>
      </header>
      <div className="topic-tree">
        {topicTree.children.length === 0
          ? <p className="empty-message">Noch keine Topics empfangen.</p>
          : topicTree.children.map((node) => renderNode(node, 0))}
      </div>
    </section>
  )
}
