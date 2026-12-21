/** Formatting helpers shared by the Billing page. */

export const peso = (n: number) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(n)

export const fmtDate = (d?: string) => {
  if (!d) return '—'
  const date = new Date(`${d}T12:00:00`)
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
