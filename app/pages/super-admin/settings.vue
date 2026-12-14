<!-- Super Admin › Settings (billing rules and HitPay) -->
<script setup lang="ts">
import { computed, reactive } from 'vue'
import { BellRing, CalendarClock, Copy, CreditCard, KeyRound, Lock, Mail, Save, ShieldAlert } from 'lucide-vue-next'
import { useSaasData } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'super-admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { state } = useSaasData()
const form = reactive({ ...state.settings })

const webhookUrl = 'https://api.rworkcentral.app/api/hitpay/webhook'

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (!(form.trialDays >= 1 && form.trialDays <= 60)) e.trialDays = '1 to 60 days.'
  if (!(form.graceDays >= 0 && form.graceDays <= 30)) e.graceDays = '0 to 30 days.'
  if (!(form.remindDaysBefore >= 1 && form.remindDaysBefore <= 30)) e.remindDaysBefore = '1 to 30 days.'
  if (!/^\S+@\S+\.\S+$/.test(form.supportEmail)) e.supportEmail = 'Enter a valid email.'
  return e
})

const timeline = computed(() => [
  { icon: BellRing, tone: 'blue', when: `${form.remindDaysBefore} days before`, title: 'Bill sent', text: 'HitPay payment link by email and in the app.' },
  { icon: CalendarClock, tone: 'purple', when: 'Due date', title: 'Payment due', text: 'Same day every month.' },
  { icon: ShieldAlert, tone: 'orange', when: `${form.graceDays} day(s) after`, title: 'Grace period', text: 'Red warning in the app; still usable.' },
  { icon: Lock, tone: 'red', when: 'After grace', title: 'No access', text: 'Whole company is locked out until paid. Data is kept.' },
])

const copy = async (text: string) => {
  try { await navigator.clipboard.writeText(text) } catch { /* blocked */ }
  toast.info?.('Copied', text)
}

const save = () => {
  if (Object.keys(errors.value).length) {
    toast.error?.('Check the form', Object.values(errors.value)[0])
    return
  }
  Object.assign(state.settings, form)
  toast.success?.('Settings saved', 'New rules apply to the next billing cycle. (sample)')
}
</script>

<template>
  <form @submit.prevent="save">
    <div class="rw-page-head">
      <div>
        <h2>Settings</h2>
        <p>Free trial, billing reminders, grace period and HitPay.</p>
      </div>
      <button type="submit" class="rw-btn rw-btn--primary"><Save :size="18" /> Save settings</button>
    </div>

    <div class="grid">
      <!-- BILLING RULES -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Billing rules</h3><p class="rw-card__sub">Monthly, manual payment. No automatic card charges.</p></div></div>
        <div class="rw-card__body fields">
          <label class="rw-field"><span class="rw-label">Free trial (days)</span><input v-model.number="form.trialDays" type="number" min="1" class="rw-input" :class="{ 'is-invalid': errors.trialDays }"><span class="rw-hint">New sign-ups get this many free days.</span><span v-if="errors.trialDays" class="rw-error">{{ errors.trialDays }}</span></label>
          <label class="rw-field"><span class="rw-label">Send bill before due date (days)</span><input v-model.number="form.remindDaysBefore" type="number" min="1" class="rw-input" :class="{ 'is-invalid': errors.remindDaysBefore }"><span v-if="errors.remindDaysBefore" class="rw-error">{{ errors.remindDaysBefore }}</span></label>
          <label class="rw-field"><span class="rw-label">Grace period after due date (days)</span><input v-model.number="form.graceDays" type="number" min="0" class="rw-input" :class="{ 'is-invalid': errors.graceDays }"><span class="rw-hint">After this, access is paused until paid.</span><span v-if="errors.graceDays" class="rw-error">{{ errors.graceDays }}</span></label>
          <label class="rw-field"><span class="rw-label"><Mail :size="13" /> Support email</span><input v-model="form.supportEmail" type="email" class="rw-input" :class="{ 'is-invalid': errors.supportEmail }"><span v-if="errors.supportEmail" class="rw-error">{{ errors.supportEmail }}</span></label>
        </div>
      </section>

      <!-- TIMELINE PREVIEW -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">What a tenant goes through</h3><p class="rw-card__sub">Preview based on the rules on the left</p></div></div>
        <ol class="tl">
          <li v-for="s in timeline" :key="s.title">
            <span class="tl__icon" :class="s.tone"><component :is="s.icon" :size="18" /></span>
            <div><small>{{ s.when }}</small><b>{{ s.title }}</b><p>{{ s.text }}</p></div>
          </li>
        </ol>
      </section>

      <!-- HITPAY -->
      <section class="rw-card wide">
        <div class="rw-card__head">
          <div><h3 class="rw-card__title"><CreditCard :size="17" /> HitPay</h3><p class="rw-card__sub">Payment links for GCash, Maya, QR Ph and cards.</p></div>
          <span class="rw-badge" :class="form.hitpayMode === 'live' ? 'rw-badge--green' : 'rw-badge--orange'">{{ form.hitpayMode === 'live' ? 'Live' : 'Sandbox (testing)' }}</span>
        </div>
        <div class="rw-card__body fields">
          <div class="rw-field">
            <span class="rw-label">Mode</span>
            <div class="seg">
              <button type="button" :class="{ on: form.hitpayMode === 'sandbox' }" @click="form.hitpayMode = 'sandbox'">Sandbox</button>
              <button type="button" :class="{ on: form.hitpayMode === 'live' }" @click="form.hitpayMode = 'live'">Live</button>
            </div>
            <span class="rw-hint">Use Sandbox until test payments work end to end.</span>
          </div>
          <div class="rw-field">
            <span class="rw-label">Webhook URL (paste in HitPay dashboard)</span>
            <div class="copy">
              <input :value="webhookUrl" class="rw-input" readonly>
              <button type="button" class="rw-btn rw-btn--secondary" @click="copy(webhookUrl)"><Copy :size="16" /> Copy</button>
            </div>
          </div>
          <div class="keys">
            <KeyRound :size="18" />
            <p>
              The <b>API key</b> and <b>salt</b> are kept only in the backend <code>.env</code> file
              (<code>HITPAY_API_KEY</code>, <code>HITPAY_SALT</code>). They are never shown or saved from this page.
            </p>
          </div>
        </div>
      </section>
    </div>
  </form>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: 1.1fr .9fr; gap: 16px; }
.wide { grid-column: 1 / -1; }
.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.rw-card__title, .rw-label { display: inline-flex; align-items: center; gap: 6px; }

.tl { display: grid; gap: 0; margin: 0; padding: 16px 20px 20px; list-style: none; }
.tl li { position: relative; display: flex; gap: 14px; padding-bottom: 18px; }
.tl li:not(:last-child)::before { content: ''; position: absolute; top: 40px; bottom: 2px; left: 19px; width: 2px; background: var(--border); }
.tl__icon { display: grid; flex-shrink: 0; place-items: center; width: 40px; height: 40px; border-radius: 50%; }
.tl__icon.blue { background: var(--primary-soft); color: var(--primary); }
.tl__icon.purple { background: var(--purple-soft); color: var(--purple); }
.tl__icon.orange { background: var(--orange-soft); color: var(--orange); }
.tl__icon.red { background: var(--red-soft); color: var(--red); }
.tl small { display: block; color: var(--text-muted); font-size: 12px; font-weight: 600; }
.tl b { display: block; font-size: 15px; }
.tl p { margin: 2px 0 0; color: var(--text-secondary); font-size: 13px; }

.seg { display: inline-flex; padding: 4px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card-soft); width: fit-content; }
.seg button { padding: 8px 18px; border: 0; border-radius: 9px; background: transparent; color: var(--text-secondary); font-size: 14px; font-weight: 600; cursor: pointer; }
.seg button.on { background: var(--bg-card); color: var(--primary); box-shadow: var(--shadow); }
.copy { display: flex; gap: 8px; }
.copy .rw-input { flex: 1; min-width: 0; color: var(--text-secondary); }
.keys { grid-column: 1 / -1; display: flex; gap: 12px; padding: 14px; border: 1px dashed var(--border); border-radius: 12px; color: var(--text-secondary); }
.keys svg { flex-shrink: 0; margin-top: 2px; color: var(--orange); }
.keys p { margin: 0; font-size: 14px; line-height: 1.6; }
.keys code { padding: 1px 6px; border-radius: 6px; background: var(--bg-card-soft); color: var(--text-primary); font-size: 13px; }

@media (max-width: 1100px) { .grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .fields { grid-template-columns: 1fr; }
  .copy { flex-direction: column; }
}
</style>
