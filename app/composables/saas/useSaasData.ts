
import { computed, reactive } from 'vue'

export type TenantStatus = 'pending' | 'active' | 'due' | 'grace' | 'suspended'
export type InvoiceStatus = 'paid' | 'open' | 'overdue' | 'void'

export interface PlanDiscount {
  percent: number          // 1–90
  label: string            // e.g. "Launch promo"
  endsAt: string | null    // last day of the promo; null = until turned off
}

export interface Plan {
  id: string
  name: string
  tagline: string
  price: number            // per month, PHP
  maxEmployees: number     // 0 = unlimited
  highlights: string[]     // short bullets on the website plan cards
  modules: string[]
  popular?: boolean
  active: boolean
  discount?: PlanDiscount | null
}

export interface Tenant {
  id: number
  code: string
  name: string
  contact: string
  email: string
  phone: string
  planId: string
  status: TenantStatus
  employees: number
  createdAt: string        // YYYY-MM-DD
  paidUntil: string        // paid-until date (pending: first bill due date)
}

export interface Invoice {
  id: number
  number: string
  tenantId: number
  amount: number
  period: string           // e.g. "Dec 14, 2026 – Jan 13, 2027"
  issuedAt: string
  dueAt: string
  status: InvoiceStatus
  paidAt?: string
  method?: string          // GCash, Maya, QR Ph, Card, Bank transfer (manual)
}

export const GRACE_DAYS = 3
export const REMIND_DAYS_BEFORE = 7

export const ALL_MODULES = [
  'Employees', 'Timekeeping', 'Schedules', 'Leave Management', 'Payroll',
  'Contributions', 'Loans', 'Holiday Management', 'Approval Center',
  'Work From Home', 'Evaluations', 'Employee Portal', 'Reports & Analytics',
]

const state = reactive({
  plans: [
    {
      id: 'starter', name: 'Starter', tagline: 'For small teams getting organized',
      price: 1499, maxEmployees: 25, active: true,
      highlights: ['Up to 25 employees', 'Employee records (201 file)', 'Attendance / DTR', 'Basic payroll', 'Email support'],
      modules: ['Employees', 'Timekeeping', 'Schedules', 'Leave Management', 'Employee Portal'],
    },
    {
      id: 'pro', name: 'Pro', tagline: 'Complete HR and payroll for growing companies',
      price: 3999, maxEmployees: 100, popular: true, active: true,
      discount: { percent: 20, label: 'Launch promo', endsAt: '2027-01-31' },
      highlights: ['Up to 100 employees', 'Everything in Starter', 'Leave management', 'SSS / PhilHealth / Pag-IBIG', 'Payslips & 13th month'],
      modules: ['Employees', 'Timekeeping', 'Schedules', 'Leave Management', 'Payroll', 'Contributions', 'Loans', 'Holiday Management', 'Approval Center', 'Employee Portal'],
    },
    {
      id: 'business', name: 'Business', tagline: 'Multi-company HR with every module',
      price: 7999, maxEmployees: 0, active: true,
      highlights: ['Unlimited employees', 'Everything in Pro', 'Multi-branch / company', 'Roles & permissions', 'Reports + priority support'],
      modules: [...ALL_MODULES],
    },
  ] as Plan[],

  tenants: [
    { id: 1, code: 'TEN-0001', name: 'RWEB Solutions Corp.', contact: 'Maria Santos', email: 'hr@rwebsolutions.ph', phone: '0917 555 0101', planId: 'business', status: 'active', employees: 19, createdAt: '2026-06-01', paidUntil: '2027-01-01' },
    { id: 2, code: 'TEN-0002', name: 'Davao Fresh Foods Inc.', contact: 'Jose Ramirez', email: 'admin@davaofresh.ph', phone: '0918 555 0102', planId: 'pro', status: 'active', employees: 64, createdAt: '2026-08-12', paidUntil: '2027-01-12' },
    { id: 3, code: 'TEN-0003', name: 'Mindanao Logistics', contact: 'Ana Cruz', email: 'hr@mindalogistics.com', phone: '0919 555 0103', planId: 'pro', status: 'due', employees: 88, createdAt: '2026-09-18', paidUntil: '2026-12-18' },
    { id: 4, code: 'TEN-0004', name: 'Sunrise Dental Clinic', contact: 'Dr. Liza Tan', email: 'clinic@sunrisedental.ph', phone: '0920 555 0104', planId: 'starter', status: 'grace', employees: 12, createdAt: '2026-10-11', paidUntil: '2026-12-11' },
    { id: 5, code: 'TEN-0005', name: 'Bayview Hotel & Suites', contact: 'Carlo Mendoza', email: 'hr@bayviewhotel.ph', phone: '0921 555 0105', planId: 'business', status: 'active', employees: 214, createdAt: '2026-05-20', paidUntil: '2027-01-20' },
    { id: 6, code: 'TEN-0006', name: 'Kape Kultura Co.', contact: 'Mae Villanueva', email: 'owner@kapekultura.ph', phone: '0922 555 0106', planId: 'starter', status: 'pending', employees: 0, createdAt: '2026-12-15', paidUntil: '2026-12-15' },
    { id: 7, code: 'TEN-0007', name: 'Agri-Pro Supply', contact: 'Ramon Garcia', email: 'hr@agripro.ph', phone: '0923 555 0107', planId: 'pro', status: 'pending', employees: 0, createdAt: '2026-12-16', paidUntil: '2026-12-16' },
    { id: 8, code: 'TEN-0008', name: 'Bright Minds Academy', contact: 'Grace Lim', email: 'admin@brightminds.edu.ph', phone: '0924 555 0108', planId: 'pro', status: 'suspended', employees: 57, createdAt: '2026-07-02', paidUntil: '2026-11-30' },
    { id: 9, code: 'TEN-0009', name: 'Coastal Builders', contact: 'Mark Reyes', email: 'hr@coastalbuilders.ph', phone: '0925 555 0109', planId: 'business', status: 'active', employees: 176, createdAt: '2026-04-15', paidUntil: '2027-01-15' },
    { id: 10, code: 'TEN-0010', name: 'Urban Threads Retail', contact: 'Joy Navarro', email: 'people@urbanthreads.ph', phone: '0926 555 0110', planId: 'starter', status: 'active', employees: 22, createdAt: '2026-11-03', paidUntil: '2027-01-03' },
    { id: 11, code: 'TEN-0011', name: 'Peak Fitness Gym', contact: 'Leo Castillo', email: 'admin@peakfitness.ph', phone: '0927 555 0111', planId: 'starter', status: 'due', employees: 15, createdAt: '2026-10-19', paidUntil: '2026-12-19' },
    { id: 12, code: 'TEN-0012', name: 'Harbor Pharmacy', contact: 'Nina Flores', email: 'hr@harborpharmacy.ph', phone: '0928 555 0112', planId: 'pro', status: 'active', employees: 73, createdAt: '2026-09-05', paidUntil: '2027-01-05' },
  ] as Tenant[],

  invoices: [
    { id: 1, number: 'INV-2026-0141', tenantId: 3, amount: 3999, period: 'Dec 18, 2026 – Jan 17, 2027', issuedAt: '2026-12-11', dueAt: '2026-12-18', status: 'open' },
    { id: 2, number: 'INV-2026-0140', tenantId: 11, amount: 1499, period: 'Dec 19, 2026 – Jan 18, 2027', issuedAt: '2026-12-12', dueAt: '2026-12-19', status: 'open' },
    { id: 3, number: 'INV-2026-0139', tenantId: 4, amount: 1499, period: 'Dec 11, 2026 – Jan 10, 2027', issuedAt: '2026-12-04', dueAt: '2026-12-11', status: 'overdue' },
    { id: 4, number: 'INV-2026-0138', tenantId: 1, amount: 7999, period: 'Dec 1, 2026 – Dec 31, 2026', issuedAt: '2026-11-24', dueAt: '2026-12-01', status: 'paid', paidAt: '2026-11-28', method: 'GCash' },
    { id: 5, number: 'INV-2026-0137', tenantId: 10, amount: 1499, period: 'Dec 3, 2026 – Jan 2, 2027', issuedAt: '2026-11-26', dueAt: '2026-12-03', status: 'paid', paidAt: '2026-12-02', method: 'Maya' },
    { id: 6, number: 'INV-2026-0136', tenantId: 12, amount: 3999, period: 'Dec 5, 2026 – Jan 4, 2027', issuedAt: '2026-11-28', dueAt: '2026-12-05', status: 'paid', paidAt: '2026-12-04', method: 'QR Ph' },
    { id: 7, number: 'INV-2026-0135', tenantId: 2, amount: 3999, period: 'Dec 12, 2026 – Jan 11, 2027', issuedAt: '2026-12-05', dueAt: '2026-12-12', status: 'paid', paidAt: '2026-12-09', method: 'Card' },
    { id: 8, number: 'INV-2026-0134', tenantId: 9, amount: 7999, period: 'Dec 15, 2026 – Jan 14, 2027', issuedAt: '2026-12-08', dueAt: '2026-12-15', status: 'paid', paidAt: '2026-12-10', method: 'Bank transfer (manual)' },
    { id: 9, number: 'INV-2026-0133', tenantId: 5, amount: 7999, period: 'Dec 20, 2026 – Jan 19, 2027', issuedAt: '2026-12-13', dueAt: '2026-12-20', status: 'paid', paidAt: '2026-12-13', method: 'GCash' },
    { id: 10, number: 'INV-2026-0132', tenantId: 8, amount: 3999, period: 'Nov 30, 2026 – Dec 29, 2026', issuedAt: '2026-11-23', dueAt: '2026-11-30', status: 'overdue' },
    { id: 11, number: 'INV-2026-0120', tenantId: 1, amount: 7999, period: 'Nov 1, 2026 – Nov 30, 2026', issuedAt: '2026-10-25', dueAt: '2026-11-01', status: 'paid', paidAt: '2026-10-30', method: 'GCash' },
    { id: 12, number: 'INV-2026-0118', tenantId: 5, amount: 7999, period: 'Nov 20, 2026 – Dec 19, 2026', issuedAt: '2026-11-13', dueAt: '2026-11-20', status: 'paid', paidAt: '2026-11-18', method: 'Card' },
    { id: 13, number: 'INV-2026-0115', tenantId: 9, amount: 7999, period: 'Nov 15, 2026 – Dec 14, 2026', issuedAt: '2026-11-08', dueAt: '2026-11-15', status: 'paid', paidAt: '2026-11-14', method: 'QR Ph' },
    { id: 14, number: 'INV-2026-0110', tenantId: 2, amount: 3999, period: 'Nov 12, 2026 – Dec 11, 2026', issuedAt: '2026-11-05', dueAt: '2026-11-12', status: 'paid', paidAt: '2026-11-10', method: 'Maya' },
  ] as Invoice[],

  settings: {
    graceDays: GRACE_DAYS,
    remindDaysBefore: REMIND_DAYS_BEFORE,
    hitpayMode: 'sandbox' as 'sandbox' | 'live',
    supportEmail: 'support@rworkcentral.app',
  },

  // last 6 months collected (PHP), for the dashboard chart
  revenue: [
    { month: 'Jul', amount: 41980 },
    { month: 'Aug', amount: 52970 },
    { month: 'Sep', amount: 61970 },
    { month: 'Oct', amount: 70969 },
    { month: 'Nov', amount: 78466 },
    { month: 'Dec', amount: 37494 },
  ],
})

// ---------- helpers ----------
/** The promo counts only when it has a % and has not ended yet. */
export const isDiscountActive = (p?: Plan | null) =>
  !!p?.discount && p.discount.percent > 0 && (!p.discount.endsAt || p.discount.endsAt >= todayIso())

/** Monthly price after the promo (bills issued while the promo is active use this). */
export const effectivePrice = (p?: Plan | null) =>
  !p ? 0 : isDiscountActive(p) ? Math.round(p.price * (1 - p.discount!.percent / 100)) : p.price

/** "Launch promo · until Jan 31, 2027" */
export const discountText = (p?: Plan | null) =>
  !isDiscountActive(p) ? '' : `${p!.discount!.label || 'Promo'}${p!.discount!.endsAt ? ` · until ${fmtDate(p!.discount!.endsAt)}` : ''}`

/** "Up to 25 employees" / "Unlimited employees" (maxEmployees 0 = unlimited) */
export const limitText = (max: number) => (max > 0 ? `Up to ${max} employees` : 'Unlimited employees')
export const limitShort = (max: number) => (max > 0 ? String(max) : 'Unlimited')
export const peso = (n: number) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(n)

export const fmtDate = (d?: string) => {
  if (!d) return '—'
  const date = new Date(`${d}T12:00:00`)
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const addDays = (d: string, days: number) => {
  const date = new Date(`${d}T12:00:00`)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

export const addMonth = (d: string) => {
  const date = new Date(`${d}T12:00:00`)
  date.setMonth(date.getMonth() + 1)
  return date.toISOString().slice(0, 10)
}

export const todayIso = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86400000)

export const TENANT_STATUS: Record<TenantStatus, { label: string, tone: string, hint: string }> = {
  pending: { label: 'Awaiting payment', tone: 'purple', hint: 'Signed up; first bill not paid yet' },
  active: { label: 'Active', tone: 'green', hint: 'Paid and in good standing' },
  due: { label: 'Payment due', tone: 'blue', hint: 'Invoice sent, not yet due' },
  grace: { label: 'Grace period', tone: 'orange', hint: `Unpaid; access ends after ${GRACE_DAYS} days` },
  suspended: { label: 'No access', tone: 'red', hint: 'Unpaid; tenant cannot sign in' },
}

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string, tone: string }> = {
  paid: { label: 'Paid', tone: 'green' },
  open: { label: 'Open', tone: 'blue' },
  overdue: { label: 'Overdue', tone: 'red' },
  void: { label: 'Void', tone: 'gray' },
}

export const useSaasData = () => {
  const planById = (id: string) => state.plans.find(p => p.id === id)
  const tenantById = (id: number) => state.tenants.find(t => t.id === id)

  const stats = computed(() => {
    const t = state.tenants
    const paying = t.filter(x => x.status === 'active' || x.status === 'due')
    return {
      tenants: t.length,
      active: t.filter(x => x.status === 'active').length,
      pending: t.filter(x => x.status === 'pending').length,
      attention: t.filter(x => x.status === 'grace' || x.status === 'suspended' || x.status === 'due').length,
      mrr: paying.reduce((sum, x) => sum + (planById(x.planId)?.price ?? 0), 0),
      employees: t.reduce((sum, x) => sum + x.employees, 0),
      unpaid: state.invoices.filter(i => i.status === 'open' || i.status === 'overdue').reduce((s, i) => s + i.amount, 0),
    }
  })

  return { state, stats, planById, tenantById }
}
