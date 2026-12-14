<!-- Super Admin › Sign in (separate from the HRIS login) -->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-vue-next'
import SaasThemeToggle from '~/components/saas/SaasThemeToggle.vue'
import { SAMPLE_SUPER_ADMIN, useSuperAdminAuth } from '~/composables/saas/useSuperAdminAuth'
import '~/assets/css/saas.css'

definePageMeta({ layout: false })

const route = useRoute()
const router = useRouter()
const auth = useSuperAdminAuth()

const form = reactive({ email: '', password: '', remember: false })
const showPassword = ref(false)
const touched = ref(false)
const loading = ref(false)
const error = ref('')
const attempts = ref(0)
const lockedUntil = ref(0)

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter your email address.'
  if (!form.password) e.password = 'Enter your password.'
  return e
})

const submit = async () => {
  touched.value = true
  error.value = ''
  if (Object.keys(errors.value).length) return
  if (Date.now() < lockedUntil.value) {
    error.value = 'Too many attempts. Please wait a minute and try again.'
    return
  }
  loading.value = true
  const res = await auth.login(form.email, form.password, form.remember)
  loading.value = false
  if (!res.ok) {
    attempts.value++
    if (attempts.value >= 5) {
      lockedUntil.value = Date.now() + 60_000
      attempts.value = 0
    }
    error.value = res.message ?? 'Unable to sign in.'
    return
  }
  const back = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/super-admin') ? route.query.redirect : '/super-admin'
  await router.replace(back)
}

const fillSample = () => {
  form.email = SAMPLE_SUPER_ADMIN.email
  form.password = SAMPLE_SUPER_ADMIN.password
}
</script>

<template>
  <div class="rw-app sa-auth">
    <aside class="sa-auth__brand">
      <img src="/logo-white.png" alt="RWorkCentral">
      <div class="sa-auth__copy">
        <span class="sa-auth__tag"><ShieldCheck :size="15" /> Super Admin</span>
        <h1>Platform control,<br><span>in one place.</span></h1>
        <p>Manage client companies, plans, invoices and HitPay payments for RWorkCentral.</p>
      </div>
      <small>Authorized personnel only. Sign-ins are recorded.</small>
    </aside>

    <main class="sa-auth__main">
      <div class="sa-auth__top"><SaasThemeToggle /></div>

      <form class="rw-card sa-auth__card" novalidate @submit.prevent="submit">
        <span class="sa-auth__icon"><ShieldCheck :size="24" /></span>
        <h2>Super Admin sign in</h2>
        <p class="sa-auth__sub">This is not the company HR login. <NuxtLink to="/auth/login">Company admin? Log in here</NuxtLink></p>

        <Transition name="rw-fade">
          <div v-if="error" class="sa-auth__error" role="alert"><AlertCircle :size="17" /> {{ error }}</div>
        </Transition>

        <label class="rw-field">
          <span class="rw-label">Email address</span>
          <span class="ico">
            <Mail :size="17" />
            <input v-model="form.email" type="email" class="rw-input" :class="{ 'is-invalid': touched && errors.email }" placeholder="you@rworkcentral.app" autocomplete="username">
          </span>
          <span v-if="touched && errors.email" class="rw-error">{{ errors.email }}</span>
        </label>

        <label class="rw-field">
          <span class="sa-auth__row"><span class="rw-label">Password</span><NuxtLink to="/super-admin/forgot-password" class="sa-auth__link">Forgot password?</NuxtLink></span>
          <span class="ico">
            <Lock :size="17" />
            <input v-model="form.password" :type="showPassword ? 'text' : 'password'" class="rw-input pw" :class="{ 'is-invalid': touched && errors.password }" placeholder="Your password" autocomplete="current-password">
            <button type="button" class="rw-icon-btn eye" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
              <EyeOff v-if="showPassword" :size="18" /><Eye v-else :size="18" />
            </button>
          </span>
          <span v-if="touched && errors.password" class="rw-error">{{ errors.password }}</span>
        </label>

        <label class="sa-auth__remember"><input v-model="form.remember" type="checkbox"> Keep me signed in on this device</label>

        <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" :disabled="loading">
          <span v-if="loading" class="spin" /> {{ loading ? 'Signing in…' : 'Sign in' }} <ArrowRight v-if="!loading" :size="18" />
        </button>

        <div class="sa-auth__sample">
          <b>Sample account (until the backend is ready)</b>
          <span>{{ SAMPLE_SUPER_ADMIN.email }} · {{ SAMPLE_SUPER_ADMIN.password }}</span>
          <button type="button" class="rw-btn rw-btn--ghost rw-btn--sm" @click="fillSample">Fill in</button>
        </div>
      </form>
    </main>
  </div>
</template>

<style scoped>
.sa-auth { display: grid; grid-template-columns: minmax(380px, 46%) 1fr; min-height: 100vh; }
.sa-auth__brand {
  position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 40px;
  overflow: hidden; padding: 48px clamp(32px, 5vw, 72px);
  background: linear-gradient(160deg, #0b3f8f 0%, #062f6c 45%, #041f4c 100%); color: #fff;
}
.sa-auth__brand::after { content: ''; position: absolute; right: -180px; bottom: -180px; width: 520px; height: 520px; border-radius: 50%; background: radial-gradient(circle, rgba(50, 124, 255, .4), transparent 65%); }
.sa-auth__brand img { width: 160px; height: 50px; object-fit: contain; object-position: left; }
.sa-auth__copy { position: relative; z-index: 1; }
.sa-auth__tag { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border: 1px solid rgba(255, 255, 255, .2); border-radius: 999px; background: rgba(255, 255, 255, .06); color: #b9d3ff; font-size: 13px; font-weight: 700; }
.sa-auth__copy h1 { margin: 18px 0 14px; font-size: clamp(32px, 4vw, 48px); font-weight: 800; line-height: 1.1; letter-spacing: -1px; }
.sa-auth__copy h1 span { color: #8fb8ff; }
.sa-auth__copy p { max-width: 420px; margin: 0; color: #c9d8ee; font-size: 16px; line-height: 1.7; }
.sa-auth__brand small { position: relative; z-index: 1; color: #8eacd0; font-size: 13px; }

.sa-auth__main { position: relative; display: grid; place-items: center; padding: 40px 20px; }
.sa-auth__top { position: absolute; top: 18px; right: 18px; }
.sa-auth__card { display: flex; flex-direction: column; gap: 16px; width: min(440px, 100%); padding: 32px; animation: rise .5s cubic-bezier(.16, 1, .3, 1); }
.sa-auth__icon { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 14px; background: var(--primary-soft); color: var(--primary); }
.sa-auth__card h2 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -.4px; }
.sa-auth__sub { margin: -8px 0 4px; color: var(--text-secondary); font-size: 14px; }
.sa-auth__sub a, .sa-auth__link { color: var(--primary); font-weight: 600; }
.sa-auth__link { font-size: 13px; }
.sa-auth__row { display: flex; align-items: center; justify-content: space-between; }
.sa-auth__error { display: flex; align-items: center; gap: 8px; padding: 11px 13px; border-radius: 10px; background: var(--red-soft); color: var(--red); font-size: 14px; font-weight: 600; }
.ico { position: relative; display: block; }
.ico > svg { position: absolute; top: 50%; left: 13px; color: var(--text-muted); transform: translateY(-50%); pointer-events: none; }
.ico .rw-input { padding-left: 40px; }
.ico .rw-input.pw { padding-right: 46px; }
.eye { position: absolute; top: 2px; right: 2px; }
.sa-auth__remember { display: flex; align-items: center; gap: 9px; color: var(--text-secondary); font-size: 14px; cursor: pointer; }
.sa-auth__remember input { width: 17px; height: 17px; accent-color: var(--primary); }
.sa-auth__sample { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 12px 14px; border: 1px dashed color-mix(in srgb, var(--orange) 55%, var(--border)); border-radius: 12px; background: var(--orange-soft); font-size: 13px; }
.sa-auth__sample b { width: 100%; color: var(--text-primary); }
.sa-auth__sample span { color: var(--text-secondary); overflow-wrap: anywhere; }
.sa-auth__sample .rw-btn { margin-left: auto; }
.spin { width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff; border-radius: 50%; animation: s .7s linear infinite; }
@keyframes s { to { transform: rotate(360deg); } }
@keyframes rise { from { opacity: 0; transform: translateY(16px); } }

@media (max-width: 900px) {
  .sa-auth { grid-template-columns: 1fr; }
  .sa-auth__brand { gap: 22px; padding: 28px 22px 30px; }
  .sa-auth__copy h1 { margin: 14px 0 8px; font-size: 30px; }
  .sa-auth__brand small { display: none; }
  .sa-auth__main { padding: 24px 16px 40px; }
  .sa-auth__top { top: -64px; right: 14px; }
  .sa-auth__top :deep(.rw-icon-btn) { color: #fff; }
}
@media (max-width: 480px) {
  .sa-auth__card { padding: 22px 18px; }
  .sa-auth__copy p { font-size: 15px; }
}
</style>
