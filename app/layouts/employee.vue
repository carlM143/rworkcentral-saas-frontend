<!-- employee layout -->
<script setup lang="ts">
import '~/assets/css/employee-theme.css'
import { EMPLOYEE_MODULE, employeeFeatureForPath } from '~/utils/employeeAccess'
import { planIncludes } from '~/utils/planAccess'
import { ADMIN_MENU } from '~/utils/adminAccess'
import { useEvaluationReminders } from '~/composables/employee/useMyEvaluations'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Clock3,
  TimerReset,
  FileClock,
  ClipboardCheck,
  WalletCards,
  CalendarDays,
  Umbrella,
  ChevronDown,
  LogOut,
  MoreHorizontal,
  UserRound,
  Landmark,
  X,
  Moon,
  Sun,
  Building2,
  House,
  ScanLine,
  Briefcase,
  ClipboardList
} from 'lucide-vue-next'

const route = useRoute()
const auth = useAuth()

// Number beside Evaluations: forms HR reminded about that are not submitted yet.
const evaluationReminders = useEvaluationReminders()
const badgeFor = (to: string) => (to === '/employee/evaluations' ? evaluationReminders.count.value : 0)
const evaluationsOn = computed(() => planIncludes(auth.user.value?.plan_modules, 'Evaluations'))
const refreshReminders = () => { if (evaluationsOn.value) void evaluationReminders.refresh() }
onMounted(refreshReminders)
watch(() => route.path, refreshReminders)
let reminderTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => { reminderTimer = setInterval(refreshReminders, 60000) })
onBeforeUnmount(() => { if (reminderTimer) clearInterval(reminderTimer) })
const moreDialog = ref<HTMLDialogElement | null>(null)
const moreOpen = ref(false)
const requestDialog = ref<HTMLDialogElement | null>(null)
const mobileRequestsOpen = ref(false)
const openRequests = () => { requestDialog.value?.showModal(); mobileRequestsOpen.value = true }
const closeRequests = () => { requestDialog.value?.close(); mobileRequestsOpen.value = false }

const openMore = () => {
  moreDialog.value?.showModal()
  moreOpen.value = true
}

const closeMore = () => {
  moreDialog.value?.close()
  moreOpen.value = false
}

const moreActive = computed(() =>
  ['/employee/profile', '/employee/leave-credit', '/employee/loans', '/employee/calendar', '/employee/payslips', '/employee/evaluations']
    .some(base => route.path === base || route.path.startsWith(`${base}/`))
)

const isDark = ref(false)
const isTimeLogCorrectionRoute = computed(() =>
  route.path === '/employee/requests/timelog-correction-request' ||
  route.path.startsWith('/employee/requests/timelog-correction-request/')
)
const WFH_ROUTE = '/employee/requests/work-from-home'
const isWfhRoute = computed(() => route.path === WFH_ROUTE || route.path.startsWith(`${WFH_ROUTE}/`))
const isObaRoute = computed(() => isUnder('/employee/requests/oba-requests'))

// Leave (with create/edit/show), Overtime and Undertime have their own pages
const isUnder = (base: string) => route.path === base || route.path.startsWith(`${base}/`)
const isLeaveRoute = computed(() => isUnder('/employee/leave'))
const isOvertimeRoute = computed(() => isUnder('/employee/overtime'))
const isUndertimeRoute = computed(() => isUnder('/employee/undertime'))

const requestsActive = computed(() =>
  route.path === '/employee/requests' ||
  isLeaveRoute.value ||
  isOvertimeRoute.value ||
  isUndertimeRoute.value ||
  isTimeLogCorrectionRoute.value ||
  isWfhRoute.value ||
  isObaRoute.value
)

const requestsOpen = ref(requestsActive.value)




const allRequestLinks = [
  { label: 'Leave', category: 'leave', icon: CalendarDays, to: '/employee/leave' },
  { label: 'Undertime', category: 'undertime', icon: Clock3, to: '/employee/undertime' },
  { label: 'Overtime', category: 'overtime', icon: TimerReset, to: '/employee/overtime' },
  { label: 'Time Log Correction', category: 'timelog-correction', icon: FileClock, to: '/employee/requests/timelog-correction-request' },
  { label: 'Work From Home', category: 'wfh', icon: House, to: WFH_ROUTE },
  { label: 'Official Business Authorization', category: 'oba', icon: Briefcase, to: '/employee/requests/oba-requests' },
]

// Only what the user's role allows (Roles & Permissions › Employee Portal).
const allowed = (to: string) => {
  const feature = employeeFeatureForPath(to)
  return !feature || auth.can(EMPLOYEE_MODULE, `${feature}.view`)
}

const requestLinks = computed(() => allRequestLinks.filter(link => allowed(link.to)))

const selectedRequestCategory = computed(() => {
  if (isTimeLogCorrectionRoute.value) return 'timelog-correction'
  if (isWfhRoute.value) return 'wfh'
  if (isObaRoute.value) return 'oba'
  if (isOvertimeRoute.value) return 'overtime'
  if (isUndertimeRoute.value) return 'undertime'
  if (isLeaveRoute.value) return 'leave'
  // Old /employee/requests?category=… URLs (redirected by [section].vue)
  const category = String(route.query.category || '')
  return ['undertime', 'overtime'].includes(category) ? category : 'leave'
})
const { profile, displayName, initials } = useEmployeePortal()

const allMenuItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/employee' },
  { label: 'Attendance', icon: Clock3, to: '/employee/attendance' },
  { label: 'Scan QR', icon: ScanLine, to: '/employee/attendance-qr-code' },
  { label: 'Calendar', icon: CalendarDays, to: '/employee/calendar' },
  { label: 'Leave Credits', icon: Umbrella, to: '/employee/leave-credit' },
  { label: 'Requests', icon: ClipboardCheck, to: '/employee/requests' },
  { label: 'Payslips', icon: WalletCards, to: '/employee/payslips' },
  { label: 'Loans', icon: Landmark, to: '/employee/loans' },
  // Evaluation forms HR sent to fill up
  { label: 'Evaluations', icon: ClipboardList, to: '/employee/evaluations' },
]

const allBottomItems = [
  { label: 'Home', icon: House, to: '/employee' },
  { label: 'Attendance', icon: Clock3, to: '/employee/attendance' },
  { label: 'Scan QR', icon: ScanLine, to: '/employee/attendance-qr-code' },
  { label: 'Requests', icon: ClipboardCheck, to: '/employee/requests' },
]

const showItem = (to: string) => {
  if (to === '/employee/evaluations') return evaluationsOn.value
  return to === '/employee/requests' ? requestLinks.value.length > 0 : allowed(to)
}
const menuItems = computed(() => allMenuItems.filter(item => showItem(item.to)))
const bottomItems = computed(() => allBottomItems.filter(item => showItem(item.to)))

// Users allowed in both portals (e.g. Supervisor) can switch without signing out.
const canSwitchToAdmin = computed(() => auth.canUsePortal('admin'))

// Admin submenus checked for this role (Roles & Permissions), listed in the
// employee portal too. Opening one moves to the admin portal for that page.
const adminTools = computed(() => {
  if (!canSwitchToAdmin.value) return []
  return ADMIN_MENU
    .map((item) => {
      const links = item.children?.length
        ? item.children.filter(child => auth.canAny(child.access.module, child.access.names))
        : item.to && auth.canAny(item.access.module, item.access.names)
          ? [{ label: item.label, to: item.to }]
          : []
      return { label: item.label, icon: item.icon, links }
    })
    .filter(group => group.links.length > 0)
})

// Load the latest privileges on every visit, so changes saved in
// Roles & Permissions show here without signing out (same as the admin portal).
onMounted(() => {
  void auth.refreshUser()
})

// Admin tool groups start closed, like the admin portal's sidebar.
const openTools = reactive(new Set<string>())
const toggleTool = (label: string) => (openTools.has(label) ? openTools.delete(label) : openTools.add(label))

// Admin pages open inside the employee portal (this layout stays).
const openAdminTool = async (to: string) => {
  closeMore()
  await navigateTo(to)
}

const isToolActive = (to: string) => route.path === to || (to !== '/admin' && route.path.startsWith(`${to}/`))

// Keep the group of the open admin page expanded.
watch(() => route.path, () => {
  adminTools.value
    .filter(group => group.links.some(link => isToolActive(link.to)))
    .forEach(group => openTools.add(group.label))
}, { immediate: true })

const applyTheme = () => {
  document.documentElement.classList.toggle('dark', isDark.value)
  try {
    localStorage.setItem('rworkcentral-employee-theme', isDark.value ? 'dark' : 'light')
  } catch {
    // Theme still works without storage.
  }
}

const toggleTheme = (event?: MouseEvent) =>
  switchTheme(event, () => {
    isDark.value = !isDark.value
    applyTheme()
  })

const signOut = async () => {
  closeMore()
  auth.clearSession()
  await navigateTo('/')
}

let mobileQuery: MediaQueryList | undefined
const onViewportChange = (event: MediaQueryListEvent) => {
  if (!event.matches) { closeMore(); closeRequests() }
}

onMounted(() => {
  mobileQuery = window.matchMedia('(max-width: 850px)')
  mobileQuery.addEventListener('change', onViewportChange)
  try {
    const theme = localStorage.getItem('rworkcentral-employee-theme')
    isDark.value = theme ? theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  } catch {
    isDark.value = false
  }
  applyTheme()
})

onBeforeUnmount(() => {
  mobileQuery?.removeEventListener('change', onViewportChange)
  closeMore()
  closeRequests()
})

watch(() => route.fullPath, () => {
  closeMore()
  closeRequests()
  if (requestsActive.value) requestsOpen.value = true
})
</script>

<template>
  <div class="employee-shell">
    <aside class="sidebar" aria-label="Employee navigation">
      <div class="brand">
        <NuxtLink to="/employee" aria-label="Employee dashboard">
          <img src="/logo-white.png" alt="RWorkCentral">
        </NuxtLink>
      </div>
      <div class="sidebar-content">
        <p class="menu-section-title">Employee Workspace</p>
        <nav class="sidebar-menu">
          <template v-for="item in menuItems" :key="item.to">
            <div v-if="item.to === '/employee/requests'" class="request-menu">
              <button
                type="button"
                class="menu-link"
                :class="{ 'request-parent-active': requestsActive }"
                :aria-expanded="requestsOpen"
                aria-controls="employee-request-submenu"
                @click="requestsOpen = !requestsOpen"
              >
                <component :is="item.icon" :size="19" :stroke-width="1.9" />
                <span>{{ item.label }}</span>
                <ChevronDown :size="16" class="submenu-chevron" :class="{ expanded: requestsOpen }" />
              </button>
              <div v-show="requestsOpen" id="employee-request-submenu" class="request-submenu">
                <NuxtLink
                  v-for="link in requestLinks"
                  :key="link.category"
                  :to="link.to"
                  class="menu-link submenu-link"
                  :class="{ active: requestsActive && selectedRequestCategory === link.category }"
                  :aria-current="requestsActive && selectedRequestCategory === link.category ? 'page' : undefined"
                >
                  <component :is="link.icon" :size="16" />
                  <span>{{ link.label }}</span>
                </NuxtLink>
              </div>
            </div>
            <NuxtLink
              v-else
              :to="item.to"
              class="menu-link"
              :class="{ active: route.path === item.to }"
              :aria-current="route.path === item.to ? 'page' : undefined"
            >
              <component :is="item.icon" :size="19" :stroke-width="1.9" />
              <span>{{ item.label }}</span>
              <b v-if="badgeFor(item.to) > 0" class="menu-badge" :title="`${badgeFor(item.to)} evaluation(s) HR reminded you to submit`">{{ badgeFor(item.to) }}</b>
            </NuxtLink>
          </template>
        </nav>

        <!-- ADMIN TOOLS: admin submenus checked for this role -->
        <template v-if="adminTools.length">
          <p class="menu-section-title">Admin Tools</p>
          <nav class="sidebar-menu" aria-label="Admin tools">
            <div v-for="group in adminTools" :key="group.label" class="request-menu">
              <button
                type="button"
                class="menu-link"
                :aria-expanded="openTools.has(group.label)"
                :aria-controls="`admin-tool-${group.label}`"
                @click="toggleTool(group.label)"
              >
                <component :is="group.icon" :size="19" :stroke-width="1.9" />
                <span>{{ group.label }}</span>
                <ChevronDown :size="16" class="submenu-chevron" :class="{ expanded: openTools.has(group.label) }" />
              </button>
              <div v-show="openTools.has(group.label)" :id="`admin-tool-${group.label}`" class="request-submenu">
                <button
                  v-for="link in group.links"
                  :key="link.to"
                  type="button"
                  class="menu-link submenu-link"
                  :class="{ active: isToolActive(link.to) }"
                  :aria-current="isToolActive(link.to) ? 'page' : undefined"
                  @click="openAdminTool(link.to)"
                >
                  <span>{{ link.label }}</span>
                </button>
              </div>
            </div>
          </nav>
        </template>
      </div>



      <button class="menu-link sign-out" @click="signOut">
        <LogOut :size="19" />
        <span>Sign Out</span>
      </button>

      <NuxtLink to="/employee/profile" class="sidebar-user">
        <img
          v-if="profile.profilePhotoUrl"
          :src="profile.profilePhotoUrl"
          alt="Avatar"
          class="user-avatar-img"
        >
        <span v-else class="user-avatar">{{ initials }}</span>
        <span class="user-info">
          <strong>{{ displayName }}</strong>
          <small>Employee · {{ profile.department }}</small>
        </span>
      </NuxtLink>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <strong>Employee Portal</strong>
        </div>
        <div class="topbar-right">
          <button
            class="icon-button"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleTheme($event)"
          >
            <Transition name="theme-icon" mode="out-in">
              <Sun v-if="isDark" key="sun" :size="20" />
              <Moon v-else key="moon" :size="20" />
            </Transition>
          </button>
          <span class="topbar-separator" />
          <div class="company-selector">
            <span class="company-icon"><Building2 :size="18" /></span>
            <span class="company-info">
              <strong>RWorkCentral Inc.</strong>
              <small>Main Branch</small>
            </span>
          </div>
        </div>
      </header>

      <main class="page-content">
        <slot />
      </main>
    </div>

    <nav class="mobile-bottom-nav" aria-label="Employee mobile navigation">
      <template v-for="item in bottomItems" :key="item.to">
        <button v-if="item.to === '/employee/requests'" type="button" class="bottom-link" :class="{ selected: requestsActive || mobileRequestsOpen }" aria-haspopup="dialog" aria-controls="employee-mobile-requests" :aria-expanded="mobileRequestsOpen" @click="openRequests">
          <component :is="item.icon" :size="21" :stroke-width="1.9" /><span>{{ item.label }}</span>
        </button>
        <NuxtLink v-else :to="item.to" class="bottom-link" :aria-label="item.to === '/employee/attendance-qr-code' ? 'Scan Attendance QR' : item.label" :class="{ selected: route.path === item.to }" :aria-current="route.path === item.to ? 'page' : undefined">
          <component :is="item.icon" :size="21" :stroke-width="1.9" /><span>{{ item.label }}</span>
        </NuxtLink>
      </template>
      <button
        type="button"
        class="bottom-link"
        :class="{ selected: moreActive || moreOpen }"
        aria-haspopup="dialog"
        aria-controls="employee-mobile-more"
        :aria-expanded="moreOpen"
        @click="openMore"
      >
        <MoreHorizontal :size="21" />
        <span>More</span>
      </button>
    </nav>

    <dialog id="employee-mobile-requests" ref="requestDialog" class="mobile-more-sheet" aria-labelledby="mobile-requests-title" @close="mobileRequestsOpen = false" @click="($event.target === requestDialog) && closeRequests()">
      <div class="sheet-header">
        <div><h2 id="mobile-requests-title">Requests</h2><p>Choose a request type</p></div>
        <button type="button" class="icon-button" aria-label="Close requests navigation" @click="closeRequests"><X :size="21" /></button>
      </div>
      <nav class="sheet-links" aria-label="Employee request types">
        <NuxtLink v-for="link in requestLinks" :key="link.category" :to="link.to" :aria-current="requestsActive && selectedRequestCategory === link.category ? 'page' : undefined" @click="closeRequests">
          <component :is="link.icon" :size="20" /><span>{{ link.label }}</span>
        </NuxtLink>
      </nav>
    </dialog>

    <dialog
      id="employee-mobile-more"
      ref="moreDialog"
      class="mobile-more-sheet"
      aria-labelledby="mobile-more-title"
      @close="moreOpen = false"
      @click="($event.target === moreDialog) && closeMore()"
    >
      <div class="sheet-header">
        <div>
          <h2 id="mobile-more-title">Your Workspace</h2>
          <p>{{ displayName }}</p>
        </div>
        <button type="button" class="icon-button" aria-label="Close more navigation" @click="closeMore">
          <X :size="21" />
        </button>
      </div>
      <nav class="sheet-links" aria-label="More employee pages">
        <NuxtLink
          v-if="allowed('/employee/payslips')" to="/employee/payslips" :aria-current="route.path === '/employee/payslips' ? 'page' : undefined" @click="closeMore">
          <WalletCards :size="20" />
          <span>Payslips</span>
        </NuxtLink>
        <NuxtLink
          v-if="allowed('/employee/calendar')" to="/employee/calendar" :aria-current="route.path === '/employee/calendar' ? 'page' : undefined" @click="closeMore">
          <CalendarDays :size="20" />
          <span>Calendar</span>
        </NuxtLink>
        <NuxtLink
          v-if="allowed('/employee/leave-credit')"
            to="/employee/leave-credit"
            :aria-current="route.path === '/employee/leave-credit' ? 'page' : undefined"
            @click="closeMore"
          >
            <Umbrella :size="20" />
            <span>Leave Credits</span>
          </NuxtLink>

        <NuxtLink
          v-if="allowed('/employee/loans')" to="/employee/loans" :aria-current="route.path.startsWith('/employee/loans') ? 'page' : undefined" @click="closeMore">
          <Landmark :size="20" />
          <span>Loans</span>
        </NuxtLink>
        <NuxtLink v-if="evaluationsOn" to="/employee/evaluations" :aria-current="route.path.startsWith('/employee/evaluations') ? 'page' : undefined" @click="closeMore">
          <ClipboardList :size="20" />
          <span>Evaluations</span>
          <b v-if="evaluationReminders.count.value > 0" class="menu-badge">{{ evaluationReminders.count.value }}</b>
        </NuxtLink>
        <NuxtLink to="/employee/profile" :aria-current="route.path === '/employee/profile' ? 'page' : undefined" @click="closeMore">
          <UserRound :size="20" />
          <span>Profile</span>
        </NuxtLink>
      </nav>
      <section v-if="adminTools.length" class="sheet-admin-tools" aria-label="Admin tools">
        <p class="admin-tools-title">Admin Tools</p>
        <template v-for="group in adminTools" :key="group.label">
          <button
            v-for="link in group.links"
            :key="link.to"
            type="button"
            class="sheet-admin-link"
            @click="openAdminTool(link.to)"
          >
            <component :is="group.icon" :size="18" />
            <span>{{ link.label }}<small>{{ group.label }}</small></span>
          </button>
        </template>
      </section>

      <button type="button" class="sheet-sign-out" @click="signOut">
        <LogOut :size="20" />
        <span>Sign Out</span>
      </button>
    </dialog>
  </div>
</template>

<style scoped>
.employee-shell { min-height: 100vh; background: var(--bg-main); }
.sidebar { position: fixed; inset: 0 auto 0 0; z-index: 50; display: flex; width: 264px; flex-direction: column; background: linear-gradient(180deg, #062f6c 0%, #06285d 55%, #041f4c 100%); color: white; }
.brand { display: flex; height: 88px; align-items: center; padding: 0 18px; flex-shrink: 0; }
.brand a { display: flex; align-items: center; flex: 1; }
.brand img { width: 150px; max-width: 100%; height: 46px; object-fit: contain; object-position: left center; }
.sidebar-content { flex: 1; overflow-y: auto; padding: 14px 12px 20px; }
/* Thin scrollbar, same as the admin sidebar */
.sidebar-content { scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.18) transparent; }
.sidebar-content::-webkit-scrollbar { width: 5px; }
.sidebar-content::-webkit-scrollbar-track { background: transparent; }
.sidebar-content::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(255, 255, 255, 0.18); }
.sidebar-content::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.3); }
.menu-section-title { margin: 10px 10px 8px; color: #8eacd0; font-size: 10px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }
.sidebar-menu { display: flex; flex-direction: column; gap: 3px; }
.submenu-chevron { margin-left: auto; transition: transform .18s ease; }
.submenu-chevron.expanded { transform: rotate(180deg); }
.request-parent-active { color: white; background: rgba(255, 255, 255, .07); }
.request-submenu { display: flex; flex-direction: column; gap: 3px; margin: 5px 0 7px 22px; padding-left: 8px; border-left: 1px solid rgba(255, 255, 255, .15); }
.submenu-link { min-height: 38px; font-size: 12px; }
.menu-link:focus-visible { outline: 2px solid #bdd4ff; outline-offset: -2px; }
.menu-link { display: flex; min-height: 44px; align-items: center; gap: 12px; width: 100%; padding: 0 13px; border: 0; border-radius: 9px; background: transparent; color: #d5e2f3; font-size: 13px; font-weight: 500; text-align: left; transition: background .18s ease; }
.menu-link:hover { background: rgba(255, 255, 255, .07); color: white; }
.menu-badge { display: inline-grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; padding: 0 6px; border-radius: 999px; background: #ef4444; color: #fff; font-size: 11px; font-weight: 700; line-height: 1; }
.menu-link.active { background: linear-gradient(90deg, #1e6df3, #327cff); color: white; box-shadow: 0 5px 14px rgba(12, 86, 212, .25); }
.sign-out { width: calc(100% - 24px); margin: 0 12px; flex-shrink: 0; }
.switch-portal { width: calc(100% - 24px); margin: 8px 12px 0; flex-shrink: 0; }
.sheet-switch { display: flex; width: 100%; align-items: center; gap: 13px; min-height: 48px; margin-top: 18px; padding: 10px 13px; border: 1px solid var(--border); border-radius: 10px; background: var(--primary-soft, #edf4ff); color: var(--primary, #246bfd); font-family: inherit; font-size: 13px; text-align: left; cursor: pointer; box-sizing: border-box; }
.sidebar-user { display: flex; align-items: center; gap: 10px; margin: 12px; padding: 12px; border: 1px solid rgba(255, 255, 255, .12); border-radius: 11px; background: rgba(255, 255, 255, .045); }
.user-avatar { display: flex; width: 37px; height: 37px; flex-shrink: 0; align-items: center; justify-content: center; border-radius: 50%; background: linear-gradient(135deg, #ddeaff, #b8d1ff); color: #164b9b; font-size: 12px; font-weight: 700; }
.user-avatar-img { width: 37px; height: 37px; aspect-ratio: 1 / 1; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 1.5px solid rgba(255, 255, 255, .35); }
.user-info { min-width: 0; flex: 1; }
.user-info strong, .user-info small { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.user-info strong { font-size: 12px; font-weight: 600; }
.user-info small { margin-top: 2px; color: #9eb9da; font-size: 10px; }
.main-area { min-width: 0; min-height: 100vh; margin-left: 264px; }
.topbar { position: sticky; top: 0; z-index: 30; display: flex; height: 68px; align-items: center; justify-content: space-between; padding: 0 28px; border-bottom: 1px solid var(--border); background: color-mix(in srgb, var(--bg-card) 94%, transparent); backdrop-filter: blur(15px); }
.topbar-left, .topbar-right { display: flex; align-items: center; gap: 10px; }
.topbar-left > strong { font-size: 14px; }
.icon-button { display: flex; width: 39px; height: 39px; align-items: center; justify-content: center; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--text-secondary); cursor: pointer; }
.icon-button:hover { background: var(--bg-card-soft); color: var(--text-primary); }
.topbar-separator { width: 1px; height: 25px; margin: 0 5px; background: var(--border); }
.company-selector { display: flex; align-items: center; gap: 9px; padding: 5px 8px; }
.company-icon { display: flex; width: 34px; height: 34px; align-items: center; justify-content: center; border-radius: 8px; background: var(--primary-soft); color: var(--primary); }
.company-info strong, .company-info small { display: block; }
.company-info strong { font-size: 11px; }
.company-info small { margin-top: 2px; font-size: 9px; color: var(--text-secondary); }
.page-content { min-width: 0; min-height: calc(100vh - 68px); padding: 28px; }
.mobile-bottom-nav { display: none; }
.mobile-more-sheet { width: 100%; max-width: 520px; max-height: calc(100dvh - 32px); margin: auto auto 0; padding: 20px 20px calc(20px + env(safe-area-inset-bottom, 0px)); border: 1px solid var(--border); border-bottom: 0; border-radius: 22px 22px 0 0; background: var(--bg-card); color: var(--text-primary); box-shadow: 0 -12px 48px #0002; overscroll-behavior: contain; box-sizing: border-box; }
.mobile-more-sheet::backdrop { background: #04152d80; }
.sheet-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.sheet-header h2 { font-size: 17px; margin: 0; }
.sheet-header p { font-size: 12px; color: var(--text-secondary); margin: 6px 0 0; }
.sheet-links { display: grid; gap: 5px; }
.sheet-links a, .sheet-sign-out { display: flex; align-items: center; gap: 13px; min-height: 48px; padding: 10px 13px; border-radius: 10px; font-size: 13px; box-sizing: border-box; }
.sheet-links a { color: var(--text-primary); }
.sheet-links a svg { color: var(--primary); }
.sheet-links a:hover, .sheet-links a[aria-current='page'] { color: var(--primary); background: var(--primary-soft); }
.sheet-section-title { margin: 20px 13px 8px; color: var(--text-secondary); font-size: 10px; letter-spacing: 1px; text-transform: uppercase; }
.sheet-switch + .sheet-sign-out { margin-top: 8px; }
.admin-tools-title { margin: 0 0 6px; padding: 0 10px; color: rgba(255, 255, 255, 0.55); font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.sheet-admin-tools { margin-top: 18px; }
.sheet-admin-tools .admin-tools-title { padding: 0; color: var(--text-muted); }
.sheet-admin-link { display: flex; width: 100%; align-items: center; gap: 13px; min-height: 46px; margin-top: 6px; padding: 8px 13px; border: 1px solid var(--border); border-radius: 10px; background: transparent; color: var(--text-primary); font-family: inherit; font-size: 13px; text-align: left; cursor: pointer; box-sizing: border-box; }
.sheet-admin-link small { display: block; color: var(--text-muted); font-size: 11px; }
.sheet-sign-out { width: 100%; margin-top: 18px; border: 1px solid var(--border); background: var(--red-soft); color: var(--red); text-align: left; cursor: pointer; }
.sheet-links a:focus-visible, .sheet-sign-out:focus-visible, .bottom-link:focus-visible { outline: 2px solid var(--primary); outline-offset: -3px; }
:global(html:has(.mobile-more-sheet[open])) { overflow: hidden; }

@media (max-width: 850px) {
  .sidebar { display: none; }
  .main-area { margin-left: 0; }
  .topbar { padding: 0 18px; }
  .page-content { padding: 20px 20px calc(96px + env(safe-area-inset-bottom, 0px)); }
  .mobile-bottom-nav { position: fixed; inset: auto 0 0; z-index: 50; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px; padding: 6px max(6px, env(safe-area-inset-right, 0px)) calc(6px + env(safe-area-inset-bottom, 0px)) max(6px, env(safe-area-inset-left, 0px)); border-top: 1px solid var(--border); background: var(--bg-card); box-shadow: 0 -4px 20px #00000009; }
  .bottom-link { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-width: 0; min-height: 56px; padding: 6px 2px; border: 0; border-radius: 10px; background: transparent; color: var(--text-secondary); font-family: inherit; font-size: 10px; font-weight: 500; text-decoration: none; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  .bottom-link.selected { color: var(--primary); background: var(--primary-soft); }
  .bottom-link svg { flex-shrink: 0; }
  :global(html) { scroll-padding-bottom: calc(90px + env(safe-area-inset-bottom, 0px)); }
}

@media (max-width: 550px) {
  .company-info, .topbar-separator { display: none; }
  .topbar { padding: 0 12px; }
  .page-content { padding: 15px 15px calc(90px + env(safe-area-inset-bottom, 0px)); }
}
</style>