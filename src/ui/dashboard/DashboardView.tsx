/**
 * AP5 – Dashboard aus frei konfigurierbaren Kacheln
 *
 * Nutzt: useMqttClient().publish(), useConnectionStatus()      (Schnittstelle A)
 *        useMessageStoreSnapshot(), useMessageStore()
 *        .getHistory()/decodePayload()                         (Schnittstelle B)
 *        DashboardRepository, tiles.ts                         (intern, AP5)
 */
import { Placeholder } from '../../app/Placeholder'

export function DashboardView() {
  // TODO(AP5): Kachel-Komponenten in eigene Dateien in diesem Ordner auslagern
  return <Placeholder owner="AP5" title="Dashboard" />
}
