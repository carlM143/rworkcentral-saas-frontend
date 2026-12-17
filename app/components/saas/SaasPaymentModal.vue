<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Banknote, Copy, FlaskConical, Link2, Mail, X } from 'lucide-vue-next'
import {
  addMonth, effectivePrice, fmtDate, peso, todayIso, useSaasData, type Tenant,
} from '~/composables/saas/useSaasData'

const props = defineProps<{ tenant: Tenant | null }>()
const emit = defineEmits<{ close: [], paid: [tenant: Tenant] }>()

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { planById, recordPayment } = useSaasData()

const METHODS = ['Bank transfer', 'GCash (direct)', 'Cash', 'Check', 'Other']

const tab = ref<'hitpay' | 'external'>('hitpay')
const link = ref('')
const touched = ref(false)
const form = reactive({ amount: 0, method: 'Bank transfer', reference: '', paidAt: todayIso() })

const plan = computed(() => (props.tenant ? planById(props.tenant.planId) : undefined))
const isFirst = computed(() => props.tenant?.status === 'pending')
const today = todayIso()

// what this payment covers
const coverFrom = computed(() => {
  const t = props.tenant
  if (!t) return today
  return t.status === 'pending' || t.paidUntil < today ? today : t.paidUntil
})
const coverUntil = computed(() => addMonth(coverFrom.value))

watch(() => props.tenant?.id, () => {
  if (!props.tenant) return
  tab.value = 'hitpay'
  link.value = ''
  touched.value = false
  Object.assign(form, { amount: effectivePrice(plan.value), method: 'Bank transfer', reference: '', paidAt: today })
}, { immediate: true })

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (!(form.amount > 0)) e.amount = 'Enter the amount.'
  if (tab.value === 'external') {
    if (form.reference.trim().length < 2 && form.method !== 'Cash') e.reference = 'Enter the reference / OR number.'
    if (!form.paidAt || form.paidAt > today) e.paidAt = 'Pick the date it was paid (not in the future).'
  }
  return e
})
const err = (k: string) => touched.value && errors.value[k]

const makeLink = () => {
  touched.value = true
  if (errors.value.amount) return
  const code = Math.random().toString(36).slice(2, 10)
  link.value = `https://securecheckout.hit-pay.com/payment-request/@rworkcentral/${code}`
}
const copyLink = async () => {
  try { await navigator.clipboard.writeText(link.value) } catch { /* blocked */ }
  toast.info?.('Link copied', 'Paste it in your email, Viber or Messenger.')
}
const emailLink = () => toast.success?.('Payment link sent', `Emailed to ${props.tenant?.email}. (sample)`)

const finish = (t: Tenant | null, title: string) => {
  if (!t) return
  toast.success?.(title, `${t.name} is active until ${fmtDate(t.paidUntil)}.`)
  emit('paid', t)
}

/** SAMPLE: what the HitPay webhook does when the client pays the link. */
const simulateHitPay = () => {
  if (!props.tenant) return
  const ref = `HP-${Math.random().toString(16).slice(2, 8).toUpperCase()}`
  finish(recordPayment(props.tenant.id, { via: 'hitpay', method: 'HitPay', reference: ref, amount: form.amount, paidAt: today }), 'HitPay payment received')
}

const saveExternal = () => {
  touched.value = true
  if (Object.keys(errors.value).length || !props.tenant) return
  finish(recordPayment(props.tenant.id, {
    via: 'external', method: form.method, reference: form.reference.trim() || '—', amount: form.amount, paidAt: form.paidAt,
  }), 'Payment recorded')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="rw-fade">
      <div v-if="tenant" class="rw-overlay" @mousedown.self="emit('close')">
        <div class="rw-modal pm-modal" role="dialog" aria-modal="true" :aria-label="`Payment for ${tenant.name}`">
          <div class="rw-modal__head">
            <div>
              <h3>{{ isFirst ? 'Collect first payment' : 'Renew subscription' }}</h3>
              <p>{{ tenant.name }} · {{ plan?.name }} plan</p>
            </div>
            <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="emit('close')"><X :size="18" /></button>
          </div>

          <div class="rw-modal__body pm-body">
            <div class="pm-cover">
              <span>This payment covers</span>
              <b>{{ fmtDate(coverFrom) }} – {{ fmtDate(coverUntil) }}</b>
              <small v-if="isFirst">The account opens once it is paid.</small>
            </div>

            <div class="pm-tabs" role="tablist">
              <button type="button" role="tab" :aria-selected="tab === 'hitpay'" :class="{ on: tab === 'hitpay' }" @click="tab = 'hitpay'"><Link2 :size="16" /> HitPay link</button>
              <button type="button" role="tab" :aria-selected="tab === 'external'" :class="{ on: tab === 'external' }" @click="tab = 'external'"><Banknote :size="16" /> Record payment</button>
            </div>

            <label class="rw-field">
              <span class="rw-label">Amount (₱)</span>
              <input v-model.number="form.amount" type="number" min="1" class="rw-input" :class="{ 'is-invalid': err('amount') }">
              <span class="rw-hint">Plan price{{ plan && effectivePrice(plan) !== plan.price ? ' with promo' : '' }}: {{ peso(effectivePrice(plan)) }}</span>
              <span v-if="err('amount')" class="rw-error">{{ errors.amount }}</span>
            </label>

            <!-- HITPAY -->
            <template v-if="tab === 'hitpay'">
              <p class="pm-help">Send the link to the client. When they pay, HitPay confirms it and the account opens automatically.</p>
              <button v-if="!link" type="button" class="rw-btn rw-btn--primary rw-btn--block" @click="makeLink"><Link2 :size="17" /> Create HitPay link</button>
              <template v-else>
                <div class="pm-link">
                  <code>{{ link }}</code>
                  <button type="button" class="rw-icon-btn" aria-label="Copy link" @click="copyLink"><Copy :size="16" /></button>
                </div>
                <div class="pm-row">
                  <button type="button" class="rw-btn rw-btn--secondary" @click="copyLink"><Copy :size="16" /> Copy link</button>
                  <button type="button" class="rw-btn rw-btn--primary" @click="emailLink"><Mail :size="16" /> Email to {{ tenant.contact.split(' ')[0] }}</button>
                </div>
                <div class="pm-sample">
                  <span><FlaskConical :size="14" /> Sample only: HitPay is not connected yet.</span>
                  <button type="button" class="rw-btn rw-btn--success rw-btn--sm" @click="simulateHitPay">Simulate: client paid</button>
                </div>
              </template>
            </template>

            <!-- EXTERNAL -->
            <template v-else>
              <p class="pm-help">For payments made outside HitPay. The account opens or renews as soon as you save.</p>
              <div class="pm-grid">
                <label class="rw-field">
                  <span class="rw-label">Paid through</span>
                  <select v-model="form.method" class="rw-select"><option v-for="m in METHODS" :key="m">{{ m }}</option></select>
                </label>
                <label class="rw-field">
                  <span class="rw-label">Date paid</span>
                  <input v-model="form.paidAt" type="date" :max="today" class="rw-input" :class="{ 'is-invalid': err('paidAt') }">
                  <span v-if="err('paidAt')" class="rw-error">{{ errors.paidAt }}</span>
                </label>
                <label class="rw-field full">
                  <span class="rw-label">Reference / OR no.{{ form.method === 'Cash' ? ' (optional)' : '' }}</span>
                  <input v-model="form.reference" class="rw-input" :class="{ 'is-invalid': err('reference') }" placeholder="e.g. BDO-112934">
                  <span v-if="err('reference')" class="rw-error">{{ errors.reference }}</span>
                </label>
              </div>
            </template>
          </div>

          <div class="rw-modal__foot">
            <button type="button" class="rw-btn rw-btn--secondary" @click="emit('close')">{{ tab === 'hitpay' ? 'Done' : 'Cancel' }}</button>
            <button v-if="tab === 'external'" type="button" class="rw-btn rw-btn--success" @click="saveExternal"><Banknote :size="17" /> Save payment</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pm-modal { width: min(520px, 100%); }
.pm-body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.pm-cover { display: grid; gap: 2px; padding: 14px; border: 1px solid color-mix(in srgb, var(--primary) 30%, var(--border)); border-radius: 12px; background: var(--primary-soft); }
.pm-cover span { color: var(--text-secondary); font-size: 12px; }
.pm-cover b { font-size: 16px; }
.pm-cover small { color: var(--text-muted); font-size: 12px; }
.pm-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 5px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card-soft); }
.pm-tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; border: 0; border-radius: 8px; background: transparent; color: var(--text-secondary); font-size: 14px; font-weight: 600; cursor: pointer; }
.pm-tabs button.on { background: var(--bg-card); color: var(--primary); box-shadow: var(--shadow); }
.pm-help { margin: 0; color: var(--text-secondary); font-size: 13px; line-height: 1.6; }
.pm-link { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px dashed var(--primary); border-radius: 10px; background: var(--bg-card-soft); }
.pm-link code { flex: 1; min-width: 0; overflow: hidden; color: var(--primary); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.pm-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.pm-sample { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; border: 1px dashed var(--orange); border-radius: 12px; background: var(--orange-soft); }
.pm-sample span { display: inline-flex; align-items: center; gap: 6px; color: var(--orange); font-size: 12px; font-weight: 700; }
.pm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pm-grid .full { grid-column: 1 / -1; }
@media (max-width: 520px) { .pm-row, .pm-grid { grid-template-columns: 1fr; } }
</style>
