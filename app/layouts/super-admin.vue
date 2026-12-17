<!--
  Super Admin portal (platform owner): manages every client company (tenant),
  plans, inquiries and platform settings. Same look as the HRIS admin layout.
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Building2, ChevronDown, CreditCard, ExternalLink, LayoutDashboard, LogOut, Menu,
  Package, Inbox, Settings, ShieldCheck, X,
} from 'lucide-vue-next'
import SaasThemeToggle from '~/components/saas/SaasThemeToggle.vue'
import { useSaasData } from '~/composables/saas/useSaasData'
import { useInquiries } from '~/composables/saas/useInquiries'
import { useSuperAdminAuth } from '~/composables/saas/useSuperAdminAuth'
import '~/assets/css/saas.css'

const route = useRoute()
const router = useRouter()
const auth = useSuperAdminAuth()
const initials = computed(() => (auth.user.value?.name ?? 'Super Admin').split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase())

const signOut = async () => {
  auth.logout()
  await router.replace('/super-admin/login')
}
const { stats } = useSaasData()
const { newCount } = useInquiries()
const sidebarOpen = ref(false)
const userMenu = ref(false)

const menu = computed(() => [
  { label: 'Dashboard', to: '/super-admin', icon: LayoutDashboard },
  { label: 'Tenants', to: '/super-admin/tenants', icon: Building2, badge: stats.value.pending, hint: 'awaiting payment' },
  { label: 'Plans', to: '/super-admin/plans', icon: Package },
  { label: 'Inquiries', to: '/super-admin/inquiries', icon: Inbox, badge: newCount.value, hint: 'new inquiries' },
  { label: 'Settings', to: '/super-admin/settings', icon: Settings },
])

const isActive = (to: string) => (to === '/super-admin' ? route.path === to : route.path.startsWith(to))

const pageTitle = computed(() => menu.value.find(m => isActive(m.to))?.label ?? 'Super Admin')

watch(() => route.path, () => {
  sidebarOpen.value = false
  userMenu.value = false
})
</script>

<template>
  <div class="rw-app sa-shell">
    <Transition name="rw-fade">
      <div v-if="sidebarOpen" class="sa-overlay" @click="sidebarOpen = false" />
    </Transition>

    <!-- SIDEBAR -->
    <aside class="sa-sidebar" :class="{ 'is-open': sidebarOpen }">
      <div class="sa-brand">
        <NuxtLink to="/super-admin"><img src="/logo-white.png" alt="RWorkCentral"></NuxtLink>
        <button type="button" class="rw-icon-btn sa-close" aria-label="Close menu" @click="sidebarOpen = false"><X :size="20" /></button>
      </div>

      <div class="sa-scope">
        <ShieldCheck :size="15" />
        <span>Super Admin</span>
      </div>

      <nav class="sa-menu" aria-label="Super Admin">
        <p class="sa-menu__title">Platform</p>
        <NuxtLink
          v-for="item in menu"
          :key="item.to"
          :to="item.to"
          class="sa-link"
          :class="{ active: isActive(item.to) }"
        >
          <component :is="item.icon" :size="19" :stroke-width="1.9" />
          <span>{{ item.label }}</span>
          <b v-if="item.badge" class="sa-link__badge" :title="`${item.badge} ${item.hint}`">{{ item.badge }}</b>
        </NuxtLink>

        <p class="sa-menu__title">Shortcuts</p>
        <NuxtLink to="/site" class="sa-link" target="_blank">
          <ExternalLink :size="19" :stroke-width="1.9" />
          <span>Open website</span>
        </NuxtLink>
      </nav>

      <div class="sa-hitpay">
        <CreditCard :size="16" />
        <div>
          <strong>Payments by HitPay</strong>
          <span>Payment links and manual payments</span>
        </div>
      </div>
    </aside>

    <!-- MAIN -->
    <div class="sa-main">
      <header class="sa-topbar">
        <div class="sa-topbar__left">
          <button type="button" class="rw-icon-btn sa-burger" aria-label="Open menu" @click="sidebarOpen = true"><Menu :size="21" /></button>
          <div>
            <p class="sa-crumb">Super Admin</p>
            <h1 class="sa-title">{{ pageTitle }}</h1>
          </div>
        </div>

        <div class="sa-topbar__right">
          <SaasThemeToggle />
          <div class="sa-user">
            <button type="button" class="sa-user__btn" @click="userMenu = !userMenu">
              <span class="sa-avatar">{{ initials }}</span>
              <span class="sa-user__info">
                <strong>{{ auth.user.value?.name ?? 'Super Admin' }}</strong>
                <small>{{ auth.user.value?.email ?? 'Super Admin' }}</small>
              </span>
              <ChevronDown :size="16" :class="{ rotated: userMenu }" />
            </button>
            <Transition name="rw-fade">
              <div v-if="userMenu" class="sa-user__menu" @click="userMenu = false">
                <NuxtLink to="/super-admin/settings" class="sa-user__item"><Settings :size="16" /> Settings</NuxtLink>
                <NuxtLink to="/site" class="sa-user__item"><ExternalLink :size="16" /> View website</NuxtLink>
                <button type="button" class="sa-user__item danger" @click="signOut"><LogOut :size="16" /> Sign out</button>
              </div>
            </Transition>
          </div>
        </div>
      </header>

      <main class="sa-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.sa-sidebar {
  position: fixed; inset: 0 auto 0 0; z-index: 60;
  display: flex; flex-direction: column; width: 264px;
  background: linear-gradient(180deg, #062f6c 0%, #06285d 55%, #041f4c 100%);
  color: #fff;
}
.sa-brand { display: flex; align-items: center; height: 80px; padding: 0 20px; }
.sa-brand img { display: block; width: 150px; height: 46px; object-fit: contain; object-position: left center; }
.sa-close { display: none; margin-left: auto; color: #fff; }
.sa-close:hover { background: rgba(255, 255, 255, .1); color: #fff; }
.sa-scope {
  display: flex; align-items: center; gap: 8px; margin: 0 14px 6px; padding: 9px 12px;
  border: 1px solid rgba(255, 255, 255, .12); border-radius: 10px; background: rgba(255, 255, 255, .06);
  color: #9fc3ff; font-size: 13px; font-weight: 700; letter-spacing: .3px;
}
.sa-menu { flex: 1; overflow-y: auto; padding: 6px 12px 16px; }
.sa-menu__title { margin: 16px 10px 8px; color: #8eacd0; font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }
.sa-link {
  display: flex; align-items: center; gap: 12px; min-height: 46px; margin-bottom: 3px; padding: 0 13px;
  border-radius: 10px; color: #d5e2f3; font-size: 14px; font-weight: 500;
  transition: background .18s ease, color .18s ease;
}
.sa-link:hover { background: rgba(255, 255, 255, .07); color: #fff; }
.sa-link.active { background: linear-gradient(90deg, #1e6df3, #327cff); color: #fff; box-shadow: 0 5px 14px rgba(12, 86, 212, .25); }
.sa-link__badge { display: grid; place-items: center; min-width: 22px; height: 22px; margin-left: auto; padding: 0 7px; border-radius: 999px; background: #ef4444; color: #fff; font-size: 12px; }
.sa-hitpay { display: flex; align-items: center; gap: 10px; margin: 12px; padding: 12px; border: 1px solid rgba(255, 255, 255, .12); border-radius: 12px; background: rgba(255, 255, 255, .045); }
.sa-hitpay svg { flex-shrink: 0; color: #9fc3ff; }
.sa-hitpay strong { display: block; font-size: 13px; }
.sa-hitpay span { display: block; color: #9eb9da; font-size: 12px; }

.sa-main { min-height: 100vh; margin-left: 264px; }
.sa-topbar {
  position: sticky; top: 0; z-index: 40;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  height: 72px; padding: 0 28px; border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg-card) 94%, transparent); backdrop-filter: blur(15px);
}
.sa-topbar__left, .sa-topbar__right { display: flex; align-items: center; gap: 10px; min-width: 0; }
.sa-burger { display: none; }
.sa-crumb { margin: 0; color: var(--text-muted); font-size: 12px; font-weight: 600; }
.sa-title { margin: 0; font-size: 19px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sa-user { position: relative; }
.sa-user__btn { display: flex; align-items: center; gap: 9px; padding: 5px 8px; border: 0; border-radius: 10px; background: transparent; color: var(--text-primary); cursor: pointer; }
.sa-user__btn:hover { background: var(--bg-card-soft); }
.sa-user__btn svg { transition: transform .18s ease; }
.sa-user__btn svg.rotated { transform: rotate(180deg); }
.sa-avatar { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #ddeaff, #b8d1ff); color: #164b9b; font-size: 13px; font-weight: 700; }
.sa-user__info { text-align: left; }
.sa-user__info strong { display: block; font-size: 13px; }
.sa-user__info small { display: block; color: var(--text-secondary); font-size: 12px; }
.sa-user__menu {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 70; width: 220px; padding: 6px;
  border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card); box-shadow: 0 18px 45px rgba(0, 0, 0, .2);
}
.sa-user__item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px; border: 0; border-radius: 8px; background: transparent; color: var(--text-primary); font-size: 14px; text-align: left; cursor: pointer; }
.sa-user__item:hover { background: var(--bg-card-soft); }
.sa-user__item.danger { color: var(--red); }

.sa-content { padding: 28px 32px; }

.sa-overlay { position: fixed; inset: 0; z-index: 55; background: rgba(5, 15, 30, .55); backdrop-filter: blur(2px); }

@media (max-width: 1024px) {
  .sa-sidebar { transform: translateX(-100%); transition: transform .25s ease; }
  .sa-sidebar.is-open { transform: none; box-shadow: 0 0 40px rgba(0, 0, 0, .35); }
  .sa-close, .sa-burger { display: inline-grid; }
  .sa-main { margin-left: 0; }
}
@media (max-width: 640px) {
  .sa-topbar { height: 64px; padding: 0 14px; }
  .sa-user__info, .sa-user__btn > svg { display: none; }
  .sa-content { padding: 16px; }
  .sa-title { font-size: 17px; }
}
</style>
