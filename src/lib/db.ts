// On-device storage in IndexedDB (through Dexie). Nothing here leaves the device.
// Bump the version and add an upgrade() whenever the stored shape changes, so existing data is migrated.
import Dexie, { type Table } from 'dexie'
import type { Group, Subscription } from './types'
import { normalizeState, type AppState } from './state'

type Meta = Omit<AppState, 'subs' | 'groups'>
interface MetaRow { key: 'meta'; value: Meta }

export class SubwiseDB extends Dexie {
  subs!: Table<Subscription, string>
  groups!: Table<Group, string>
  meta!: Table<MetaRow, string>

  constructor(name = 'subwise') {
    super(name)
    this.version(1).stores({
      subs: 'id, name, anchor, status',
      groups: 'id',
      meta: 'key',
    })
  }

  /** The saved state, or null on first run. */
  async load(): Promise<AppState | null> {
    const row = await this.meta.get('meta')
    if (!row) return null
    const [subs, groups] = await Promise.all([this.subs.toArray(), this.groups.toArray()])
    return normalizeState({ ...row.value, subs, groups } as AppState)
  }

  /** Replaces everything (used for example data, fresh start and restore). */
  async replaceAll(state: AppState): Promise<void> {
    const { subs, groups, ...meta } = state
    await this.transaction('rw', this.subs, this.groups, this.meta, async () => {
      await Promise.all([this.subs.clear(), this.groups.clear()])
      await this.subs.bulkPut(subs)
      await this.groups.bulkPut(groups)
      await this.meta.put({ key: 'meta', value: meta })
    })
  }

  async putSub(s: Subscription) { await this.subs.put(s) }
  async deleteSub(id: string) { await this.subs.delete(id) }
  async putGroup(g: Group) { await this.groups.put(g) }
  async putMeta(state: AppState) {
    const { subs: _s, groups: _g, ...meta } = state
    void _s; void _g
    await this.meta.put({ key: 'meta', value: meta })
  }

  async clearAll() {
    await this.transaction('rw', this.subs, this.groups, this.meta, async () => {
      await Promise.all([this.subs.clear(), this.groups.clear(), this.meta.clear()])
    })
  }
}

export const db = new SubwiseDB()

/** Asks the browser not to clear our data when space runs low. Returns whether it agreed. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return false
  }
}
