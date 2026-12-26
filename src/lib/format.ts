// Small display helpers shared by screens.
import { catalogFor } from './catalog'
import type { Subscription } from './types'

export function hashColor(name: string): string {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360
  return `hsl(${h} 45% 42%)`
}
export const brandColor = (name: string) => catalogFor(name)?.col ?? hashColor(name)
export const cycleWord = (s: Subscription) => (s.cycle === 'year' ? 'Yearly' : s.cycle === 'week' ? 'Weekly' : 'Monthly')
export const perWord = (s: Subscription) => (s.cycle === 'year' ? '/yr' : s.cycle === 'week' ? '/wk' : '/mo')
/** "3 days before, day of" */
export const remText = (a: number[]) => a.length ? [...a].sort((x, y) => y - x).map((x) => (x === 0 ? 'day of' : `${x} day${x > 1 ? 's' : ''} before`)).join(', ') : 'Off'
