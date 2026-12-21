import { computed, reactive } from 'vue'
import { dueBanner, usage } from '~/utils/billingView'

/**
 * The company's own subscription, from the API:
 *   GET  /admin/billing
 *   POST /admin/billing/plan-request   { plan_id }
 * One shared state, loaded once per session (refresh() reloads it).
 */

export interface BillingPlan {
  id: number
  slug: string
  name: string
  price: number
  effective_price: number
  is_discount_active: boolean
  discount_percent: number
  discount_label: string | null
  max_employees: number
  modules: string[]
  is_current: boolean
}

export interface BillingPayment {
  id: number
  amount: number
  months: number
  paid_at: string
  period_start: string
  period_end: string
  method: string | null
  reference: string | null
}

export interface BillingPendingRequest {
  id: number
  to_plan_id: number
  to_plan_name: string
  requested_at: string
}

export interface BillingData {
  company_name: string
  status: string
  access: string
  paid_until: string | null
  next_payment: { amount: number, due_on: string } | null
  plan: BillingPlan | null
  employees: { used: number, limit: number }
  plans: BillingPlan[]
  payments: BillingPayment[]
  pending_request: BillingPendingRequest | null
  payment_instructions: string
}

interface ApiResponse<T> { success: boolean, message: string, data: T }

const state = reactive({
  data: null as BillingData | null,
  loading: false,
  failed: false,
  token: null as string | null,
})

let inflight: Promise<void> | null = null

const currentToken = () => {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem('rworkcentral-token') ?? localStorage.getItem('rworkcentral-token')
}

const todayLocal = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const billingErrorMessage = (error: unknown, fallback: string) => {
  const e = error as { data?: { message?: string, errors?: Record<string, string[]> } }
  const errors = e?.data?.errors ?? {}
  return Object.values(errors)[0]?.[0] ?? e?.data?.message ?? fallback
}

export const useTenantBilling = () => {
  const { $api } = useNuxtApp()

  const fetchBilling = async () => {
    state.loading = true
    try {
      const res = await $api<ApiResponse<BillingData>>('/admin/billing', { method: 'GET', timeout: 8000 })
      state.data = res.data
      state.failed = false
      state.token = currentToken()
    } catch {
      state.failed = true
    } finally {
      state.loading = false
    }
  }

  /** Loads once per session (again after a different sign-in). Never throws. */
  const load = async () => {
    if (typeof window === 'undefined') return
    if (state.data && state.token === currentToken()) return
    if (!inflight) inflight = fetchBilling().finally(() => { inflight = null })
    await inflight
  }

  /** Reloads from the API. Never throws. */
  const refresh = async () => {
    if (typeof window === 'undefined') return
    if (!inflight) inflight = fetchBilling().finally(() => { inflight = null })
    await inflight
  }

  /** Asks the Super Admin to move the company to another plan. Throws the API error. */
  const requestPlan = async (planId: number) => {
    await $api<ApiResponse<BillingPendingRequest>>('/admin/billing/plan-request', { method: 'POST', body: { plan_id: planId } })
    await refresh()
  }

  const plan = computed(() => state.data?.plan ?? null)
  const plans = computed(() => state.data?.plans ?? [])
  const payments = computed(() => state.data?.payments ?? [])
  const pendingRequest = computed(() => state.data?.pending_request ?? null)
  const nextPayment = computed(() => state.data?.next_payment ?? null)
  const paymentInstructions = computed(() => state.data?.payment_instructions ?? '')
  const employeesUsed = computed(() => state.data?.employees.used ?? 0)
  const limit = computed(() => state.data?.employees.limit ?? 0)
  const usageView = computed(() => usage(employeesUsed.value, limit.value))
  // limit 0 = unlimited plan: never at limit. No data (not loaded / failed): not at limit.
  const atLimit = computed(() => !!state.data && usageView.value.atLimit)
  const usagePct = computed(() => usageView.value.pct)

  /** Banner at the top of the HRIS, or null when nothing to say. */
  const banner = computed(() => {
    if (!state.data) return null
    return dueBanner(state.data.paid_until, todayLocal(), state.data.next_payment?.amount ?? null)
  })

  return {
    state, load, refresh, requestPlan,
    data: computed(() => state.data),
    plan, plans, payments, pendingRequest, nextPayment, paymentInstructions,
    employeesUsed, limit, atLimit, usagePct, usageView, banner,
  }
}
