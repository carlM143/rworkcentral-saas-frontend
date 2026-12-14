/**
 * Super Admin sign-in (platform owner), separate from the HRIS sign-in.
 * SAMPLE ONLY for now: one demo account, session kept in this browser.
 * Later: POST /super-admin/login (Laravel, own guard + token), with rate limit.
 */
import { computed, reactive } from 'vue'

const SESSION_KEY = 'rw-super-admin-session'

// Demo account until the backend exists
export const SAMPLE_SUPER_ADMIN = {
  email: 'superadmin@rworkcentral.app',
  password: 'SuperAdmin@2026',
  name: 'Platform Owner',
}

interface Session { email: string, name: string, at: number, remember: boolean }

const state = reactive({ loaded: false, session: null as Session | null })

const storage = (remember: boolean) => (remember ? localStorage : sessionStorage)

const load = () => {
  if (state.loaded || typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY)
    state.session = raw ? JSON.parse(raw) : null
  } catch { state.session = null }
  state.loaded = true
}

export const useSuperAdminAuth = () => {
  load()

  const isLoggedIn = computed(() => !!state.session)
  const user = computed(() => state.session)

  const login = async (email: string, password: string, remember: boolean): Promise<{ ok: boolean, message?: string }> => {
    await new Promise(r => setTimeout(r, 700)) // the API call goes here
    if (email.trim().toLowerCase() !== SAMPLE_SUPER_ADMIN.email || password !== SAMPLE_SUPER_ADMIN.password) {
      return { ok: false, message: 'Incorrect email or password.' }
    }
    const session: Session = { email: SAMPLE_SUPER_ADMIN.email, name: SAMPLE_SUPER_ADMIN.name, at: Date.now(), remember }
    try {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
      storage(remember).setItem(SESSION_KEY, JSON.stringify(session))
    } catch { /* private mode: session lasts until reload */ }
    state.session = session
    return { ok: true }
  }

  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    } catch { /* ignore */ }
    state.session = null
  }

  /** Always answers the same, so nobody can tell which emails exist. */
  const requestReset = async (_email: string) => {
    await new Promise(r => setTimeout(r, 800)) // POST /super-admin/forgot-password
    return { ok: true }
  }

  return { isLoggedIn, user, login, logout, requestReset }
}
