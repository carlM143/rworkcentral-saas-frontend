import { accessForPath, firstAllowedPath } from '~/utils/adminAccess'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'
import { useSuperAdminAuth } from '~/composables/saas/useSuperAdminAuth'

// SaaS pages that do not use the HRIS sign-in:
//   public website (Landing, Pricing, Contact, Request demo, Sign up, Checkout) – open to everyone
//   /super-admin  platform owner portal, with its own Super Admin sign-in
//                 (sample account for now; Laravel guard comes with the backend)
const WEBSITE_PAGES = ['/', '/pricing', '/contact', '/request-demo', '/signup', '/checkout']
const SAAS_PREFIXES = ['/super-admin']

// Super Admin pages that open without signing in
const SUPER_ADMIN_PUBLIC = ['/super-admin/login', '/super-admin/forgot-password']

const isSaasPath = (path: string) =>
  WEBSITE_PAGES.includes(path)
  || SAAS_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`))

export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.client) {
    return
  }

  // Old website links (/site, /site/pricing, ...) now live at the root.
  if (to.path === '/site' || to.path.startsWith('/site/')) {
    return navigateTo({ path: to.path.slice(5) || '/', query: to.query, hash: to.hash }, { replace: true })
  }

  // Website and Super Admin are outside the HRIS sign-in and roles.
  if (isSaasPath(to.path)) {
    if (to.path.startsWith('/super-admin')) {
      const superAdmin = useSuperAdminAuth()
      const isPublic = SUPER_ADMIN_PUBLIC.includes(to.path)

      if (!superAdmin.isLoggedIn.value && !isPublic) {
        return navigateTo({ path: '/super-admin/login', query: { redirect: to.fullPath } })
      }
      if (superAdmin.isLoggedIn.value && to.path === '/super-admin/login') {
        return navigateTo('/super-admin')
      }
    }
    return
  }

  const auth = useAuth()
  auth.hydrate()

  const publicRoutes = [
    '/auth/login',
    '/employee/login',
  ]

  const isPublicRoute = publicRoutes.includes(to.path)

  if (!auth.isAuthenticated.value && !isPublicRoute) {
    const isAdminPath = to.path.startsWith('/admin')
    return navigateTo(isAdminPath ? '/auth/login' : '/employee/login')
  }

  if (
    auth.isAuthenticated.value
    && publicRoutes.includes(to.path)
    && auth.homePath.value
  ) {
    return navigateTo(auth.homePath.value)
  }

  // =====================================================
  // ADMIN PAGES: role privileges (Roles & Permissions)
  // A page opens only when the user's role has its privilege, even when the
  // URL is typed directly. The API checks privileges as well.
  // =====================================================
  if (auth.isAuthenticated.value && to.path.startsWith('/admin')) {
    // Opened from Admin Tools in the employee portal: show the admin page
    // inside the employee portal (employee sidebar stays).
    const insideEmployeePortal = auth.portal.value === 'employee' && auth.canUsePortal('admin')

    if (auth.portal.value !== 'admin' && !insideEmployeePortal) {
      return navigateTo(auth.homePath.value ?? '/auth/login')
    }

    if (insideEmployeePortal) {
      setPageLayout('employee')
    }

    // SaaS: the plan's employee limit is reached → no new employees.
    // Works for the Add Employee button and for a typed URL.
    if (to.path.startsWith('/admin/employees/create-employee') && useTenantBilling().atLimit.value) {
      return navigateTo({ path: '/admin/billing', query: { limit: 'reached' }, hash: '#plans' })
    }

    const access = accessForPath(to.path)

    if (access && !auth.canAny(access.module, access.names)) {
      // Roles without the Dashboard land on their first allowed page
      // (e.g. Supervisor → Approval Center › For My Approval).
      if (to.path === '/admin') {
        const landing = firstAllowedPath(auth.canAny)
        if (landing && landing !== '/admin') return navigateTo(landing)
      }

      return navigateTo({
        path: '/admin/no-access',
        query: { from: to.path === '/admin' ? 'dashboard' : to.fullPath },
      })
    }
  }
})
