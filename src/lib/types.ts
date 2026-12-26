import type { Currency } from './money'
import type { ISODate } from './dates'

export type Cycle = 'week' | 'month' | 'year'
export type Usage = 'yes' | 'some' | 'no'

export interface Trial { ends: ISODate; cancelBy: ISODate; days?: number }
export interface Pause { from: ISODate; to: ISODate }
export interface PriceChange { date: ISODate; from: number; to: number }

export interface Split {
  people: string[]                          // always includes 'You'
  mode: 'equal' | 'custom'
  amounts: Record<string, number>           // used when mode is custom
  payer: string                             // who pays the service
  rotate: boolean                           // payer rotates monthly
  group: string                             // group id, '' when none
  paid: Record<ISODate, Record<string, boolean>>  // charge date → who has paid
}

export interface Subscription {
  id: string
  name: string
  plan?: string
  price: number
  cur: Currency
  cycle: Cycle
  anchor: ISODate            // any one charge date; others repeat from it
  cat: string
  startedAt?: ISODate
  status?: 'active' | 'cancelled'
  endedAt?: ISODate | null
  trial?: Trial | null
  pauses?: Pause[]
  split?: Split | null
  history?: PriceChange[]
  usage?: Record<string, Usage>   // YYYY-MM → answer
  reminders?: number[]            // days before; falls back to settings
  cancelBy?: ISODate
  onStudent?: boolean
  fullPrice?: number
  reverify?: ISODate
  pay?: string
  notes?: string
}

export interface GroupMember { n: string; s: string }
export interface Group { id: string; name: string; synced: boolean; members: GroupMember[]; feed: { t: ISODate; m: string }[] }
