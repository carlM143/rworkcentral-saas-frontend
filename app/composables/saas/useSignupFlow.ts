import { reactive } from 'vue'
import { addMonth, effectivePrice, todayIso, useSaasData } from './useSaasData'

export interface SignupRegistration {
  ref: string        
  company: string
  name: string
  email: string
  phone: string
  size: string
  planId: string
  amount: number
  createdAt: string      // ISO date-time
  expiresAt: string      // payment link expiry, ISO date-time
  status: 'pending' | 'paid' | 'failed' | 'expired'
  paidAt?: string        // YYYY-MM-DD
  renewsAt?: string      // YYYY-MM-DD, next bill due
  method?: string
}

const KEY = 'rw-signup'
const LINK_MINUTES = 15 // sample: how long the payment link stays valid

const state = reactive<{ current: SignupRegistration | null }>({ current: null })

const read = (): SignupRegistration | null => {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? JSON.parse(raw) as SignupRegistration : null
  } catch {
    return null
  }
}

const write = () => {
  try { sessionStorage.setItem(KEY, JSON.stringify(state.current)) } catch { /* ignore */ }
}

const newRef = () => `INV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
const expiry = () => new Date(Date.now() + LINK_MINUTES * 60_000).toISOString()

export const useSignupFlow = () => {
  if (!state.current) state.current = read()
  const { planById } = useSaasData()

  /** Registration done: makes the (sample) first invoice and returns its reference. */
  const start = (data: Pick<SignupRegistration, 'company' | 'name' | 'email' | 'phone' | 'size' | 'planId'>) => {
    state.current = {
      ...data,
      ref: newRef(),
      amount: effectivePrice(planById(data.planId)), // promo price when a promo is on
      createdAt: new Date().toISOString(),
      expiresAt: expiry(),
      status: 'pending',
    }
    write()
    return state.current.ref
  }

  /** SAMPLE: what the HitPay webhook does when the payment succeeds. */
  const markPaid = (method: string) => {
    if (!state.current) return
    const today = todayIso()
    state.current.status = 'paid'
    state.current.paidAt = today
    state.current.renewsAt = addMonth(today)
    state.current.method = method
    write()
  }

  const markFailed = (status: 'failed' | 'expired') => {
    if (!state.current) return
    state.current.status = status
    write()
  }

  /** "Try again": a new payment link with a new reference, same registration. */
  const retry = () => {
    if (!state.current) return null
    state.current.ref = newRef()
    state.current.expiresAt = expiry()
    state.current.status = 'pending'
    write()
    return state.current.ref
  }

  const clear = () => {
    state.current = null
    try { sessionStorage.removeItem(KEY) } catch { /* ignore */ }
  }

  return { state, start, markPaid, markFailed, retry, clear, LINK_MINUTES }
}
