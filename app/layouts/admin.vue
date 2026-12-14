<script setup lang="ts">
import {
  ArrowLeftRight,
  Building2,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from 'lucide-vue-next'

import { ADMIN_MENU, SYSTEM_MENU, type AdminMenuChild, type AdminMenuItem } from '~/utils/adminAccess'

import NotificationBell from '~/components/admin/notifications/NotificationBell.vue'
import AppConfirmHost from '~/components/shared/AppConfirmHost.vue'
import GlobalSearch from '~/components/admin/GlobalSearch.vue'
import BillingBanner from '~/components/saas/BillingBanner.vue'
import SubscriptionLock from '~/components/saas/SubscriptionLock.vue'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'

const route = useRoute()
const router = useRouter()

const {
  user,
  roleName,
  hydrate,
  refreshUser,
  isHydrated,
  isAuthenticated,
  canAny,
  canUsePortal,
  setActivePortal,
  isAdministrator,
  clearSession,
} = useAuth()

const sidebarOpen = ref(false)

// SaaS subscription: banner (trial / due / grace) and lock when unpaid.
// When locked, only Billing can be opened so the admin can pay.
const billing = useTenantBilling()
const lockedOut = computed(() => billing.isLocked.value && !route.path.startsWith('/admin/billing'))
const isDark = ref(false)
const companyMenuOpen = ref(false)
const companyMenuRef = ref<HTMLElement | null>(null)
const permissionsLoading = ref(true)

const openMenus = reactive<Record<string, boolean>>({
  employees: false,
  timekeeping: false,
  schedules: false,
  payroll: false,
  contributions: false,
  loans: false,
  drivers: false,
  leave: false,
  'work-calendar': false,
  departments: false,
  approvals: false,
  wfh: false,
  documents: false,
  'employee-lifecycle': false,
  reports: false,
  compensation: false,
  access: false,
})

// =====================================================
// AUTHENTICATED USER
// =====================================================

const displayName = computed(() => {
  return user.value?.name?.trim() || 'User'
})

const displayRole = computed(() => {
  const labels: Record<string, string> = {
    administrator: 'Administrator',
    'human resources': 'Human Resources',
    manager: 'Manager',
    supervisor: 'Supervisor',
    employee: 'Employee',
  }

  return labels[roleName.value] ||
    roleName.value ||
    'No assigned role'
})

const userInitials = computed(() => {
  const parts = displayName.value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  return parts
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase() || 'U'
})

// =====================================================
// SIDEBAR MENU
// =====================================================

// Menu and the privilege of each page live in utils/adminAccess.ts,
// shared with the route guard (middleware/auth.global.ts).
const menuItems = ADMIN_MENU

// =====================================================
// DYNAMIC PERMISSION-BASED SIDEBAR
// =====================================================

// Only what the user's role allows (Users & Access › Roles & Permissions).
// Groups with no allowed page are hidden.
const allowedItems = (items: AdminMenuItem[]) =>
  items
    .map((item) => {
      if (!item.children) {
        return item.access && !canAny(item.access.module, item.access.names) ? null : item
      }

      const children = item.children.filter((child: AdminMenuChild) =>
        canAny(child.access.module, child.access.names),
      )

      return children.length ? { ...item, children } : null
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

const visibleMenuItems = computed(() => allowedItems(menuItems))
const visibleSystemItems = computed(() => allowedItems(SYSTEM_MENU))

// =====================================================
// NAVIGATION
// =====================================================

const toggleMenu = (key?: string) => {
  if (!key) return

  openMenus[key] = !openMenus[key]
}

const isRouteActive = (to?: string) => {
  if (!to) return false

  return route.path === to
}

// The submenu item whose path is the longest prefix of the current page,
// so detail pages (e.g. /wage-orders/3/apply) highlight "Wage Orders".
const activeChildPath = (
  children?: { to: string }[],
) => {
  return (children ?? [])
    .filter(child => route.path === child.to || route.path.startsWith(`${child.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to ?? null
}

const hasActiveChild = (
  children?: { to: string }[],
) => {
  return children?.some((child) => {
    if (route.path === child.to) return true

    if (activeChildPath(children) === child.to) return true

    if (
      child.to === '/admin/employees' &&
      route.path.startsWith('/admin/employees/')
    ) {
      return true
    }

    return false
  }) ?? false
}

const expandActiveMenu = () => {

  ;[...visibleMenuItems.value, ...visibleSystemItems.value].forEach((item) => {
    if (
      item.key &&
      item.children &&
      hasActiveChild(item.children)
    ) {
      openMenus[item.key] = true
    }
  })
}

// =====================================================
// THEME
// =====================================================

const applyTheme = () => {
  if (!import.meta.client) return

  document.documentElement.classList.toggle(
    'dark',
    isDark.value,
  )

  localStorage.setItem(
    'hris-theme',
    isDark.value ? 'dark' : 'light',
  )
}

const toggleDarkMode = (event?: MouseEvent) =>
  switchTheme(event, () => {
    isDark.value = !isDark.value
    applyTheme()
  })

// =====================================================
// COMPANY MENU
// =====================================================

const toggleCompanyMenu = () => {
  companyMenuOpen.value = !companyMenuOpen.value
}

const closeCompanyMenu = () => {
  companyMenuOpen.value = false
}

const goToMyAccount = async () => {
  closeCompanyMenu()

  await router.push('/admin/settings/my-account')
}

const goToCompanySettings = async () => {
  closeCompanyMenu()

  await router.push('/admin/settings/company')
}

// Static brand name. The companies in the database are child companies of the
// parent group, so their names are not shown in the header.
const companyName = 'RWorkCentral'

// Users allowed in both portals (e.g. Supervisor) can switch without signing
// out. Administrators have no employee record, so they are not offered this.
const canSwitchToEmployee = computed(() => !isAdministrator.value && canUsePortal('employee'))

const switchToEmployee = async () => {
  closeCompanyMenu()
  setActivePortal('employee')
  await router.push('/employee')
}

const handleAdminLogout = async () => {
  closeCompanyMenu()
  clearSession()

  await router.replace('/auth/login')
}

const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as Node | null

  if (
    companyMenuRef.value &&
    target &&
    !companyMenuRef.value.contains(target)
  ) {
    companyMenuOpen.value = false
  }
}

// =====================================================
// LIFECYCLE — SINGLE ONMOUNTED ONLY
// =====================================================

onMounted(async () => {
  hydrate()

  // Initialize theme without waiting for API.
  const savedTheme = localStorage.getItem('hris-theme')

  if (savedTheme) {
    isDark.value = savedTheme === 'dark'
  } else {
    isDark.value = window.matchMedia(
      '(prefers-color-scheme: dark)',
    ).matches
  }

  applyTheme()

  document.addEventListener(
    'click',
    handleClickOutside,
  )

  // Refresh role and privileges from Laravel.
  try {
    if (isAuthenticated.value) {
      const refreshed = await refreshUser()

      if (!refreshed) {
        console.warn(
          'Unable to refresh account permissions.',
        )
      }
    }
  } finally {
    permissionsLoading.value = false
  }

  expandActiveMenu()
})

watch(
  [
    () => route.path,
    visibleMenuItems,
  ],
  () => {
    sidebarOpen.value = false
    expandActiveMenu()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (!import.meta.client) return

  document.removeEventListener(
    'click',
    handleClickOutside,
  )
})
</script>

<template>
  <div class="app-shell">

    <!-- MOBILE OVERLAY -->
    <Transition name="fade">
      <div
        v-if="sidebarOpen"
        class="sidebar-overlay"
        @click="sidebarOpen = false"
      />
    </Transition>

    <!-- SIDEBAR -->
    <aside
      class="sidebar"
      :class="{
        'sidebar-mobile-open': sidebarOpen,
      }"
    >
      <!-- BRAND -->
      <div class="brand">
        <NuxtLink
          to="/admin"
          class="brand-image-link"
          @click="sidebarOpen = false"
        >
          <img
            src="/logo-white.png"
            alt="RWorkCentral"
            class="brand-image"
          >
        </NuxtLink>

        <button
          type="button"
          class="mobile-close"
          @click="sidebarOpen = false"
        >
          <X :size="21" />
        </button>
      </div>

      <!-- WORKSPACE NAVIGATION -->
      <div class="sidebar-content">
        <p class="menu-section-title">
          Workspace
        </p>

        <nav class="sidebar-menu">
          <template
            v-for="item in visibleMenuItems"
            :key="item.label"
          >
            <!-- SIMPLE MENU -->
            <NuxtLink
              v-if="!item.children"
              :to="item.to"
              class="menu-link"
              :class="{
                active: isRouteActive(item.to),
              }"
              @click="sidebarOpen = false"
            >
              <component
                :is="item.icon"
                :size="19"
                :stroke-width="1.9"
              />

              <span>{{ item.label }}</span>
            </NuxtLink>

            <!-- MENU WITH CHILDREN -->
            <div
              v-else
              class="menu-group"
            >
              <button
                type="button"
                class="menu-link menu-button"
                :class="{
                  active: hasActiveChild(item.children),
                }"
                @click="toggleMenu(item.key)"
              >
                <component
                  :is="item.icon"
                  :size="19"
                  :stroke-width="1.9"
                />

                <span>{{ item.label }}</span>

                <component
                  :is="
                    openMenus[item.key ?? '']
                      ? ChevronDown
                      : ChevronRight
                  "
                  class="menu-arrow"
                  :size="17"
                />
              </button>

              <Transition name="submenu">
                <div
                  v-show="openMenus[item.key ?? '']"
                  class="submenu"
                >
                  <NuxtLink
                    v-for="child in item.children"
                    :key="child.label"
                    :to="child.to"
                    class="submenu-link"
                    :class="{
                      active: activeChildPath(item.children) === child.to,
                    }"
                    @click="sidebarOpen = false"
                  >
                    <span class="submenu-dot" />
                    {{ child.label }}
                  </NuxtLink>
                </div>
              </Transition>
            </div>
          </template>
        </nav>

        <!-- SYSTEM: Users & Access, Settings -->
        <template v-if="visibleSystemItems.length">
          <p class="menu-section-title system-label">
            System
          </p>

        <nav class="sidebar-menu" aria-label="System">
          <template
            v-for="item in visibleSystemItems"
            :key="item.label"
          >
            <!-- SIMPLE MENU -->
            <NuxtLink
              v-if="!item.children"
              :to="item.to"
              class="menu-link"
              :class="{
                active: isRouteActive(item.to),
              }"
              @click="sidebarOpen = false"
            >
              <component
                :is="item.icon"
                :size="19"
                :stroke-width="1.9"
              />

              <span>{{ item.label }}</span>
            </NuxtLink>

            <!-- MENU WITH CHILDREN -->
            <div
              v-else
              class="menu-group"
            >
              <button
                type="button"
                class="menu-link menu-button"
                :class="{
                  active: hasActiveChild(item.children),
                }"
                @click="toggleMenu(item.key)"
              >
                <component
                  :is="item.icon"
                  :size="19"
                  :stroke-width="1.9"
                />

                <span>{{ item.label }}</span>

                <component
                  :is="
                    openMenus[item.key ?? '']
                      ? ChevronDown
                      : ChevronRight
                  "
                  class="menu-arrow"
                  :size="17"
                />
              </button>

              <Transition name="submenu">
                <div
                  v-show="openMenus[item.key ?? '']"
                  class="submenu"
                >
                  <NuxtLink
                    v-for="child in item.children"
                    :key="child.label"
                    :to="child.to"
                    class="submenu-link"
                    :class="{
                      active: activeChildPath(item.children) === child.to,
                    }"
                    @click="sidebarOpen = false"
                  >
                    <span class="submenu-dot" />
                    {{ child.label }}
                  </NuxtLink>
                </div>
              </Transition>
            </div>
          </template>
        </nav>
        </template>

      </div>

      <!-- LOGGED-IN USER -->
      <div class="sidebar-user">
        <div class="user-avatar">
          {{ userInitials }}
        </div>

        <div class="sidebar-user-info">
          <strong>{{ displayName }}</strong>
          <span>{{ displayRole }}</span>
        </div>

        <ChevronDown :size="17" />
      </div>
    </aside>

    <!-- MAIN AREA -->
    <div class="main-area">
      <!-- TOP BAR -->
      <header class="topbar">
        <div class="topbar-left">
          <button
            type="button"
            class="icon-button menu-toggle"
            @click="sidebarOpen = true"
          >
            <Menu :size="21" />
          </button>

          <GlobalSearch />
        </div>
                <div class="topbar-right">
                  <!-- DARK MODE -->
                  <button
          type="button"
          class="icon-button"
          :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="toggleDarkMode($event)"
        >
          <Transition name="theme-icon" mode="out-in">
            <Sun v-if="isDark" key="sun" :size="20" />
            <Moon v-else key="moon" :size="20" />
          </Transition>
        </button>

          <!-- NOTIFICATIONS -->
          <NotificationBell />

          <div class="topbar-separator" />

          <!-- COMPANY MENU -->
          <div
            ref="companyMenuRef"
            class="company-menu"
          >
            <button
              type="button"
              class="company-selector"
              :class="{
                'company-selector-open': companyMenuOpen,
              }"
              @click.stop="toggleCompanyMenu"
            >
              <div class="company-icon">
                <Building2 :size="18" />
              </div>

              <div class="company-info">
                <strong>{{ companyName }}</strong>
                <span>{{ displayRole }}</span>
              </div>

              <ChevronDown
                :size="16"
                class="company-chevron"
                :class="{
                  rotated: companyMenuOpen,
                }"
              />
            </button>

            <Transition name="company-dropdown">
              <div
                v-if="companyMenuOpen"
                class="company-dropdown"
                @click.stop
              >
                <div class="company-dropdown-header">
                  <div class="dropdown-company-logo">
                    <Building2 :size="18" />
                  </div>

                  <div>
                    <strong>{{ companyName }}</strong>
                    <span>Signed in as {{ displayName }}</span>
                  </div>
                </div>

                <div class="dropdown-divider" />

                <button
                  type="button"
                  class="dropdown-item"
                  @click="goToMyAccount"
                >
                  <UserRound :size="16" />

                  <div>
                    <strong>My Account</strong>
                    <span>{{ displayName }}</span>
                  </div>
                </button>

                <button
                  type="button"
                  class="dropdown-item"
                  @click="goToCompanySettings"
                >
                  <Settings :size="16" />

                  <div>
                    <strong>Company Settings</strong>
                    <span>Company profile and locations</span>
                  </div>
                </button>

                <button
                  v-if="canSwitchToEmployee"
                  type="button"
                  class="dropdown-item"
                  @click="switchToEmployee"
                >
                  <ArrowLeftRight :size="16" />

                  <div>
                    <strong>Switch to Employee Portal</strong>
                    <span>File your own requests</span>
                  </div>
                </button>

                <div class="dropdown-divider" />

                <button
                  type="button"
                  class="dropdown-item logout-item"
                  @click="handleAdminLogout"
                >
                  <LogOut :size="16" />

                  <div>
                    <strong>Sign Out</strong>
                    <span>Return to login</span>
                  </div>
                </button>
              </div>
            </Transition>
          </div>
        </div>
      </header>

      <!-- PAGE CONTENT -->
      <main class="page-content">
        <div
          v-if="!isHydrated || permissionsLoading"
          class="layout-loading"
        >
          <span class="loading-spinner" />
          <span>Loading account permissions...</span>
        </div>

        <template v-else>
          <SubscriptionLock v-if="lockedOut" portal="admin" />
          <template v-else>
            <BillingBanner />
            <slot />
          </template>
        </template>
      </main>
    </div>

    <!-- Shared confirmation modal for useConfirm() -->
    <AppConfirmHost />
  </div>
</template>

<style>
:root {
  color-scheme: light;

  --bg-main: #f5f7fb;
  --bg-card: #ffffff;
  --bg-card-soft: #f8fafc;

  --bg-sidebar: #062d67;
  --bg-sidebar-secondary: #073977;

  --text-primary: #172033;
  --text-secondary: #667085;
  --text-muted: #98a2b3;

  --border: #e6eaf0;
  --border-soft: #eff2f6;

  --primary: #246bfd;
  --primary-dark: #1657dd;
  --primary-soft: #edf4ff;

  --green: #16a663;
  --green-soft: #eaf8f1;

  --orange: #f59e0b;
  --orange-soft: #fff6df;

  --red: #ef4444;
  --red-soft: #fff0f0;

  --purple: #7c4dff;
  --purple-soft: #f2edff;

  --shadow:
    0 1px 2px rgba(16, 24, 40, 0.03),
    0 4px 16px rgba(16, 24, 40, 0.04);
}

html.dark {
  color-scheme: dark;

  --bg-main: #0d1421;
  --bg-card: #141d2c;
  --bg-card-soft: #192334;

  --text-primary: #f1f5f9;
  --text-secondary: #a9b4c4;
  --text-muted: #6f7d90;

  --border: #273448;
  --border-soft: #202d40;

  --primary-soft: #142950;

  --green-soft: #123326;
  --orange-soft: #3c2d12;
  --red-soft: #3a1d23;
  --purple-soft: #261e45;

  --shadow:
    0 1px 2px rgba(0, 0, 0, 0.12),
    0 8px 24px rgba(0, 0, 0, 0.16);
}

* {
  box-sizing: border-box;
}

html,
body,
#__nuxt {
  min-height: 100%;
  margin: 0;
}

body {
  margin: 0;

  background: var(--bg-main);
  color: var(--text-primary);

  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

a {
  color: inherit;
  text-decoration: none;
}

.app-shell {
  min-height: 100vh;
  background: var(--bg-main);
}

/* =====================================================
   SIDEBAR
===================================================== */

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 50;

  display: flex;
  width: 264px;
  flex-direction: column;

  background: linear-gradient(
    180deg,
    #062f6c 0%,
    #06285d 55%,
    #041f4c 100%
  );

  color: #ffffff;
}

.brand {
  display: flex;
  width: 100%;
  height: 88px;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
}

.brand-image-link {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  overflow: hidden;
}

.brand-image {
  display: block;
  width: 150px;
  max-width: 100%;
  height: 46px;
  object-fit: contain;
  object-position: left center;
}

.mobile-close {
  display: none;
  margin-left: auto;
  padding: 7px;
  border: 0;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 14px 12px 20px;
}

.sidebar-content::-webkit-scrollbar {
  width: 5px;
}

.sidebar-content::-webkit-scrollbar-thumb {
  border-radius: 100px;
  background: rgba(255, 255, 255, 0.18);
}

.menu-section-title {
  margin: 10px 10px 8px;
  color: #8eacd0;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.2px;
  text-transform: uppercase;
}

.system-label {
  margin-top: 24px;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.menu-link {
  display: flex;
  min-height: 44px;
  width: 100%;
  align-items: center;
  gap: 12px;

  padding: 0 13px;
  border: 0;
  border-radius: 9px;

  background: transparent;
  color: #d5e2f3;

  font-size: 13px;
  font-weight: 500;
  text-align: left;

  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.menu-link:hover {
  background: rgba(255, 255, 255, 0.07);
  color: white;
}

.menu-link.active {
  background: linear-gradient(
    90deg,
    #1e6df3,
    #327cff
  );

  color: white;

  box-shadow:
    0 5px 14px rgba(12, 86, 212, 0.25);
}

.menu-arrow {
  margin-left: auto;
}

.menu-group {
  width: 100%;
}

.submenu {
  display: flex;
  flex-direction: column;

  margin: 4px 0 6px 19px;
  padding-left: 16px;

  border-left:
    1px solid rgba(255, 255, 255, 0.13);
}

.submenu-link {
  display: flex;
  min-height: 35px;
  align-items: center;
  gap: 9px;

  padding: 5px 10px;
  border-radius: 7px;

  color: #aac0dc;
  font-size: 12px;

  transition:
    color 0.18s ease,
    background 0.18s ease;
}

.submenu-link:hover {
  background: rgba(255, 255, 255, 0.05);
  color: white;
}

.submenu-link.active {
  color: white;
  font-weight: 600;
}

.submenu-dot {
  width: 5px;
  height: 5px;
  flex-shrink: 0;
  border-radius: 100px;
  background: #7797bd;
}

.submenu-link.active .submenu-dot {
  background: #50a2ff;

  box-shadow:
    0 0 0 3px rgba(80, 162, 255, 0.15);
}

/* =====================================================
   SIDEBAR USER
===================================================== */

.sidebar-user {
  display: flex;
  align-items: center;
  gap: 10px;

  margin: 12px;
  padding: 12px;

  border:
    1px solid rgba(255, 255, 255, 0.12);

  border-radius: 11px;
  background: rgba(255, 255, 255, 0.045);
}

.user-avatar {
  display: flex;
  width: 37px;
  height: 37px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;

  border-radius: 50%;

  background: linear-gradient(
    135deg,
    #ddeaff,
    #b8d1ff
  );

  color: #164b9b;
  font-size: 12px;
  font-weight: 700;
}

.sidebar-user-info {
  min-width: 0;
  flex: 1;
}

.sidebar-user-info strong,
.sidebar-user-info span {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.sidebar-user-info strong {
  font-size: 12px;
  font-weight: 600;
}

.sidebar-user-info span {
  margin-top: 2px;
  color: #9eb9da;
  font-size: 10px;
}

/* =====================================================
   MAIN AREA
===================================================== */

.main-area {
  min-height: 100vh;
  margin-left: 264px;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 30;

  display: flex;
  height: 68px;
  align-items: center;
  justify-content: space-between;

  padding: 0 28px;
  border-bottom: 1px solid var(--border);

  background: color-mix(
    in srgb,
    var(--bg-card) 94%,
    transparent
  );

  backdrop-filter: blur(15px);
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
}

.topbar-left {
  gap: 10px;
}

.topbar-right {
  gap: 8px;
}

.search-box {
  display: flex;
  width: 390px;
  height: 40px;
  align-items: center;

  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 9px;

  background: var(--bg-card-soft);
}

.search-box:focus-within {
  border-color: #8fb4ff;

  box-shadow:
    0 0 0 3px rgba(36, 107, 253, 0.08);
}

.search-icon {
  flex-shrink: 0;
  color: var(--text-muted);
}

.search-box input {
  width: 100%;
  height: 100%;
  margin-left: 9px;

  border: 0;
  outline: 0;

  background: transparent;
  color: var(--text-primary);
  font-size: 13px;
}

.search-box input::placeholder {
  color: var(--text-muted);
}

.search-box kbd {
  padding: 3px 6px;

  border: 1px solid var(--border);
  border-radius: 5px;

  background: var(--bg-card);
  color: var(--text-muted);

  font-size: 10px;
  white-space: nowrap;
}

.icon-button {
  position: relative;

  display: flex;
  width: 39px;
  height: 39px;
  align-items: center;
  justify-content: center;

  border: 1px solid transparent;
  border-radius: 9px;

  background: transparent;
  color: var(--text-secondary);
}

.icon-button:hover {
  background: var(--bg-card-soft);
  color: var(--text-primary);
}

.notification-count {
  position: absolute;
  top: 2px;
  right: 1px;

  display: flex;
  width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;

  border: 2px solid var(--bg-card);
  border-radius: 100px;

  background: #ef4444;
  color: white;

  font-size: 8px;
  font-weight: 700;
}

.topbar-separator {
  width: 1px;
  height: 25px;
  margin: 0 5px;
  background: var(--border);
}

/* =====================================================
   COMPANY MENU
===================================================== */

.company-menu {
  position: relative;
}

.company-selector {
  display: flex;
  min-width: 185px;
  align-items: center;
  gap: 9px;

  padding: 5px 8px;
  border: 0;
  border-radius: 9px;

  background: transparent;
  color: var(--text-primary);
  text-align: left;
}

.company-selector:hover,
.company-selector-open {
  background: var(--bg-card-soft);
}

.company-icon {
  display: flex;
  width: 34px;
  height: 34px;
  align-items: center;
  justify-content: center;

  border-radius: 8px;

  background: var(--primary-soft);
  color: var(--primary);
}

.company-info {
  min-width: 0;
  flex: 1;
}

.company-info strong,
.company-info span {
  display: block;
}

.company-info strong {
  font-size: 11px;
  font-weight: 700;
}

.company-info span {
  margin-top: 2px;
  color: var(--text-secondary);
  font-size: 9px;
}

.company-chevron {
  transition: transform 0.18s ease;
}

.company-chevron.rotated {
  transform: rotate(180deg);
}

.company-dropdown {
  position: absolute;
  top: calc(100% + 9px);
  right: 0;
  z-index: 200;

  width: 270px;
  padding: 8px;

  border: 1px solid var(--border);
  border-radius: 11px;

  background: var(--bg-card);

  box-shadow:
    0 18px 45px rgba(0, 0, 0, 0.2);
}

.company-dropdown-header {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 8px 11px;
}

.dropdown-company-logo {
  display: flex;
  width: 37px;
  height: 37px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;

  border-radius: 9px;

  background: var(--primary-soft);
  color: var(--primary);
}

.company-dropdown-header strong,
.company-dropdown-header span {
  display: block;
}

.company-dropdown-header strong {
  color: var(--text-primary);
  font-size: 13px;
}

.company-dropdown-header span {
  margin-top: 2px;
  color: var(--text-muted);
  font-size: 10px;
}

.dropdown-divider {
  height: 1px;
  margin: 5px 0;
  background: var(--border-soft);
}

.dropdown-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;

  padding: 9px 8px;
  border: 0;
  border-radius: 7px;

  background: transparent;
  color: var(--text-secondary);
  text-align: left;
}

.dropdown-item:hover {
  background: var(--bg-card-soft);
  color: var(--text-primary);
}

.dropdown-item > svg {
  flex-shrink: 0;
}

.dropdown-item > div {
  min-width: 0;
  flex: 1;
}

.dropdown-item strong,
.dropdown-item span {
  display: block;
}

.dropdown-item strong {
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
}

.dropdown-item span {
  margin-top: 2px;
  color: var(--text-muted);
  font-size: 9px;
}

.current-badge {
  padding: 3px 6px;
  border-radius: 20px;

  background: var(--green-soft);
  color: var(--green) !important;

  font-size: 7px !important;
  font-weight: 700;
}

.logout-item,
.logout-item strong {
  color: var(--red);
}

.logout-item:hover {
  background: var(--red-soft);
}

/* =====================================================
   CONTENT & LOADING
===================================================== */

.page-content {
  min-height: calc(100vh - 68px);
  padding: 28px;
}

.layout-loading {
  display: flex;
  min-height: 250px;
  align-items: center;
  justify-content: center;
  gap: 10px;

  color: var(--text-secondary);
  font-size: 13px;
}

.loading-spinner {
  width: 16px;
  height: 16px;

  border: 2px solid var(--border);
  border-top-color: var(--primary);
  border-radius: 50%;

  animation: layout-spin 0.7s linear infinite;
}

@keyframes layout-spin {
  to {
    transform: rotate(360deg);
  }
}

/* =====================================================
   TRANSITIONS
===================================================== */

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.submenu-enter-active,
.submenu-leave-active {
  transition: all 0.18s ease;
}

.submenu-enter-from,
.submenu-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.company-dropdown-enter-active,
.company-dropdown-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.company-dropdown-enter-from,
.company-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* =====================================================
   RESPONSIVE
===================================================== */

.sidebar-overlay {
  display: none;
}

.menu-toggle {
  display: none;
}

@media (max-width: 1100px) {
  .search-box {
    width: 300px;
  }

  .company-info {
    display: none;
  }

  .company-selector {
    min-width: auto;
  }
}

@media (max-width: 850px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .sidebar-mobile-open {
    transform: translateX(0);
  }

  .main-area {
    margin-left: 0;
  }

  .menu-toggle,
  .mobile-close {
    display: flex;
  }

  .sidebar-overlay {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: block;

    background: rgba(5, 15, 30, 0.55);
    backdrop-filter: blur(2px);
  }

  .topbar {
    padding: 0 18px;
  }

  .page-content {
    padding: 20px;
  }
}

@media (max-width: 650px) {
  .search-box {
    width: 210px;
  }

  .search-box kbd {
    display: none;
  }

  .company-menu,
  .topbar-separator {
    display: none;
  }
}

@media (max-width: 460px) {
  .search-box {
    width: calc(100vw - 160px);
  }

  .topbar {
    padding: 0 12px;
  }

  .page-content {
    padding: 15px;
  }
}
</style>