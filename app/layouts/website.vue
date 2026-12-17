<!--
  Public website of RWorkCentral (SaaS): Landing, Pricing, Contact, Request a demo.
  Navy header with the white logo (same as the HRIS sidebar), works in light and dark mode.
-->
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUp, Menu, X } from 'lucide-vue-next'
import SaasThemeToggle from '~/components/saas/SaasThemeToggle.vue'
import '~/assets/css/saas.css'

const route = useRoute()
const menuOpen = ref(false)
const scrolled = ref(false)
const showTop = ref(false)

const links = [
  { label: 'Features', to: '/site#features' },
  { label: 'How it works', to: '/site#how' },
  { label: 'Pricing', to: '/site/pricing' },
  { label: 'FAQ', to: '/site/pricing#faq' },
  { label: 'Contact', to: '/site/contact' },
]

const onScroll = () => {
  scrolled.value = window.scrollY > 8
  // "Back to top" appears after scrolling down a bit
  showTop.value = window.scrollY > 500
}

const backToTop = () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
}

// Fade-in of sections while scrolling (elements with class "rw-reveal")
let observer: IntersectionObserver | null = null
const watchReveals = async () => {
  await nextTick()
  observer?.disconnect()
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible')
        observer?.unobserve(entry.target)
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
  document.querySelectorAll('.rw-reveal:not(.is-visible)').forEach(el => observer?.observe(el))
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  void watchReveals()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  observer?.disconnect()
})

watch(() => route.fullPath, () => {
  menuOpen.value = false
  void watchReveals()
})

watch(menuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

const year = new Date().getFullYear()
</script>

<template>
  <div class="rw-app rw-site">
    <!-- HEADER -->
    <header class="site-header" :class="{ 'is-scrolled': scrolled }">
      <div class="rw-container site-header__inner">
        <NuxtLink to="/site" class="site-logo" aria-label="RWorkCentral home">
          <img src="/logo-white.png" alt="RWorkCentral">
        </NuxtLink>

        <nav class="site-nav" aria-label="Main">
          <NuxtLink v-for="l in links" :key="l.label" :to="l.to" class="site-nav__link" :class="{ on: route.path === l.to }">{{ l.label }}</NuxtLink>
        </nav>

        <div class="site-actions">
          <SaasThemeToggle light />
          <NuxtLink to="/auth/login" class="site-login">Log in</NuxtLink>
          <NuxtLink to="/site/request-demo" class="rw-btn rw-btn--primary rw-btn--sm site-cta">Request demo</NuxtLink>
          <button type="button" class="rw-icon-btn site-burger" aria-label="Open menu" @click="menuOpen = true">
            <Menu :size="22" />
          </button>
        </div>
      </div>
    </header>

    <!-- MOBILE MENU -->
    <Transition name="rw-fade">
      <div v-if="menuOpen" class="site-mobile" @click.self="menuOpen = false">
        <div class="site-mobile__panel">
          <div class="site-mobile__top">
            <img src="/logo-white.png" alt="RWorkCentral">
            <button type="button" class="rw-icon-btn" aria-label="Close menu" @click="menuOpen = false"><X :size="22" /></button>
          </div>
          <NuxtLink v-for="l in links" :key="l.label" :to="l.to" class="site-mobile__link">{{ l.label }}</NuxtLink>
          <div class="site-mobile__cta">
            <NuxtLink to="/auth/login" class="rw-btn rw-btn--secondary rw-btn--block">Log in</NuxtLink>
            <NuxtLink to="/site/request-demo" class="rw-btn rw-btn--primary rw-btn--block">Request demo</NuxtLink>
          </div>
        </div>
      </div>
    </Transition>

    <main class="site-main">
      <slot />
    </main>

    <!-- FOOTER -->
    <!-- Back to top (bottom right) -->
    <Transition name="to-top">
      <button
        v-if="showTop"
        type="button"
        class="site-to-top"
        aria-label="Back to top"
        title="Back to top"
        @click="backToTop"
      >
        <ArrowUp :size="20" :stroke-width="2.4" />
      </button>
    </Transition>

    <footer class="site-footer">
      <div class="rw-container site-footer__grid">
        <div class="site-footer__brand">
          <img src="/logo-white.png" alt="RWorkCentral">
          <p>HR, timekeeping and payroll in one place, made for Philippine companies.</p>
        </div>
        <div>
          <h4>Product</h4>
          <NuxtLink to="/site#features">Features</NuxtLink>
          <NuxtLink to="/site/pricing">Pricing</NuxtLink>
          <NuxtLink to="/site/request-demo">Request a demo</NuxtLink>
        </div>
        <div>
          <h4>Company</h4>
          <NuxtLink to="/site/contact">Contact us</NuxtLink>
          <NuxtLink to="/site/pricing#faq">FAQ</NuxtLink>
          <NuxtLink to="/auth/login">Log in</NuxtLink>
        </div>
        <div>
          <h4>Payments</h4>
          <p class="site-footer__pay">Monthly plans, paid securely through HitPay. No automatic charges.</p>
        </div>
      </div>
      <div class="rw-container site-footer__bottom">
        <span>© {{ year }} RWorkCentral. All rights reserved.</span>
        <span>Made in Davao, Philippines</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.site-header {
  position: sticky; top: 0; z-index: 50;
  background: linear-gradient(90deg, #062f6c, #06285d);
  transition: box-shadow .2s ease, background .2s ease;
}
.site-header.is-scrolled { box-shadow: 0 8px 24px rgba(4, 20, 50, .35); }
/* Logo left, menu centered, buttons right */
.site-header__inner { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 24px; height: 76px; }
.site-logo { justify-self: start; }
.site-logo img { display: block; width: 138px; height: 42px; object-fit: contain; object-position: left center; }
.site-nav { display: flex; justify-content: center; gap: 8px; }
.site-nav__link { padding: 8px 12px; border-radius: 8px; color: #c9d8ee; font-size: 14px; font-weight: 500; transition: background .18s, color .18s; }
.site-nav__link:hover, .site-nav__link.on { background: rgba(255, 255, 255, .08); color: #fff; }
.site-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.site-login { padding: 8px 12px; color: #e3ecf8; font-size: 14px; font-weight: 600; }
.site-login:hover { color: #fff; }
.site-burger { display: none; color: #fff; }
.site-burger:hover { background: rgba(255, 255, 255, .1); color: #fff; }

.site-mobile { position: fixed; inset: 0; z-index: 100; background: rgba(5, 10, 20, .55); backdrop-filter: blur(3px); }
.site-mobile__panel {
  position: absolute; inset: 0 0 auto 0; display: flex; flex-direction: column; gap: 4px;
  padding: 14px 20px 22px; background: linear-gradient(180deg, #062f6c, #041f4c); color: #fff;
  border-radius: 0 0 18px 18px; box-shadow: 0 18px 40px rgba(0, 0, 0, .35);
}
.site-mobile__top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.site-mobile__top img { width: 130px; height: 40px; object-fit: contain; object-position: left; }
.site-mobile__top .rw-icon-btn { color: #fff; }
.site-mobile__top .rw-icon-btn:hover { background: rgba(255, 255, 255, .1); color: #fff; }
.site-mobile__link { padding: 13px 6px; border-bottom: 1px solid rgba(255, 255, 255, .08); color: #d5e2f3; font-size: 16px; font-weight: 500; }
.site-mobile__cta { display: grid; gap: 10px; margin-top: 16px; }
.site-mobile__cta .rw-btn--secondary { background: transparent; border-color: rgba(255, 255, 255, .25); color: #fff; }

.site-main { min-height: 60vh; }

.site-to-top {
  position: fixed; right: clamp(16px, 3vw, 32px); bottom: clamp(16px, 3vw, 32px); z-index: 60;
  display: grid; place-items: center; width: 48px; height: 48px; padding: 0;
  border: 1px solid rgba(255, 255, 255, .18); border-radius: 50%;
  background: linear-gradient(135deg, #1e6df3, #327cff); color: #fff;
  box-shadow: 0 10px 28px rgba(30, 109, 243, .45);
  cursor: pointer; transition: transform .18s ease, box-shadow .18s ease;
}
.site-to-top:hover { transform: translateY(-3px); box-shadow: 0 14px 34px rgba(30, 109, 243, .55); }
.site-to-top:focus-visible { outline: 3px solid #bfd6ff; outline-offset: 3px; }
.to-top-enter-active, .to-top-leave-active { transition: opacity .2s ease, transform .2s ease; }
.to-top-enter-from, .to-top-leave-to { opacity: 0; transform: translateY(12px) scale(.9); }

.site-footer { margin-top: 0; padding: 56px 0 24px; background: linear-gradient(180deg, #062f6c, #041f4c); color: #aac0dc; }
.site-footer__grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1.6fr; gap: 48px; }
.site-footer__brand img { width: 150px; height: 46px; object-fit: contain; object-position: left; }
.site-footer__brand p { max-width: 300px; margin: 12px 0 0; font-size: 14px; line-height: 1.7; }
.site-footer h4 { margin: 4px 0 12px; color: #fff; font-size: 14px; }
.site-footer a { display: block; padding: 4px 0; font-size: 14px; }
.site-footer a:hover { color: #fff; }
.site-footer__pay { margin: 0; font-size: 14px; line-height: 1.7; }
.site-footer__bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, .1); font-size: 13px; }

@media (max-width: 960px) {
  .site-nav, .site-login { display: none; }
  .site-header__inner { grid-template-columns: 1fr auto; }
  .site-burger { display: inline-grid; }
  .site-footer__grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 520px) {
  .site-cta { display: none; }
  .site-header__inner { height: 64px; }
  .site-footer__grid { grid-template-columns: 1fr; gap: 24px; }
}
</style>
