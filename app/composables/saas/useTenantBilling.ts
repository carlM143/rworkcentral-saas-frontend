import { computed, reactive, watch } from 'vue'
import {
  GRACE_DAYS, REMIND_DAYS_BEFORE, addDays, addMonth, daysBetween, fmtDate, peso, todayIso,
  useSaasData, type InvoiceStatus, type TenantStatus, effectivePrice } from './useSaasData'

export interface TenantInvoice {
  number: string
  period: string
  amount: number
  issuedAt: string
  dueAt: string
  status: InvoiceStatus
  paidAt?: string
  method?: string
}

const PREVIEW_KEY = 'rw-billing-preview'
const ORDER: TenantStatus[] = ['pending', 'active', 'due', 'grace', 'suspended']

const state = reactive({
  ready: false,
  status: 'pending' as TenantStatus,
  planId: 'pro',
  employees: 19,
  paidUntil: '',
  invoices: [] as TenantInvoice[],
})

const periodText = (from: string) => `${fmtDate(from)} – ${fmtDate(addDays(addMonth(from), -1))}`

/** Builds sample dates for a status, counted from today. */
const applyPreset = (status: TenantStatus) => {
  const { planById } = useSaasData()
  const price = effectivePrice(planById(state.planId)) // promo price while a promo is on
  const today = todayIso()
  const history: TenantInvoice[] = [
    { number: 'INV-2026-0098', period: periodText(addDays(today, -40)), amount: price, issuedAt: addDays(today, -47), dueAt: addDays(today, -40), status: 'paid', paidAt: addDays(today, -42), method: 'GCash' },
    { number: 'INV-2026-0071', period: periodText(addDays(today, -70)), amount: price, issuedAt: addDays(today, -77), dueAt: addDays(today, -70), status: 'paid', paidAt: addDays(today, -71), method: 'QR Ph' },
  ]

  state.status = status
  if (status === 'pending') {
    // Just signed up: the first bill is due now
    state.paidUntil = today
    state.invoices = [{ number: 'INV-2026-0144', period: periodText(today), amount: price, issuedAt: today, dueAt: today, status: 'open' }]
  } else if (status === 'active') {
    state.paidUntil = addDays(today, 20)
    state.invoices = [{ number: 'INV-2026-0121', period: periodText(addDays(today, -10)), amount: price, issuedAt: addDays(today, -17), dueAt: addDays(today, -10), status: 'paid', paidAt: addDays(today, -11), method: 'Maya' }, ...history]
  } else if (status === 'due') {
    state.paidUntil = addDays(today, 5)
    state.invoices = [{ number: 'INV-2026-0144', period: periodText(state.paidUntil), amount: price, issuedAt: addDays(today, -2), dueAt: state.paidUntil, status: 'open' }, ...history]
  } else if (status === 'grace') {
    state.paidUntil = addDays(today, -1)
    state.invoices = [{ number: 'INV-2026-0139', period: periodText(state.paidUntil), amount: price, issuedAt: addDays(today, -8), dueAt: state.paidUntil, status: 'overdue' }, ...history]
  } else {
    state.paidUntil = addDays(today, -GRACE_DAYS - 2)
    state.invoices = [{ number: 'INV-2026-0132', period: periodText(state.paidUntil), amount: price, issuedAt: addDays(state.paidUntil, -REMIND_DAYS_BEFORE), dueAt: state.paidUntil, status: 'overdue' }, ...history]
  }
}

const load = () => {
  if (state.ready || typeof window === 'undefined') return
  let saved: { status?: TenantStatus, planId?: string, employees?: number } = {}
  try { saved = JSON.parse(localStorage.getItem(PREVIEW_KEY) || '{}') } catch { /* ignore */ }
  if (saved.planId) state.planId = saved.planId
  if (typeof saved.employees === 'number') state.employees = saved.employees
  applyPreset(saved.status && ORDER.includes(saved.status) ? saved.status : 'pending')
  state.ready = true
}

watch(() => [state.status, state.planId, state.employees], () => {
  if (!state.ready) return
  try { localStorage.setItem(PREVIEW_KEY, JSON.stringify({ status: state.status, planId: state.planId, employees: state.employees })) } catch { /* ignore */ }
})

export const useTenantBilling = () => {
  load()
  const { state: saas, planById } = useSaasData()

  const plan = computed(() => planById(state.planId))
  const today = computed(() => todayIso())
  const daysLeft = computed(() => daysBetween(today.value, state.paidUntil))
  const accessEnds = computed(() => addDays(state.paidUntil, GRACE_DAYS))
  const openInvoice = computed(() => state.invoices.find(i => i.status === 'open' || i.status === 'overdue') ?? null)
  const limit = computed(() => plan.value?.maxEmployees ?? 0)
  // limit 0 = unlimited plan: never at limit
  const atLimit = computed(() => limit.value > 0 && state.employees >= limit.value)
  const usagePct = computed(() => (limit.value ? Math.min(100, Math.round((state.employees / limit.value) * 100)) : 0))

  /** Whole company is locked out: first bill not paid yet, or unpaid after the grace period. Only Billing opens. */
  const isLocked = computed(() => state.ready && (state.status === 'pending' || state.status === 'suspended'))

  /** Banner at the top of the HRIS, or null when nothing to say. */
  const banner = computed(() => {
    if (!state.ready) return null
    const inv = openInvoice.value
    switch (state.status) {
      case 'due':
        return {
          tone: 'blue' as const, dismissible: true, action: 'Pay now',
          text: `Your bill of ${peso(inv?.amount ?? 0)} is due on ${fmtDate(state.paidUntil)}.`,
        }
      case 'grace':
        return {
          tone: 'red' as const, dismissible: false, action: 'Pay now',
          text: `Payment overdue since ${fmtDate(state.paidUntil)}. Access for your whole company will be paused on ${fmtDate(accessEnds.value)} if unpaid.`,
        }
      default:
        return null
    }
  })

  /** SAMPLE: what happens after HitPay confirms the payment. */
  const markPaid = (method: string) => {
    const inv = openInvoice.value
    if (inv) {
      inv.status = 'paid'
      inv.paidAt = today.value
      inv.method = method
    }
    const base = state.paidUntil > today.value ? state.paidUntil : today.value
    state.paidUntil = addMonth(base)
    state.status = 'active'
  }

  const changePlan = (id: string) => { state.planId = id }
  const setPreview = (status: TenantStatus) => applyPreset(status)

  return {
    state, plans: computed(() => saas.plans.filter(p => p.active)), plan, daysLeft, accessEnds, openInvoice,
    limit, atLimit, usagePct, isLocked, banner, markPaid, changePlan, setPreview,
    GRACE_DAYS, PREVIEW_STATES: ORDER,
  }
}
