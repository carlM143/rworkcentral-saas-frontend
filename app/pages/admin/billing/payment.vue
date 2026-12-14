<!--
  Admin › Billing › Payment result.
  HitPay sends the payer back here after checkout:
    /admin/billing/payment?status=completed|pending|failed|canceled&ref=INV-…
  The real confirmation comes from the HitPay webhook to Laravel; this page
  only shows the result (and, later, asks the backend for the latest status).
  SAMPLE DATA for now.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft, CheckCircle2, Clock3, LayoutDashboard, LifeBuoy, Loader2, ReceiptText, RotateCcw, XCircle,
} from 'lucide-vue-next'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'
import { fmtDate, peso } from '~/composables/saas/useSaasData'
import '~/assets/css/saas.css'

definePageMeta({ layout: 'admin' })

type Result = 'success' | 'processing' | 'failed'

const route = useRoute()
const router = useRouter()
const billing = useTenantBilling()
const { state, plan } = billing

// HitPay-style status → what we show
const fromQuery = (value: unknown): Result => {
  const s = String(value ?? '').toLowerCase()
  if (['completed', 'succeeded', 'success', 'paid'].includes(s)) return 'success'
  if (['failed', 'canceled', 'cancelled', 'expired', 'error'].includes(s)) return 'failed'
  return 'processing'
}

const result = ref<Result>(fromQuery(route.query.status))
watch(() => route.query.status, v => { result.value = fromQuery(v) })

const reference = computed(() => String(route.query.ref ?? billing.openInvoice.value?.number ?? state.invoices[0]?.number ?? '—'))
const invoice = computed(() => state.invoices.find(i => i.number === reference.value) ?? null)
const amount = computed(() => invoice.value?.amount ?? plan.value?.price ?? 0)
const cancelled = computed(() => ['canceled', 'cancelled'].includes(String(route.query.status ?? '').toLowerCase()))

// SAMPLE: a successful return marks the bill as paid (the webhook does this for real)
const applySuccess = () => {
  if (invoice.value && invoice.value.status !== 'paid') billing.markPaid('HitPay')
  else if (!invoice.value && billing.openInvoice.value) billing.markPaid('HitPay')
}

// ---------- processing: check again every 5 s ----------
const checking = ref(false)
const checks = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const checkNow = async () => {
  if (checking.value) return
  checking.value = true
  await new Promise(r => setTimeout(r, 900)) // later: GET /admin/billing/payments/{ref}
  checks.value++
  checking.value = false
  if (checks.value >= 2) { // SAMPLE: confirmed on the 2nd check
    result.value = 'success'
    applySuccess()
  }
}

const startPolling = () => {
  stopPolling()
  timer = setInterval(() => { void checkNow() }, 5000)
}
const stopPolling = () => { if (timer) clearInterval(timer) }

watch(result, (r) => {
  if (r === 'processing') startPolling()
  else stopPolling()
  if (r === 'success') applySuccess()
}, { immediate: true })

onMounted(() => { if (result.value === 'success') applySuccess() })
onBeforeUnmount(stopPolling)

const tryAgain = () => router.push({ path: '/admin/billing', query: { pay: '1' } })
</script>

<template>
  <section class="result">
    <NuxtLink to="/admin/billing" class="back"><ArrowLeft :size="15" /> Back to Billing</NuxtLink>

    <Transition name="rw-fade" mode="out-in">
      <!-- SUCCESS -->
      <article v-if="result === 'success'" key="ok" class="rw-card card ok">
        <span class="icon ok"><CheckCircle2 :size="44" /><i class="ring" /></span>
        <h2>Payment successful</h2>
        <p>Thank you! Your payment was received and access is active for everyone in your company.</p>

        <dl class="facts">
          <div><dt>Invoice</dt><dd>{{ reference }}</dd></div>
          <div><dt>Amount paid</dt><dd>{{ peso(amount) }}</dd></div>
          <div><dt>Plan</dt><dd>{{ plan?.name }}</dd></div>
          <div><dt>Paid until</dt><dd>{{ fmtDate(state.paidUntil) }}</dd></div>
        </dl>
        <p class="note"><ReceiptText :size="15" /> A receipt was sent to your email.</p>

        <div class="actions">
          <NuxtLink to="/admin" class="rw-btn rw-btn--primary"><LayoutDashboard :size="17" /> Go to Dashboard</NuxtLink>
          <NuxtLink to="/admin/billing" class="rw-btn rw-btn--secondary">View billing</NuxtLink>
        </div>
      </article>

      <!-- PROCESSING -->
      <article v-else-if="result === 'processing'" key="wait" class="rw-card card wait">
        <span class="icon wait"><Clock3 :size="40" /></span>
        <h2>Confirming your payment…</h2>
        <p>
          HitPay is still confirming your payment. This usually takes less than a minute.
          You can stay on this page; it checks again automatically.
        </p>

        <div class="progress"><span /></div>

        <dl class="facts">
          <div><dt>Invoice</dt><dd>{{ reference }}</dd></div>
          <div><dt>Amount</dt><dd>{{ peso(amount) }}</dd></div>
        </dl>
        <p class="note">Please do not pay again while this is being confirmed.</p>

        <div class="actions">
          <button type="button" class="rw-btn rw-btn--primary" :disabled="checking" @click="checkNow">
            <Loader2 v-if="checking" :size="17" class="spin" /><RotateCcw v-else :size="17" />
            {{ checking ? 'Checking…' : 'Check again' }}
          </button>
          <NuxtLink to="/admin/billing" class="rw-btn rw-btn--secondary">Back to Billing</NuxtLink>
        </div>
      </article>

      <!-- FAILED / CANCELLED -->
      <article v-else key="fail" class="rw-card card fail">
        <span class="icon fail"><XCircle :size="44" /></span>
        <h2>{{ cancelled ? 'Payment cancelled' : 'Payment was not completed' }}</h2>
        <p v-if="cancelled">You left the HitPay checkout before paying. Your bill is still open.</p>
        <p v-else>
          The payment did not go through. This can happen when the e-wallet or bank declines it,
          or the checkout expires. Your bill is still open.
        </p>

        <dl class="facts">
          <div><dt>Invoice</dt><dd>{{ reference }}</dd></div>
          <div><dt>Amount due</dt><dd>{{ peso(amount) }}</dd></div>
        </dl>
        <p class="note">
          If money was taken from your account, it is usually returned by your bank or e-wallet.
          Contact support with the invoice number if it is not returned.
        </p>

        <div class="actions">
          <button type="button" class="rw-btn rw-btn--primary" @click="tryAgain"><RotateCcw :size="17" /> Try again</button>
          <a href="mailto:support@rworkcentral.app" class="rw-btn rw-btn--secondary"><LifeBuoy :size="17" /> Contact support</a>
        </div>
      </article>
    </Transition>
  </section>
</template>

<style scoped>
.result { display: flex; flex-direction: column; align-items: center; gap: 16px; width: 100%; padding: 12px 0 40px; }
.back { display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; color: var(--primary); font-size: 13px; font-weight: 600; }
.card { display: flex; flex-direction: column; align-items: center; gap: 14px; width: min(560px, 100%); padding: 36px 28px; text-align: center; }
.card.ok { border-top: 4px solid var(--green); }
.card.wait { border-top: 4px solid var(--primary); }
.card.fail { border-top: 4px solid var(--red); }
.card h2 { margin: 4px 0 0; color: var(--text-primary); font-size: 24px; font-weight: 800; }
.card > p { max-width: 440px; margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }

.icon { position: relative; display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; }
.icon.ok { background: var(--green-soft); color: var(--green); animation: pop .55s cubic-bezier(.34, 1.56, .64, 1); }
.icon.ok .ring { position: absolute; inset: -6px; border: 2px solid var(--green); border-radius: 50%; opacity: 0; animation: ring 1.4s ease-out .2s 2; }
.icon.wait { background: var(--primary-soft); color: var(--primary); animation: breathe 1.8s ease-in-out infinite; }
.icon.fail { background: var(--red-soft); color: var(--red); animation: shake .5s ease; }

.facts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; margin: 6px 0 0; }
.facts div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); text-align: left; }
.facts dt { color: var(--text-muted); font-size: 12px; font-weight: 600; }
.facts dd { margin: 3px 0 0; color: var(--text-primary); font-size: 15px; font-weight: 700; }
.note { display: inline-flex; align-items: center; gap: 6px; margin: 0; color: var(--text-muted); font-size: 13px; line-height: 1.6; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 6px; }

.progress { width: 100%; height: 6px; overflow: hidden; border-radius: 99px; background: var(--primary-soft); }
.progress span { display: block; width: 40%; height: 100%; border-radius: 99px; background: var(--primary); animation: slide 1.3s ease-in-out infinite; }
.spin { animation: spin 1s linear infinite; }

@keyframes pop { from { transform: scale(.3); opacity: 0; } }
@keyframes ring { from { transform: scale(.9); opacity: .8; } to { transform: scale(1.5); opacity: 0; } }
@keyframes breathe { 50% { transform: scale(1.06); } }
@keyframes shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 560px) {
  .card { padding: 28px 18px; }
  .facts { grid-template-columns: 1fr; }
  .actions { width: 100%; flex-direction: column; }
  .actions .rw-btn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .icon, .icon .ring, .progress span { animation: none; }
}
</style>
