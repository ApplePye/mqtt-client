/**
 * AP5 – Dashboard speichern, laden, exportieren und importieren.
 *
 * Interne Schnittstelle von AP5.
 */
import { notImplemented } from '../../app/notImplemented'
import type { Tile } from './tiles'

export interface DashboardRepository {
  /** Kacheln in Anzeigereihenfolge. */
  load(): Tile[]
  save(tiles: readonly Tile[]): void
  exportJson(): string
  /** Ersetzt das Dashboard. Wirft bei ungültigen Daten, das alte bleibt dann erhalten. */
  importJson(json: string): Tile[]
}

export class LocalStorageDashboardRepository implements DashboardRepository {
  private readonly storage: Storage
  private readonly key: string

  /** `storage` ist austauschbar, damit sich die Klasse ohne Browser testen lässt. */
  constructor(storage: Storage, key = 'mqtt-client.dashboard') {
    this.storage = storage
    this.key = key
  }

  load(): Tile[] {
    // TODO(AP5)
    return []
  }

  save(_tiles: readonly Tile[]): void {
    notImplemented('LocalStorageDashboardRepository.save (AP5)')
  }

  exportJson(): string {
    notImplemented('LocalStorageDashboardRepository.exportJson (AP5)')
  }

  importJson(_json: string): Tile[] {
    notImplemented('LocalStorageDashboardRepository.importJson (AP5)')
  }
}
