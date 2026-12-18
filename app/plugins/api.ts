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

  // Sign-in pages and the public website: no sign-out redirect here.
  const loginPaths = ['/', '/pricing', '/contact', '/signup', '/checkout', '/auth/login', '/employee/login']
  const onLoginPage = () => loginPaths.includes(window.location.pathname)

  /** Remove the saved sign-in (token and user) from both storages. */
  const clearSignIn = () => {
    for (const storage of [sessionStorage, localStorage]) {
      Object.keys(storage)
        .filter(key => key.startsWith('rworkcentral-') && /token|user|portal/i.test(key))
        .forEach(key => storage.removeItem(key))
    }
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

    onRequest({ options }) {
      if (!import.meta.client) return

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

      const body = (response?._data ?? {}) as { maintenance?: boolean, password_expired?: boolean, message?: string }

      if (response?.status === 503 && body.maintenance) {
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
