import { accessForPath, firstAllowedPath } from '~/utils/adminAccess'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'

// SaaS pages that do not use the HRIS sign-in:
//   /site         public website (Landing, Pricing, Sign up) – open to everyone
//   /super-admin  platform owner portal – SAMPLE DATA ONLY for now.
//                 TODO: give it its own Super Admin login before it uses real data.
const SAAS_PREFIXES = ['/site', '/super-admin']

const isSaasPath = (path: string) =>
  SAAS_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`))

export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.client) {
    return
  }

  // Website and Super Admin are outside the HRIS sign-in and roles.
  if (isSaasPath(to.path)) {
    return
  }

  const auth = useAuth()
  auth.hydrate()

  const publicRoutes = [
    '/',
    '/auth/login',
    '/employee/login',
  ]

  const isPublicRoute = publicRoutes.includes(to.path)

  if (!auth.isAuthenticated.value && !isPublicRoute) {
    const isAdminPath = to.path.startsWith('/admin')
    return navigateTo(isAdminPath ? '/auth/login' : '/')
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