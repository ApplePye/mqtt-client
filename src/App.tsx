/**
 * Seitenlayout (Integrationsschicht – gehört keinem Arbeitspaket allein).
 *
 * Jedes Arbeitspaket liefert seine Komponenten; hier werden sie nur platziert.
 * Änderungen am Layout bitte im Team absprechen.
 *
 *  ┌──────────────────────────────────────────────────────────────┐
 *  │ Kopfzeile                          ConnectionStatusBadge (AP3)│
 *  ├───────────────────┬──────────────────────────────────────────┤
 *  │ ConnectionPanel   │                                          │
 *  │ (AP3)             │  MessagesView (AP4)                      │
 *  ├───────────────────┤  TopicTree │ MessageList │ MessageDetail │
 *  │ SubscriptionPanel │                                          │
 *  │ (AP3)             │                                          │
 *  ├───────────────────┤                                          │
 *  │ PublishPanel (AP3)│                                          │
 *  └───────────────────┴──────────────────────────────────────────┘
 *  DashboardView (AP5) steht in der Hauptspalte unter der MessagesView.
 */
import { ConnectionPanel } from './ui/control/ConnectionPanel'
import { ConnectionStatusBadge } from './ui/control/ConnectionStatusBadge'
import { PublishPanel } from './ui/control/PublishPanel'
import { SubscriptionPanel } from './ui/control/SubscriptionPanel'
import { DashboardView } from './ui/dashboard/DashboardView'
import { MessagesView } from './ui/messages/MessagesView'

export function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>MQTT Web Client</h1>
        <ConnectionStatusBadge />
      </header>
      <aside className="app-sidebar">
        <ConnectionPanel />
        <SubscriptionPanel />
        <PublishPanel />
      </aside>
      <main className="app-main">
        <MessagesView />
        <DashboardView />
      </main>
    </div>
  )
}
