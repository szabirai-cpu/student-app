// Currencies, conversion and formatting.
export type Currency = 'USD' | 'EUR' | 'GBP' | 'INR' | 'BDT' | 'CAD' | 'AUD'

/** Units per 1 USD. */
export type Rates = Record<Currency, number>
/** Used until live rates have been fetched once. */
export const SAMPLE_RATES: Rates = { USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.2, BDT: 119.5, CAD: 1.37, AUD: 1.52 }

let active: Rates = SAMPLE_RATES
/** The rates every conversion uses: the last saved live rates, or the samples. Set by the app on load and after each fetch. */
export const activeRates = (): Rates => active
export function setActiveRates(r: Rates | null | undefined) { active = r ?? SAMPLE_RATES }

export const CURRENCIES = Object.keys(SAMPLE_RATES) as Currency[]
export const SYMBOL: Record<Currency, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹', BDT: '৳', CAD: 'CA$', AUD: 'A$' }
export const CURRENCY_NAME: Record<Currency, string> = {
  USD: 'US dollar', EUR: 'Euro', GBP: 'British pound', INR: 'Indian rupee', BDT: 'Bangladeshi taka', CAD: 'Canadian dollar', AUD: 'Australian dollar',
}

/** Taka and rupee amounts are shown and rounded as whole numbers. */
export const isWhole = (cur: Currency) => cur === 'BDT' || cur === 'INR'

export function convert(amount: number, from: Currency, to: Currency, rates: Rates = active): number {
  return (amount / rates[from]) * rates[to]
}

export function roundFor(amount: number, cur: Currency): number {
  return isWhole(cur) ? Math.round(amount) : Math.round(amount * 100) / 100
}

export function formatMoney(amount: number, cur: Currency, opts: { hidden?: boolean } = {}): string {
  if (opts.hidden) return SYMBOL[cur] + '•••'
  const digits = isWhole(cur) ? 0 : 2
  return SYMBOL[cur] + Number(amount).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
