<script setup lang="ts">
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Users,
  WalletCards,
} from 'lucide-vue-next'

definePageMeta({
  layout: 'auth',
})

const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()
const auth = useAuth()

const queryValue = (key: string) => {
  const value = route.query[key]
  return (Array.isArray(value) ? value[0] : value)?.toString().trim() ?? ''
}

// The invite email link: ?tenant=TEN-0001&email=...&token=...
const tenant = queryValue('tenant')
const email = queryValue('email')
const token = queryValue('token')
const linkIsValid = Boolean(tenant && email && token)

const password = ref('')
const passwordConfirmation = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref('')
const done = ref(false)
const fieldErrors = reactive<{ password?: string, confirmation?: string }>({})

// Password rules of this company (public /system-status with its X-Tenant).
// Falls back to the default rules.
const passwordHints = ref<string[]>([
  'At least 8 characters, with upper and lower case letters and a number.',
])

// Start clean: no stale sign-in, company header or token.
onMounted(async () => {
  auth.clearSession()

  if (!linkIsValid) return

  try {
    const response = await $api<{ data?: { password?: { hints?: string[] } } }>('/system-status', {
      headers: { 'X-Tenant': tenant },
    })
    const hints = response.data?.password?.hints
    if (hints?.length) passwordHints.value = [`${hints.join(', ')}.`]
  } catch {
    // Keep the default hint.
  }
})

// Left panel
const features = [
  { icon: Clock3, title: 'Timekeeping & attendance', text: 'Biometric logs, QR time-in, corrections and schedules.' },
  { icon: WalletCards, title: 'Payroll & contributions', text: 'Payroll runs with SSS, PhilHealth, Pag-IBIG and BIR.' },
  { icon: CheckCircle2, title: 'Approvals in one place', text: 'Leave, overtime, OB, WFH and trip tickets.' },
]
const bars = [62, 78, 70, 88, 82, 48, 36]
const year = new Date().getFullYear()

const handleSubmit = async () => {
  if (isSubmitting.value) return
  errorMessage.value = ''
  fieldErrors.password = undefined
  fieldErrors.confirmation = undefined

  if (password.value.length < 8) {
    fieldErrors.password = 'Password must be at least 8 characters.'
    return
  }

  if (password.value !== passwordConfirmation.value) {
    fieldErrors.confirmation = 'The password confirmation does not match.'
    return
  }

  isSubmitting.value = true

  try {
    auth.clearSession()

    await $api('/password/set', {
      method: 'POST',
      body: {
        tenant,
        email,
        token,
        password: password.value,
        password_confirmation: passwordConfirmation.value,
      },
    })

    done.value = true
    setTimeout(() => router.push('/auth/login'), 2500)
  } catch (error: unknown) {
    const apiError = error as {
      data?: {
        message?: string
        errors?: Record<string, string[]>
      }
    }

    if (apiError.data?.errors?.password?.[0]) {
      fieldErrors.password = apiError.data.errors.password[0]
    } else {
      const validationMessage = apiError.data?.errors
        ? Object.values(apiError.data.errors)[0]?.[0]
        : undefined

      errorMessage.value =
        validationMessage
        ?? apiError.data?.message
        ?? 'Unable to set your password. Please try again.'
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="admin-login">
    <!-- =====================================================
         BRAND PANEL
    ====================================================== -->
    <aside class="brand-panel" aria-label="About the admin portal">
      <!-- background: grid lines, moving lights, rings -->
      <div class="brand-bg" aria-hidden="true">
        <div class="brand-grid" />
        <span class="brand-orb orb-a" />
        <span class="brand-orb orb-b" />
        <span class="brand-ring ring-a" />
        <span class="brand-ring ring-b" />
      </div>

      <!-- LOGO + PORTAL LABEL -->
      <div class="brand-top">
        <img src="/logo-white.png" alt="RWorkCentral" class="brand-logo" width="170" height="48">
        <span class="portal-pill"><span class="portal-dot" aria-hidden="true" />Administrator Portal — Admin</span>
      </div>

      <!-- MESSAGE + PREVIEW -->
      <div class="brand-body">
        <div class="brand-message">
          <p class="eyebrow">HUMAN RESOURCE INFORMATION SYSTEM</p>
          <h2>Manage your workforce<br><span>from one central place.</span></h2>
          <p class="brand-description">
            Employees, timekeeping, payroll, approvals and reports for every company and department, in one secure workspace.
          </p>
        </div>

        <!-- Product preview (decorative) -->
        <div class="preview" aria-hidden="true">
          <div class="preview-card">
            <div class="preview-bar"><i /><i /><i /><span>rworkcentral / admin</span></div>
            <div class="preview-kpis">
              <div><small><Users :size="12" /> Employees</small><b>128</b><em class="up">+6 this month</em></div>
              <div><small><Clock3 :size="12" /> Present today</small><b>117</b><em>91% attendance</em></div>
              <div><small><WalletCards :size="12" /> Next payroll</small><b>Dec 15</b><em>Cutoff 2</em></div>
            </div>
            <div class="preview-chart">
              <small><BarChart3 :size="12" /> Attendance this week</small>
              <div class="bars">
                <span v-for="(h, i) in bars" :key="i" :style="{ height: `${h}%`, animationDelay: `${i * 80}ms` }" />
              </div>
            </div>
          </div>
          <div class="float-chip chip-a"><CheckCircle2 :size="14" /> Leave approved</div>
          <div class="float-chip chip-b"><ShieldCheck :size="14" /> Payslips sent</div>
        </div>

        <!-- FEATURES -->
        <div class="brand-features">
          <div v-for="feature in features" :key="feature.title" class="brand-feature">
            <span class="feature-icon"><component :is="feature.icon" :size="19" /></span>
            <div>
              <h3>{{ feature.title }}</h3>
              <p>{{ feature.text }}</p>
            </div>
          </div>
        </div>
      </div>

      <p class="brand-footer">© {{ year }} RWorkCentral Inc. · Secure administration</p>
    </aside>

    <!-- =====================================================
         LOGIN PANEL
    ====================================================== -->
    <main class="login-main">
      <section class="login-card" aria-labelledby="admin-login-title">
        <div class="welcome-icon" aria-hidden="true"><ShieldCheck :size="25" /></div>

        <header>
          <p class="card-eyebrow">ACCOUNT SETUP</p>
          <h1 id="admin-login-title">Set your password</h1>
          <p class="login-description">Choose a password to finish setting up your RWorkCentral account.</p>
        </header>

        <!-- INVALID LINK -->
        <template v-if="!linkIsValid">
          <p class="login-feedback error" role="alert">This link is invalid or has expired.</p>
          <NuxtLink to="/auth/login" class="sign-in-button" style="text-decoration: none; margin-top: 20px;">
            <span>Go to sign in</span>
            <ArrowRight :size="19" aria-hidden="true" />
          </NuxtLink>
        </template>

        <!-- DONE -->
        <template v-else-if="done">
          <p class="login-feedback" role="status">Password set. You can now sign in.</p>
          <NuxtLink to="/auth/login" class="sign-in-button" style="text-decoration: none; margin-top: 20px;">
            <span>Go to sign in</span>
            <ArrowRight :size="19" aria-hidden="true" />
          </NuxtLink>
        </template>

        <template v-else>
          <p v-if="errorMessage" class="login-feedback error" role="alert">
            {{ errorMessage }}
          </p>

          <form class="login-form" :aria-busy="isSubmitting" @submit.prevent="handleSubmit">
            <div class="field-group">
              <label for="set-company">Company code</label>
              <div class="input-wrap">
                <ShieldCheck :size="19" class="field-icon" aria-hidden="true" />
                <input id="set-company" :value="tenant" type="text" readonly>
              </div>
            </div>

            <div class="field-group">
              <label for="set-email">Email address</label>
              <div class="input-wrap">
                <Mail :size="19" class="field-icon" aria-hidden="true" />
                <input id="set-email" :value="email" type="email" readonly>
              </div>
            </div>

            <div class="field-group">
              <label for="set-password">New password</label>
              <div class="input-wrap">
                <LockKeyhole :size="19" class="field-icon" aria-hidden="true" />
                <input
                  id="set-password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  placeholder="At least 8 characters"
                >
                <button
                  type="button"
                  class="password-eye"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  :aria-pressed="showPassword"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" :size="19" />
                  <Eye v-else :size="19" />
                </button>
              </div>
              <p class="login-description" style="margin: 8px 0 0; font-size: 12px;">{{ passwordHints.join(' ') }}</p>
              <p v-if="fieldErrors.password" class="login-feedback error" role="alert" style="margin-top: 8px;">
                {{ fieldErrors.password }}
              </p>
            </div>

            <div class="field-group">
              <label for="set-password-confirm">Confirm password</label>
              <div class="input-wrap">
                <LockKeyhole :size="19" class="field-icon" aria-hidden="true" />
                <input
                  id="set-password-confirm"
                  v-model="passwordConfirmation"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  placeholder="Repeat your password"
                >
              </div>
              <p v-if="fieldErrors.confirmation" class="login-feedback error" role="alert" style="margin-top: 8px;">
                {{ fieldErrors.confirmation }}
              </p>
            </div>

            <button type="submit" class="sign-in-button" :disabled="isSubmitting">
              <span>{{ isSubmitting ? 'Saving…' : 'Set password' }}</span>
              <ArrowRight v-if="!isSubmitting" :size="19" aria-hidden="true" />
              <span v-else class="loading-ring" aria-hidden="true" />
            </button>
          </form>
        </template>

        <div class="login-note">
          <span class="note-icon" aria-hidden="true"><LockKeyhole :size="14" /></span>
          <p>This portal is intended for authorized<br>RWorkCentral users only.</p>
        </div>
      </section>


      <footer class="login-footer">
        © {{ year }} RWorkCentral Inc.<span>Administrator portal</span>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.admin-login {
  --login-bg: #f3f6fc;
  --login-card: #fff;
  --login-text: #17243b;
  --login-muted: #6b778c;
  --login-border: #e3e9f3;
  --login-input: #f8faff;
  --login-soft: #edf4ff;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr);
  min-height: 100dvh;
  background: var(--login-bg);
  color: var(--login-text);
}
:global(html.dark) .admin-login {
  --login-bg: #0d1421;
  --login-card: #141d2c;
  --login-text: #f1f5f9;
  --login-muted: #acb9cc;
  --login-border: #2b3a50;
  --login-input: #192334;
  --login-soft: #1a2d4c;
}
.admin-login *, .admin-login *::before, .admin-login *::after { box-sizing: border-box; }

/* =========================
   BRAND SIDE
========================= */
.brand-panel {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 36px;
  min-width: 0;
  padding: clamp(28px, 3.6vw, 56px);
  overflow: hidden;
  color: #fff;
  background: radial-gradient(ellipse at 100% 0%, #2872d469, transparent 60%), linear-gradient(145deg, #073e83, #062a61 55%, #041e48);
}
.brand-bg { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
.brand-grid {
  position: absolute; inset: -1px;
  background-image: linear-gradient(rgba(255, 255, 255, .05) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, .05) 1px, transparent 1px);
  background-size: 52px 52px;
  -webkit-mask-image: radial-gradient(ellipse 80% 70% at 60% 45%, #000 25%, transparent 80%);
  mask-image: radial-gradient(ellipse 80% 70% at 60% 45%, #000 25%, transparent 80%);
}
.brand-orb { position: absolute; border-radius: 50%; filter: blur(70px); }
.orb-a { top: -160px; right: -120px; width: 480px; height: 480px; background: radial-gradient(circle, #327cff, transparent 65%); opacity: .5; animation: orb-float 20s ease-in-out infinite; }
.orb-b { bottom: -200px; left: -160px; width: 440px; height: 440px; background: radial-gradient(circle, #7c4dff, transparent 65%); opacity: .3; animation: orb-float 26s ease-in-out infinite reverse; }
.brand-ring { position: absolute; border: 1px solid #ffffff0d; border-radius: 50%; }
.ring-a { width: 560px; height: 560px; right: -260px; bottom: -340px; }
.ring-b { width: 760px; height: 760px; right: -360px; bottom: -440px; }
@keyframes orb-float { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-60px, 50px); } }

.brand-top { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
.brand-logo { display: block; width: 170px; max-width: 100%; height: 48px; object-fit: contain; object-position: left center; }
.portal-pill { display: inline-flex; align-items: center; gap: 8px; padding: 8px 13px; border: 1px solid #ffffff24; border-radius: 30px; background: #ffffff0a; color: #e1edff; font-size: 11px; font-weight: 600; white-space: nowrap; }
.portal-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 0 3px rgba(74, 222, 128, .18); }

.brand-body { display: grid; gap: 34px; }
.eyebrow { margin: 0 0 16px; color: #b4cdf0; font-size: 11px; font-weight: 600; letter-spacing: 1.8px; }
.brand-message h2 { margin: 0; font-size: clamp(32px, 3.4vw, 52px); font-weight: 700; line-height: 1.12; letter-spacing: -1.6px; }
.brand-message h2 span { color: #a9cdfd; }
.brand-description { max-width: 520px; margin: 18px 0 0; color: #bed1eb; font-size: 15px; line-height: 1.8; }

/* product preview */
.preview { position: relative; max-width: 560px; padding: 10px 0 16px; }
.preview-card { padding: 14px; border: 1px solid #ffffff1f; border-radius: 16px; background: linear-gradient(160deg, #ffffff17, #ffffff08); box-shadow: 0 24px 60px #0000004d; backdrop-filter: blur(6px); transform: perspective(1200px) rotateY(-6deg) rotateX(3deg); }
.preview-bar { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; }
.preview-bar i { width: 9px; height: 9px; border-radius: 50%; background: #ff6b6b; }
.preview-bar i:nth-child(2) { background: #fbbf24; }
.preview-bar i:nth-child(3) { background: #34d399; }
.preview-bar span { margin-left: 8px; color: #a7bedc; font-size: 11px; }
.preview-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.preview-kpis div { padding: 10px 12px; border: 1px solid #ffffff14; border-radius: 10px; background: #ffffff0d; }
.preview-kpis small { display: flex; align-items: center; gap: 5px; color: #a7bedc; font-size: 10.5px; }
.preview-kpis b { display: block; margin-top: 4px; font-size: 20px; }
.preview-kpis em { color: #a7bedc; font-size: 10.5px; font-style: normal; }
.preview-kpis em.up { color: #6ee7a8; }
.preview-chart { margin-top: 8px; padding: 10px 12px; border: 1px solid #ffffff14; border-radius: 10px; background: #ffffff0d; }
.preview-chart small { display: flex; align-items: center; gap: 5px; color: #a7bedc; font-size: 10.5px; }
.bars { display: flex; align-items: flex-end; gap: 8px; height: 70px; margin-top: 8px; }
.bars span { flex: 1; border-radius: 6px 6px 3px 3px; background: linear-gradient(180deg, #5b9bff, #2d6fea); transform-origin: bottom; animation: bar-grow .8s cubic-bezier(.2, .8, .2, 1) both; }
.bars span:nth-last-child(-n+2) { background: linear-gradient(180deg, #a9cdfd88, #5b9bff66); }
@keyframes bar-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.float-chip { position: absolute; display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 10px; background: #fff; color: #17243b; font-size: 12px; font-weight: 600; box-shadow: 0 12px 30px #00000040; animation: chip-float 6s ease-in-out infinite; }
.float-chip svg { color: #16a663; }
.chip-a { top: -6px; right: -10px; }
.chip-b { bottom: -2px; left: -14px; animation-delay: 1.5s; }
.chip-b svg { color: #246bfd; }
@keyframes chip-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

.brand-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.brand-feature { display: flex; align-items: flex-start; gap: 12px; padding: 14px; border: 1px solid #ffffff14; border-radius: 14px; background: #ffffff0a; }
.feature-icon { display: grid; flex-shrink: 0; place-items: center; width: 40px; height: 40px; border: 1px solid #ffffff18; border-radius: 11px; background: #ffffff0b; color: #c1dcff; }
.brand-feature h3 { margin: 0 0 4px; font-size: 13px; font-weight: 600; }
.brand-feature p { margin: 0; color: #aac1df; font-size: 12px; line-height: 1.6; }
.brand-footer { margin: 0; color: #a7bedc; font-size: 12px; }

/* =========================
   LOGIN SIDE
========================= */
.login-main { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; min-width: 0; padding: 48px 28px; }
.login-card { width: 100%; max-width: 440px; padding: 38px; border: 1px solid var(--login-border); border-radius: 22px; background: var(--login-card); box-shadow: 0 12px 48px #15315b0d; }
.welcome-icon { display: grid; place-items: center; width: 52px; height: 52px; margin-bottom: 24px; border-radius: 15px; background: var(--login-soft); color: #246bfd; }
.card-eyebrow { margin: 0 0 9px; color: #3973cc; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; }
h1 { margin: 0; font-size: 30px; font-weight: 700; line-height: 1.25; letter-spacing: -1px; }
.login-description { margin: 10px 0 0; color: var(--login-muted); font-size: 14px; line-height: 1.7; }
.login-form { display: grid; gap: 20px; margin-top: 30px; }
.field-group { min-width: 0; }
label { display: block; margin-bottom: 9px; font-size: 13px; font-weight: 500; }
.input-wrap { display: flex; align-items: center; min-width: 0; min-height: 52px; border: 1px solid var(--login-border); border-radius: 11px; background: var(--login-input); transition: border-color .15s, box-shadow .15s; }
.input-wrap:focus-within { border-color: #6d9df6; box-shadow: 0 0 0 3px #246bfd1f; }
.field-icon { flex-shrink: 0; margin-left: 15px; color: #8b9bb1; }
.input-wrap input { width: 100%; min-width: 0; height: 50px; padding: 12px; border: 0; border-radius: inherit; outline: 0; background: transparent; color: var(--login-text); font: inherit; font-size: 15px; box-shadow: none; }
.input-wrap input::placeholder { color: #8a98ad; font-size: 14px; }
.password-label { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 9px; }
.password-label label { margin-bottom: 0; }
.help-button { min-height: 32px; padding: 0; border: 0; background: transparent; color: #3973cc; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.password-eye { display: grid; flex-shrink: 0; place-items: center; width: 44px; height: 46px; margin-right: 3px; border: 0; border-radius: 9px; background: transparent; color: var(--login-muted); cursor: pointer; }
.password-eye:hover { background: var(--login-soft); color: #246bfd; }
.options-row { display: flex; align-items: center; margin-top: -4px; }
.remember-label { display: inline-flex; align-items: center; gap: 8px; margin: 0; color: var(--login-muted); font-size: 13px; cursor: pointer; user-select: none; }
.remember-label input { width: 16px; height: 16px; accent-color: #246bfd; cursor: pointer; }
.sign-in-button { display: flex; align-items: center; justify-content: center; gap: 11px; min-height: 52px; margin-top: 4px; padding: 14px 16px; border: 0; border-radius: 11px; background: linear-gradient(105deg, #246bfd, #1b5be1); color: #fff; font: inherit; font-size: 15px; font-weight: 600; box-shadow: 0 8px 18px #246bfd33; cursor: pointer; }
.sign-in-button:hover { filter: brightness(1.06); }
.sign-in-button:disabled { opacity: .7; cursor: wait; }
.admin-login button:focus-visible { outline: 2px solid #4e8fff; outline-offset: 3px; }
.loading-ring { width: 17px; height: 17px; border: 2px solid #ffffff66; border-top-color: #fff; border-radius: 50%; animation: login-spin .7s linear infinite; }
@keyframes login-spin { to { transform: rotate(360deg); } }
.login-note { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--login-border); }
.note-icon { display: grid; flex-shrink: 0; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--login-soft); color: #3973cc; }
.login-note p { margin: 0; color: var(--login-muted); font-size: 12px; line-height: 1.7; }
.login-feedback { margin: 16px 0 0; padding: 12px; border-radius: 9px; background: var(--login-soft); color: var(--login-text); font-size: 13px; line-height: 1.7; overflow-wrap: anywhere; }
.login-form .login-feedback { margin: 0; }
.login-feedback.error { background: #fff0f0; color: #b42318; }
.login-footer { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px 14px; color: var(--login-muted); font-size: 11px; text-align: center; }
.login-footer span { padding-left: 14px; border-left: 1px solid var(--login-border); }

/* =========================
   RESPONSIVE
========================= */
/* Narrower screens: feature cards show the title only */
@media (max-width: 1280px) {
  .brand-feature { align-items: center; padding: 10px 12px; }
  .brand-feature p { display: none; }
  .brand-feature h3 { margin: 0; font-size: 12.5px; }
}
/* Short screens (laptops): keep the preview, drop the feature cards so nothing is cut */
@media (min-width: 1001px) and (max-height: 940px) {
  .brand-panel { gap: 24px; }
  .brand-body { gap: 26px; }
  .brand-features { display: none; }
  .bars { height: 52px; }
  .brand-panel { padding-top: 30px; padding-bottom: 26px; }
  .eyebrow { margin-bottom: 10px; }
  .brand-message h2 { font-size: clamp(30px, 3vw, 44px); }
  .brand-description { margin-top: 12px; font-size: 14px; }
  .preview { padding: 6px 0 10px; }
  .preview-kpis b { font-size: 18px; }
  .login-main { gap: 16px; padding-top: 24px; padding-bottom: 24px; }
  .login-card { padding: 28px 34px; }
  .welcome-icon { width: 46px; height: 46px; margin-bottom: 16px; }
  .login-form { gap: 16px; margin-top: 22px; }
  .login-note { margin-top: 20px; padding-top: 16px; }
}
@media (max-width: 1000px) {
  .admin-login { display: flex; flex-direction: column; }
  .brand-panel {
    gap: 20px;
    min-height: 185px;
    padding: calc(22px + env(safe-area-inset-top, 0px)) max(24px, env(safe-area-inset-right, 0px)) 48px max(24px, env(safe-area-inset-left, 0px));
    border-radius: 0 0 26px 26px;
  }
  .brand-logo { width: 145px; height: 40px; }
  .portal-pill { padding: 7px 10px; font-size: 10px; }
  .brand-body { gap: 0; }
  .eyebrow, .brand-description, .preview, .brand-features, .brand-footer { display: none; }
  .brand-message h2 { font-size: 25px; line-height: 1.2; letter-spacing: -.6px; }
  .brand-message h2 br { display: none; }
  .brand-message h2 span { margin-left: 5px; }
  .login-main {
    position: relative; z-index: 1; flex: 1; justify-content: flex-start; gap: 22px; margin-top: -24px;
    padding: 0 max(16px, env(safe-area-inset-right, 0px)) calc(24px + env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
  }
  .login-card { max-width: 470px; padding: 26px; }
  .welcome-icon { width: 46px; height: 46px; margin-bottom: 18px; }
  .login-form { gap: 18px; margin-top: 24px; }
  h1 { font-size: 28px; }
  .help-button { min-height: 44px; }
}
@media (max-width: 380px) {
  .brand-panel { padding-left: 20px; padding-right: 20px; }
  .brand-logo { width: 125px; }
  .portal-pill { padding: 6px 8px; font-size: 9px; }
  .brand-message h2 { font-size: 21px; }
  .login-main { padding-left: 12px; padding-right: 12px; }
  .login-card { padding: 22px 19px; border-radius: 18px; }
  h1 { font-size: 26px; }
  .login-footer span { padding-left: 0; border-left: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .brand-orb, .float-chip, .bars span, .loading-ring { animation: none; }
  .input-wrap { transition: none; }
}
</style>