<!--
  Website › Request a demo (2 steps: Company details → Admin details)
  The website does not sell plans directly anymore. Every lead comes in here,
  then the team gives a demo, creates the account and sends the payment link
  from Super Admin (Inquiries → Create tenant → Tenants → Payment).

  SAMPLE (frontend only): saved to Super Admin › Inquiries on this browser.
  Later: POST /api/saas/demo-requests
-->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft, ArrowRight, BarChart3, Building2, CalendarCheck, CheckCircle2, Clock3, CloudUpload,
  RefreshCcw, ShieldCheck, Smartphone, UserRound, Users,
} from 'lucide-vue-next'
import { todayIso, addDays, fmtDate, useSaasData } from '~/composables/saas/useSaasData'
import { useInquiries } from '~/composables/saas/useInquiries'

definePageMeta({ layout: 'website' })

const route = useRoute()
const { state } = useSaasData()
const inquiries = useInquiries()
const plans = state.plans.filter(p => p.active)

const FEATURES = [
  { icon: Users, title: 'Centralized employee records', text: '201 files, documents and employment history in one secure place.' },
  { icon: RefreshCcw, title: 'Automated payroll and attendance', text: 'Accurate pay with PH government contributions and tax computed for you.' },
  { icon: Smartphone, title: 'Employee self-service', text: 'Payslips, leave and requests from any phone.' },
  { icon: ShieldCheck, title: 'Compliance and security', text: 'Role-based access and audit-ready records.' },
  { icon: CloudUpload, title: 'Paperless HR', text: 'Approvals and documents online, no more forms to chase.' },
  { icon: BarChart3, title: 'Reports that matter', text: 'Headcount, attendance and labor cost at a glance.' },
]

const SYSTEMS = ['Excel / spreadsheets', 'Paper / manual', 'Another HR or payroll software', 'Outsourced payroll', 'None yet']
const SIZES = ['1–10', '11–25', '26–50', '51–100', '101–300', '300+']
const TIMES = ['Morning (9 AM–12 NN)', 'Afternoon (1–5 PM)']

const step = ref<1 | 2>(1)
const touched = reactive({ 1: false, 2: false })
const sending = ref(false)
const sent = ref(false)

const company = reactive({ name: '', address: '', role: '', currentSystem: '', size: '', email: '', phone: '', website: '' })
const admin = reactive({
  firstName: '', lastName: '', email: '', mobile: '',
  planId: plans.some(p => p.id === route.query.plan) ? String(route.query.plan) : '',
  demoDate: '', demoTime: '', notes: '',
})

const EMAIL = /^\S+@\S+\.\S+$/
const PHONE = /^[0-9+()\s-]{7,16}$/
const minDate = addDays(todayIso(), 1)

const errors1 = computed(() => {
  const e: Record<string, string> = {}
  if (company.name.trim().length < 2) e.name = 'Enter your company name.'
  if (company.address.trim().length < 3) e.address = 'Enter the company address (city / province is fine).'
  if (company.role.trim().length < 2) e.role = 'Enter your role.'
  if (!company.currentSystem) e.currentSystem = 'Choose one.'
  if (!company.size) e.size = 'Choose one.'
  if (company.email && !EMAIL.test(company.email)) e.email = 'Enter a valid email.'
  if (company.phone && !PHONE.test(company.phone)) e.phone = 'Enter a valid phone number.'
  return e
})
const errors2 = computed(() => {
  const e: Record<string, string> = {}
  if (admin.firstName.trim().length < 2) e.firstName = 'Enter your first name.'
  if (admin.lastName.trim().length < 2) e.lastName = 'Enter your last name.'
  if (!EMAIL.test(admin.email)) e.email = 'Enter a valid work email.'
  if (!/^[0-9+\s-]{10,16}$/.test(admin.mobile)) e.mobile = 'Enter a valid mobile number.'
  if (admin.demoDate && admin.demoDate < minDate) e.demoDate = 'Pick a date from tomorrow onwards.'
  return e
})
const err1 = (k: string) => touched[1] && errors1.value[k]
const err2 = (k: string) => touched[2] && errors2.value[k]

const next = () => {
  touched[1] = true
  if (Object.keys(errors1.value).length) return
  step.value = 2
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
const back = () => { step.value = 1 }
const goStep = (n: 1 | 2) => {
  if (n === 1) back()
  else next()
}

const submit = async () => {
  touched[2] = true
  if (Object.keys(errors2.value).length) return
  sending.value = true
  await new Promise(r => setTimeout(r, 900)) // sample only
  inquiries.add({
    topic: 'demo',
    name: `${admin.firstName.trim()} ${admin.lastName.trim()}`,
    company: company.name.trim(),
    email: admin.email.trim(),
    phone: admin.mobile.trim(),
    size: company.size,
    message: admin.notes.trim() || 'Requested a demo.',
    details: {
      address: company.address.trim(), role: company.role.trim(), currentSystem: company.currentSystem,
      companyEmail: company.email.trim(), companyPhone: company.phone.trim(), website: company.website.trim(),
      planId: admin.planId, demoDate: admin.demoDate, demoTime: admin.demoTime,
    },
  })
  sending.value = false
  sent.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <section class="rd">
    <div class="rw-container">
      <div class="rd-card rw-card">
        <!-- LEFT -->
        <aside class="rd-side">
          <h1>Transform your <span>HR operations</span></h1>
          <p class="rd-side__lead">An HR, timekeeping and payroll system made for companies in the Philippines.</p>
          <ul class="rd-feats">
            <li v-for="f in FEATURES" :key="f.title">
              <span><component :is="f.icon" :size="18" /></span>
              <div><b>{{ f.title }}</b><small>{{ f.text }}</small></div>
            </li>
          </ul>
        </aside>

        <!-- RIGHT -->
        <div class="rd-main">
          <Transition name="rw-fade" mode="out-in">
            <!-- DONE -->
            <div v-if="sent" key="sent" class="rd-done">
              <span class="rd-done__icon"><CheckCircle2 :size="40" /></span>
              <h2>Demo request received!</h2>
              <p>Thank you, <b>{{ admin.firstName }}</b>. Our team will contact you at <b>{{ admin.email }}</b> within one business day to confirm your demo schedule.</p>
              <dl class="rd-sum">
                <div><dt>Company</dt><dd>{{ company.name }}</dd></div>
                <div><dt>Employees</dt><dd>{{ company.size }}</dd></div>
                <div><dt>Preferred schedule</dt><dd>{{ admin.demoDate ? fmtDate(admin.demoDate) : 'Any day' }}<template v-if="admin.demoTime"> · {{ admin.demoTime }}</template></dd></div>
              </dl>
              <NuxtLink to="/site" class="rw-btn rw-btn--primary rw-btn--lg">Back to home <ArrowRight :size="18" /></NuxtLink>
              <small>Sample screen: your request appears in Super Admin › Inquiries on this browser.</small>
            </div>

            <!-- FORM -->
            <div v-else key="form">
              <div class="rd-progress">
                <p class="rd-progress__title">Registration progress</p>
                <div class="rd-progress__steps">
                  <button type="button" class="rd-step" :class="{ on: step === 1, done: step === 2 }" @click="goStep(1)">
                    <span><Building2 :size="20" /></span> Company details
                  </button>
                  <i class="rd-progress__line" :class="{ done: step === 2 }" />
                  <button type="button" class="rd-step" :class="{ on: step === 2 }" @click="goStep(2)">
                    <span><UserRound :size="20" /></span> Admin details
                  </button>
                </div>
                <small>Step {{ step }} of 2</small>
              </div>

              <Transition name="rw-fade" mode="out-in">
                <!-- STEP 1 -->
                <form v-if="step === 1" key="s1" class="rd-form" novalidate @submit.prevent="next">
                  <label class="rw-field full">
                    <span class="rw-label">Company name <i>*</i></span>
                    <input v-model="company.name" class="rw-input" :class="{ 'is-invalid': err1('name') }" placeholder="e.g. Davao Fresh Foods Inc." autocomplete="organization">
                    <span v-if="err1('name')" class="rw-error">{{ errors1.name }}</span>
                  </label>
                  <label class="rw-field wide">
                    <span class="rw-label">Address <i>*</i></span>
                    <input v-model="company.address" class="rw-input" :class="{ 'is-invalid': err1('address') }" placeholder="City, Province">
                    <span v-if="err1('address')" class="rw-error">{{ errors1.address }}</span>
                  </label>
                  <label class="rw-field">
                    <span class="rw-label">Your role <i>*</i></span>
                    <input v-model="company.role" class="rw-input" :class="{ 'is-invalid': err1('role') }" placeholder="e.g. HR Manager">
                    <span v-if="err1('role')" class="rw-error">{{ errors1.role }}</span>
                  </label>
                  <label class="rw-field wide">
                    <span class="rw-label">Current system <i>*</i></span>
                    <select v-model="company.currentSystem" class="rw-select" :class="{ 'is-invalid': err1('currentSystem') }">
                      <option value="" disabled>What do you use now?</option>
                      <option v-for="s in SYSTEMS" :key="s">{{ s }}</option>
                    </select>
                    <span v-if="err1('currentSystem')" class="rw-error">{{ errors1.currentSystem }}</span>
                  </label>
                  <label class="rw-field">
                    <span class="rw-label">No. of employees <i>*</i></span>
                    <select v-model="company.size" class="rw-select" :class="{ 'is-invalid': err1('size') }">
                      <option value="" disabled>Choose</option>
                      <option v-for="s in SIZES" :key="s">{{ s }}</option>
                    </select>
                    <span v-if="err1('size')" class="rw-error">{{ errors1.size }}</span>
                  </label>
                  <div class="row3 full">
                    <label class="rw-field">
                      <span class="rw-label">Company email</span>
                      <input v-model="company.email" type="email" class="rw-input" :class="{ 'is-invalid': err1('email') }" placeholder="hr@company.com">
                      <span v-if="err1('email')" class="rw-error">{{ errors1.email }}</span>
                    </label>
                    <label class="rw-field">
                      <span class="rw-label">Company phone</span>
                      <input v-model="company.phone" class="rw-input" :class="{ 'is-invalid': err1('phone') }" placeholder="(082) 123 4567">
                      <span v-if="err1('phone')" class="rw-error">{{ errors1.phone }}</span>
                    </label>
                    <label class="rw-field">
                      <span class="rw-label">Company website</span>
                      <input v-model="company.website" class="rw-input" placeholder="company.com">
                    </label>
                  </div>
                  <div class="rd-actions full">
                    <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg">Next step <ArrowRight :size="18" /></button>
                  </div>
                </form>

                <!-- STEP 2 -->
                <form v-else key="s2" class="rd-form" novalidate @submit.prevent="submit">
                  <label class="rw-field half">
                    <span class="rw-label">First name <i>*</i></span>
                    <input v-model="admin.firstName" class="rw-input" :class="{ 'is-invalid': err2('firstName') }" autocomplete="given-name">
                    <span v-if="err2('firstName')" class="rw-error">{{ errors2.firstName }}</span>
                  </label>
                  <label class="rw-field half">
                    <span class="rw-label">Last name <i>*</i></span>
                    <input v-model="admin.lastName" class="rw-input" :class="{ 'is-invalid': err2('lastName') }" autocomplete="family-name">
                    <span v-if="err2('lastName')" class="rw-error">{{ errors2.lastName }}</span>
                  </label>
                  <label class="rw-field half">
                    <span class="rw-label">Work email <i>*</i></span>
                    <input v-model="admin.email" type="email" class="rw-input" :class="{ 'is-invalid': err2('email') }" placeholder="you@company.com" autocomplete="email">
                    <span v-if="err2('email')" class="rw-error">{{ errors2.email }}</span>
                  </label>
                  <label class="rw-field half">
                    <span class="rw-label">Mobile number <i>*</i></span>
                    <input v-model="admin.mobile" class="rw-input" :class="{ 'is-invalid': err2('mobile') }" placeholder="09XX XXX XXXX" autocomplete="tel">
                    <span v-if="err2('mobile')" class="rw-error">{{ errors2.mobile }}</span>
                  </label>
                  <label class="rw-field full">
                    <span class="rw-label">Plan you are interested in</span>
                    <select v-model="admin.planId" class="rw-select">
                      <option value="">Not sure yet, help me choose</option>
                      <option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</option>
                    </select>
                  </label>
                  <label class="rw-field half">
                    <span class="rw-label"><CalendarCheck :size="13" /> Preferred demo date</span>
                    <input v-model="admin.demoDate" type="date" :min="minDate" class="rw-input" :class="{ 'is-invalid': err2('demoDate') }">
                    <span v-if="err2('demoDate')" class="rw-error">{{ errors2.demoDate }}</span>
                  </label>
                  <label class="rw-field half">
                    <span class="rw-label"><Clock3 :size="13" /> Preferred time</span>
                    <select v-model="admin.demoTime" class="rw-select">
                      <option value="">Any time</option>
                      <option v-for="t in TIMES" :key="t">{{ t }}</option>
                    </select>
                  </label>
                  <label class="rw-field full">
                    <span class="rw-label">Anything we should know?</span>
                    <textarea v-model="admin.notes" rows="3" maxlength="1000" class="rw-input" placeholder="e.g. We have 3 branches and want to see payroll and timekeeping." />
                  </label>
                  <div class="rd-actions full between">
                    <button type="button" class="rw-btn rw-btn--secondary rw-btn--lg" @click="back"><ArrowLeft :size="18" /> Back</button>
                    <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg" :disabled="sending">
                      <span v-if="sending" class="rd-spin" /> {{ sending ? 'Sending…' : 'Request demo' }}
                    </button>
                  </div>
                </form>
              </Transition>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.rd { padding: 40px 0 88px; }
.rd-card { display: grid; grid-template-columns: minmax(300px, 420px) 1fr; overflow: hidden; padding: 0; }

/* left */
.rd-side { position: relative; padding: 40px 34px; background: linear-gradient(160deg, #0b2a6b, #0a1a3f 70%); color: #fff; overflow: hidden; }
.rd-side::after { content: ''; position: absolute; top: -120px; right: -120px; width: 300px; height: 300px; border-radius: 50%; background: radial-gradient(circle, rgba(50, 124, 255, .35), transparent 70%); pointer-events: none; }
.rd-side h1 { position: relative; margin: 0; font-size: 32px; font-weight: 800; line-height: 1.2; }
.rd-side h1 span { display: block; color: #7fb0ff; }
.rd-side__lead { position: relative; margin: 12px 0 28px; color: rgba(255, 255, 255, .75); font-size: 15px; line-height: 1.6; }
.rd-feats { position: relative; display: grid; gap: 20px; margin: 0; padding: 0; list-style: none; }
.rd-feats li { display: flex; gap: 14px; }
.rd-feats li > span { display: grid; flex-shrink: 0; place-items: center; width: 38px; height: 38px; border-radius: 10px; background: rgba(255, 255, 255, .1); color: #9cc2ff; }
.rd-feats b { display: block; font-size: 15px; }
.rd-feats small { display: block; margin-top: 2px; color: rgba(255, 255, 255, .65); font-size: 13px; line-height: 1.5; }

/* right */
.rd-main { padding: 36px 44px 40px; }
.rd-progress { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-bottom: 26px; padding: 22px; border: 1px solid var(--border); border-radius: 16px; background: var(--bg-card-soft); }
.rd-progress__title { margin: 0; font-size: 17px; font-weight: 700; }
.rd-progress__steps { display: flex; align-items: flex-start; justify-content: center; width: 100%; max-width: 440px; }
.rd-progress__line { flex: 1; height: 2px; margin-top: 25px; background: var(--border); transition: background .3s; }
.rd-progress__line.done { background: var(--green); }
.rd-step { display: flex; flex-direction: column; align-items: center; gap: 8px; min-width: 120px; padding: 0; border: 0; background: none; color: var(--text-muted); font-size: 14px; font-weight: 600; cursor: pointer; }
.rd-step > span { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; border: 2px solid var(--border); background: var(--bg-card); color: var(--text-muted); transition: all .25s; }
.rd-step.on { color: var(--primary); font-weight: 700; }
.rd-step.on > span { border-color: var(--primary); background: var(--primary); color: #fff; box-shadow: 0 0 0 5px color-mix(in srgb, var(--primary) 18%, transparent); }
.rd-step.done { color: var(--green); }
.rd-step.done > span { border-color: var(--green); background: var(--green); color: #fff; }
.rd-step:hover > span { transform: translateY(-2px); }
.rd-step:focus-visible > span { outline: 2px solid var(--primary); outline-offset: 3px; }
.rd-progress small { color: var(--text-muted); font-size: 12px; }

.rd-form { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px 14px; }
.rd-form .rw-field { grid-column: span 2; }
.rd-form .wide { grid-column: span 4; }
.rd-form .half { grid-column: span 3; }
.rd-form .full { grid-column: 1 / -1; }
.rd-form .rw-label i { color: var(--red); font-style: normal; }
.rd-form .rw-label { display: inline-flex; align-items: center; gap: 5px; }
.row3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.rd-form .row3 .rw-field { grid-column: auto; }
textarea.rw-input { height: auto; min-height: 90px; padding-top: 10px; resize: vertical; }
.rd-actions { display: flex; justify-content: center; margin-top: 8px; }
.rd-actions.between { justify-content: space-between; gap: 10px; }
.rd-actions .rw-btn { min-width: 170px; gap: 8px; }

.rd-done { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 30px 10px; text-align: center; }
.rd-done h2 { margin: 0; font-size: 26px; font-weight: 800; }
.rd-done > p { max-width: 460px; margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }
.rd-done > small { color: var(--text-muted); font-size: 12px; }
.rd-done__icon { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: var(--green-soft); color: var(--green); box-shadow: 0 0 0 12px color-mix(in srgb, var(--green) 8%, transparent); animation: rd-pop .55s cubic-bezier(.34, 1.56, .64, 1); }
.rd-sum { display: grid; gap: 10px; width: min(420px, 100%); margin: 6px 0; padding: 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card-soft); }
.rd-sum div { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
.rd-sum dt { color: var(--text-muted); }
.rd-sum dd { margin: 0; font-weight: 600; text-align: right; }
.rd-spin { width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff; border-radius: 50%; animation: rd-rot .7s linear infinite; }
@keyframes rd-rot { to { transform: rotate(360deg); } }
@keyframes rd-pop { from { transform: scale(.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }

@media (max-width: 1000px) {
  .rd-card { grid-template-columns: 1fr; }
  .rd-side { padding: 30px 24px; }
  .rd-feats { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 640px) {
  .rd { padding: 20px 0 60px; }
  .rd-main { padding: 22px 18px 26px; }
  .rd-feats { grid-template-columns: 1fr; gap: 14px; }
  .rd-feats small { display: none; }
  .rd-side h1 { font-size: 26px; }
  .rd-form { grid-template-columns: 1fr; }
  .rd-form .rw-field, .rd-form .wide, .rd-form .half, .rd-form .full { grid-column: 1 / -1; }
  .row3 { grid-template-columns: 1fr; }
  .rd-step { min-width: 96px; font-size: 13px; }
  .rd-step > span { width: 44px; height: 44px; }
  .rd-progress__line { margin-top: 21px; }
  .rd-actions .rw-btn { flex: 1; min-width: 0; }
}
</style>