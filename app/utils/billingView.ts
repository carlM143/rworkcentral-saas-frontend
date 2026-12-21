/** Pure helpers for the Billing page and banner. */

export const DUE_REMIND_DAYS = 7

const days = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86400000)

const pesos = (n: number) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(n)

/**
 * Notice for an upcoming payment. null when there is no due date or it is
 * more than 7 days away; 'info' 1-7 days before; 'warn' on the due day or later.
 */
export const dueBanner = (
  paidUntil: string | null,
  today: string,
  amount: number | null,
): { tone: 'info' | 'warn', text: string } | null => {
  if (!paidUntil) return null
  const left = days(today, paidUntil)
  if (left > DUE_REMIND_DAYS) return null

  const what = amount ? `Your payment of ${pesos(amount)}` : 'Your payment'
  if (left > 0) {
    return { tone: 'info', text: `${what} is due in ${left} day${left === 1 ? '' : 's'}.` }
  }
  if (left === 0) return { tone: 'warn', text: `${what} is due today.` }
  const late = -left
  return { tone: 'warn', text: `${what} is ${late} day${late === 1 ? '' : 's'} overdue.` }
}

/** Employees used against the plan limit. limit 0 = unlimited (never at limit). */
export const usage = (used: number, limit: number): { label: string, pct: number, atLimit: boolean } => {
  if (!limit || limit <= 0) return { label: 'Unlimited', pct: 0, atLimit: false }
  return {
    label: `${used} of ${limit}`,
    pct: Math.min(100, Math.round((used / limit) * 100)),
    atLimit: used >= limit,
  }
}
