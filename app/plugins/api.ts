export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  let baseURL = config.public.apiBase

  // In local development, localhost on a phone refers to the phone itself.
  // Keep explicitly configured remote API hosts unchanged.
  if (import.meta.dev && import.meta.client) {
    const url = new URL(baseURL, window.location.origin)
    if (['localhost', '127.0.0.1'].includes(url.hostname) && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      url.hostname = window.location.hostname
      baseURL = url.toString()
    }
  }

  // Settings › System Settings responses (handled once, not per request)
  let handlingMaintenance = false
  let lastExpiredNotice = 0

  const notify = (kind: 'warning' | 'error', title: string, message: string) => {
    nuxtApp.runWithContext(() => {
      try {
        const toast = useToast() as Record<string, (t: string, m?: string) => void>
        ;(toast[kind] ?? toast.error)?.(title, message)
      } catch {
        // No toast available: the redirect still explains itself.
      }
    })
  }

  // Public pages: a 402 here must not clear or redirect.
  const loginPaths = ['/', '/auth/login', '/employee/login', '/auth/set-password']
  const onLoginPage = () => loginPaths.includes(window.location.pathname)

  /** Remove the saved sign-in (token and user) from both storages. */
  const clearSignIn = () => {
    for (const storage of [sessionStorage, localStorage]) {
      Object.keys(storage)
        .filter(key => key.startsWith('rworkcentral-') && /token|user|portal|tenant|-auth$/i.test(key))
        .forEach(key => storage.removeItem(key))
    }
  }

  /** Subscription unpaid or ended mid-session: sign out and explain on the login page. */
  let handlingSubscription = false
  const handleSubscriptionBlocked = (message: string, instructions?: string) => {
    if (handlingSubscription || onLoginPage()) return
    handlingSubscription = true

    const loginPage = window.location.pathname.startsWith('/employee') ? '/employee/login' : '/auth/login'
    clearSignIn()
    // Shown once by the login pages.
    sessionStorage.setItem('rworkcentral-login-notice', instructions ? `${message}\n\n${instructions}` : message)
    window.location.replace(loginPage)
  }

  /** Maintenance mode turned on: sign out non-administrators. */
  const handleMaintenance = (message: string) => {
    if (handlingMaintenance || onLoginPage()) return
    handlingMaintenance = true

    const loginPage = window.location.pathname.startsWith('/employee') ? '/employee/login' : '/auth/login'
    clearSignIn()

    notify('warning', 'System under maintenance', message)
    setTimeout(() => window.location.replace(loginPage), 2500)
  }

  /** Password older than the limit: send the user to change it. */
  const handlePasswordExpired = (message: string) => {
    const inEmployeePortal = window.location.pathname.startsWith('/employee')
    const target = inEmployeePortal ? '/employee/profile' : '/admin/settings/my-account'

    if (Date.now() - lastExpiredNotice > 5000) {
      lastExpiredNotice = Date.now()
      notify('warning', 'Password expired', message)
    }

    if (window.location.pathname !== target) {
      nuxtApp.runWithContext(() => navigateTo(target))
    }
  }

  const api = $fetch.create({
    baseURL,

    headers: {
      Accept: 'application/json',
    },

    onRequest({ request, options }) {
      if (!import.meta.client) return

      // Only our own API gets the credentials and the company header.
      const target = typeof request === 'string' ? request : (request as any)?.url ?? String(request)
      if (!isApiUrl(target, String(options.baseURL ?? baseURL), window.location.origin)) return

      const tenant =
        sessionStorage.getItem('rworkcentral-tenant')
        ?? localStorage.getItem('rworkcentral-tenant')

      if (tenant) {
        options.headers.set('X-Tenant', tenant)
      }

      const token =
        sessionStorage.getItem('rworkcentral-token')
        ?? localStorage.getItem('rworkcentral-token')

      if (token) {
        options.headers.set(
          'Authorization',
          `Bearer ${token}`,
        )
      }
    },

    onResponseError({ response }) {
      if (!import.meta.client) return

      // Ignore answers that did not come from our API.
      if (response?.url && !isApiUrl(response.url, baseURL, window.location.origin)) return

      const body = (response?._data ?? {}) as { maintenance?: boolean, password_expired?: boolean, message?: string, payment_instructions?: string }

      if (response?.status === 402) {
        handleSubscriptionBlocked(body.message || 'Your subscription is not active. Please contact us.', body.payment_instructions)
      } else if (response?.status === 503 && body.maintenance) {
        handleMaintenance(body.message || 'The system is under maintenance. Please try again later.')
      } else if (response?.status === 403 && body.password_expired) {
        handlePasswordExpired(body.message || 'Your password has expired. Change it to continue.')
      }
    },
  })

  const currentToken = () =>
    import.meta.client
      ? (sessionStorage.getItem('rworkcentral-token') ?? localStorage.getItem('rworkcentral-token'))
      : null

  return {
    provide: {
      api: withApiCache(api, currentToken),
    },
  }
})
