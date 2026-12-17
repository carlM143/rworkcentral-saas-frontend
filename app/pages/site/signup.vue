<!--
  Website › Fill up registration (step 2 of the subscription flow)
  Choose a plan → Register → Pay via HitPay → Account activated → Log in
  No free trial: the account opens once the first payment is confirmed.
  Frontend only for now (sample data).
-->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-vue-next'
import { limitText, peso, useSaasData, effectivePrice, isDiscountActive } from '~/composables/saas/useSaasData'
import { useSignupFlow } from '~/composables/saas/useSignupFlow'

definePageMeta({ layout: 'website' })

const route = useRoute()
const router = useRouter()
const flow = useSignupFlow()
const { state } = useSaasData()
const plans = state.plans.filter(p => p.active)

const form = reactive({
  company: '',
  name: '',
  email: '',
  phone: '',
  size: '',
  plan: plans.some(p => p.id === route.query.plan) ? String(route.query.plan) : (plans.find(p => p.popular)?.id ?? plans[0]!.id),
  password: '',
  confirm: '',
  agree: false,
})
const showPassword = ref(false)
const touched = ref(false)
const submitting = ref(false)

const sizes = ['1–10', '11–25', '26–50', '51–100', '101–300', '300+']

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.company.trim().length < 2) e.company = 'Enter your company name.'
  if (form.name.trim().length < 2) e.name = 'Enter your full name.'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid work email.'
  if (form.phone && !/^[0-9+\s-]{10,16}$/.test(form.phone)) e.phone = 'Enter a valid mobile number.'
  if (!form.size) e.size = 'Choose your company size.'
  if (form.password.length < 8) e.password = 'Use at least 8 characters.'
  if (form.confirm !== form.password) e.confirm = 'Passwords do not match.'
  if (!form.agree) e.agree = 'Please accept the terms to continue.'
  return e
})
const show = (key: string) => touched.value && errors.value[key]

const chosenPlan = computed(() => plans.find(p => p.id === form.plan))

const submit = async () => {
  touched.value = true
  if (Object.keys(errors.value).length) return
  submitting.value = true
  // Later: POST /api/saas/register → Laravel saves the company as "pending",
  // creates the first invoice and the HitPay payment request, and returns its URL.
  await new Promise(r => setTimeout(r, 900)) // sample only
  const ref = flow.start({
    company: form.company.trim(),
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    size: form.size,
    planId: form.plan,
  })
  submitting.value = false
  await router.push({ path: '/site/checkout', query: { ref } })
}

const perks = [
  'Every module in your chosen plan',
  'Pay monthly with GCash, Maya, QR Ph or card',
  'No long-term contract',
  'Your data stays private to your company',
]
</script>

<template>
  <section class="signup">
    <div class="rw-container signup__grid">
      <!-- LEFT: benefits -->
      <aside class="signup__aside">
        <h1>Get started with RWorkCentral</h1>
        <p>Set up RWorkCentral for your company in minutes.</p>
        <ul>
          <li v-for="p in perks" :key="p"><CheckCircle2 :size="19" /> {{ p }}</li>
        </ul>
        <div class="signup__secure"><ShieldCheck :size="18" /> Secure sign-up. Your account opens as soon as your first payment goes through.</div>
      </aside>

      <!-- RIGHT: form / success -->
      <div class="rw-card signup__card">
        <Transition name="rw-fade" mode="out-in">
          <form key="form" class="form" novalidate @submit.prevent="submit">
            <h2>Fill up registration</h2>
            <p class="form__sub">Selected plan: <b>{{ chosenPlan?.name }}</b> · {{ peso(effectivePrice(chosenPlan)) }}/month<template v-if="isDiscountActive(chosenPlan)"> ({{ chosenPlan!.discount!.percent }}% off)</template>. You pay on the next step.</p>

            <div class="form__grid">
              <label class="rw-field form__wide">
                <span class="rw-label">Company name <b>*</b></span>
                <input v-model="form.company" class="rw-input" :class="{ 'is-invalid': show('company') }" placeholder="e.g. Davao Fresh Foods Inc." autocomplete="organization">
                <span v-if="show('company')" class="rw-error">{{ errors.company }}</span>
              </label>

              <label class="rw-field">
                <span class="rw-label">Your full name <b>*</b></span>
                <input v-model="form.name" class="rw-input" :class="{ 'is-invalid': show('name') }" placeholder="Juan Dela Cruz" autocomplete="name">
                <span v-if="show('name')" class="rw-error">{{ errors.name }}</span>
              </label>

              <label class="rw-field">
                <span class="rw-label">Work email <b>*</b></span>
                <input v-model="form.email" type="email" class="rw-input" :class="{ 'is-invalid': show('email') }" placeholder="you@company.com" autocomplete="email">
                <span v-if="show('email')" class="rw-error">{{ errors.email }}</span>
              </label>

              <label class="rw-field">
                <span class="rw-label">Mobile number</span>
                <input v-model="form.phone" type="tel" class="rw-input" :class="{ 'is-invalid': show('phone') }" placeholder="09XX XXX XXXX" autocomplete="tel">
                <span v-if="show('phone')" class="rw-error">{{ errors.phone }}</span>
              </label>

              <label class="rw-field">
                <span class="rw-label">Number of employees <b>*</b></span>
                <select v-model="form.size" class="rw-select" :class="{ 'is-invalid': show('size') }">
                  <option value="" disabled>Select</option>
                  <option v-for="s in sizes" :key="s" :value="s">{{ s }}</option>
                </select>
                <span v-if="show('size')" class="rw-error">{{ errors.size }}</span>
              </label>
            </div>

            <fieldset class="plans">
              <legend class="rw-label">Selected plan</legend>
              <label v-for="p in plans" :key="p.id" class="plan-opt" :class="{ on: form.plan === p.id }">
                <input v-model="form.plan" type="radio" name="plan" :value="p.id">
                <span class="plan-opt__name">{{ p.name }}<em v-if="p.popular">Popular</em></span>
                <span class="plan-opt__price">{{ peso(effectivePrice(p)) }}<small>/month</small></span>
                <span v-if="isDiscountActive(p)" class="plan-opt__off"><s>{{ peso(p.price) }}</s> {{ p.discount!.percent }}% off</span>
                <span class="plan-opt__limit">{{ limitText(p.maxEmployees) }}</span>
              </label>
            </fieldset>

            <div class="form__grid">
              <label class="rw-field">
                <span class="rw-label">Password <b>*</b></span>
                <span class="pw">
                  <input v-model="form.password" :type="showPassword ? 'text' : 'password'" class="rw-input" :class="{ 'is-invalid': show('password') }" placeholder="At least 8 characters" autocomplete="new-password">
                  <button type="button" class="rw-icon-btn" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
                    <EyeOff v-if="showPassword" :size="18" /><Eye v-else :size="18" />
                  </button>
                </span>
                <span v-if="show('password')" class="rw-error">{{ errors.password }}</span>
              </label>
              <label class="rw-field">
                <span class="rw-label">Confirm password <b>*</b></span>
                <input v-model="form.confirm" :type="showPassword ? 'text' : 'password'" class="rw-input" :class="{ 'is-invalid': show('confirm') }" placeholder="Repeat password" autocomplete="new-password">
                <span v-if="show('confirm')" class="rw-error">{{ errors.confirm }}</span>
              </label>
            </div>

            <label class="agree">
              <input v-model="form.agree" type="checkbox">
              <span>I agree to the Terms of Service and Privacy Policy.</span>
            </label>
            <span v-if="show('agree')" class="rw-error">{{ errors.agree }}</span>

            <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" :disabled="submitting">
              <span v-if="submitting" class="spin" /> {{ submitting ? 'Saving your registration…' : 'Register & Proceed to Payment' }} <ArrowRight v-if="!submitting" :size="18" />
            </button>
            <p class="form__login">Already have an account? <NuxtLink to="/auth/login">Log in</NuxtLink></p>
          </form>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.plan-opt__off { color: #f97316; font-size: 11px; font-weight: 700; }
.plan-opt__off s { margin-right: 3px; color: var(--text-muted); font-weight: 500; }
.signup { padding: 48px 0 88px; }
.signup__grid { display: grid; grid-template-columns: .9fr 1.1fr; gap: 40px; align-items: start; }
.signup__aside { position: sticky; top: 96px; overflow: hidden; padding: 32px; border-radius: 20px; background: linear-gradient(160deg, #0b3f8f 0%, #062f6c 55%, #041f4c 100%); color: #fff; box-shadow: 0 24px 50px rgba(4, 31, 76, .3); }
.signup__aside::after { content: ''; position: absolute; top: -120px; right: -120px; width: 300px; height: 300px; border-radius: 50%; background: radial-gradient(circle, rgba(50, 124, 255, .45), transparent 65%); pointer-events: none; }
.signup__aside h1 { margin: 0; font-size: clamp(28px, 3.6vw, 40px); font-weight: 800; line-height: 1.15; letter-spacing: -.8px; }
.signup__aside > p { margin: 12px 0 24px; color: #c9d8ee; font-size: 17px; }
.signup__aside ul { position: relative; z-index: 1; display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.signup__aside li { display: flex; align-items: center; gap: 10px; font-size: 15px; }
.signup__aside li svg { flex-shrink: 0; color: #5fd39b; }
.signup__secure { display: flex; align-items: center; gap: 8px; margin-top: 26px; padding-top: 18px; border-top: 1px solid rgba(255, 255, 255, .14); color: #c9d8ee; font-size: 14px; }
.signup__secure svg { flex-shrink: 0; color: #5fd39b; }

.signup__card { padding: 28px; }
.form { display: flex; flex-direction: column; gap: 18px; }
.form h2, .success h2 { margin: 0; font-size: 22px; font-weight: 800; }
.form__sub { margin: -10px 0 0; color: var(--text-secondary); font-size: 14px; }
.form__sub b { color: var(--primary); }
.form__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form__wide { grid-column: 1 / -1; }

.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0; padding: 0; border: 0; }
.plans legend { margin-bottom: 8px; padding: 0; }
.plan-opt { position: relative; display: flex; flex-direction: column; gap: 2px; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card-soft); cursor: pointer; transition: border-color .18s, box-shadow .18s, background .18s; }
.plan-opt input { position: absolute; opacity: 0; pointer-events: none; }
.plan-opt.on { border-color: var(--primary); background: var(--primary-soft); box-shadow: 0 0 0 3px rgba(36, 107, 253, .12); }
.plan-opt:focus-within { box-shadow: 0 0 0 3px rgba(36, 107, 253, .25); }
.plan-opt__name { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 700; }
.plan-opt__name em { padding: 1px 7px; border-radius: 999px; background: var(--primary); color: #fff; font-size: 11px; font-style: normal; }
.plan-opt__price { font-size: 15px; font-weight: 700; }
.plan-opt__price small { margin-left: 3px; color: var(--text-muted); font-size: 12px; font-weight: 500; }
.plan-opt__limit { color: var(--text-secondary); font-size: 12px; }

.pw { position: relative; display: block; }
.pw .rw-input { padding-right: 46px; }
.pw .rw-icon-btn { position: absolute; top: 2px; right: 2px; }
.agree { display: flex; align-items: flex-start; gap: 10px; color: var(--text-secondary); font-size: 14px; cursor: pointer; }
.agree input { width: 18px; height: 18px; margin-top: 1px; accent-color: var(--primary); }
.form__login { margin: 0; color: var(--text-secondary); font-size: 14px; text-align: center; }
.form__login a { color: var(--primary); font-weight: 600; }
.spin { width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff; border-radius: 50%; animation: s .7s linear infinite; }
@keyframes s { to { transform: rotate(360deg); } }

.success { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 24px 6px; text-align: center; }
.success__icon { display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: var(--green-soft); color: var(--green); animation: pop .5s cubic-bezier(.34, 1.56, .64, 1); }
.success p { max-width: 420px; margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }
.success small { color: var(--text-muted); font-size: 12px; }
@keyframes pop { from { transform: scale(.4); opacity: 0; } }

@media (max-width: 960px) {
  .signup__grid { grid-template-columns: 1fr; gap: 20px; }
  .signup__aside { position: relative; top: 0; padding: 24px; }
}
@media (max-width: 600px) {
  .signup { padding: 20px 0 64px; }
  .signup__card { padding: 20px; }
  .form__grid, .plans { grid-template-columns: 1fr; }
}
</style>
