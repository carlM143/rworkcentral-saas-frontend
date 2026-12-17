<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle, ArrowRight, CalendarCheck, CheckCircle2, Clock3, CreditCard, FlaskConical,
  LockKeyhole, Mail, QrCode, RotateCcw, ShieldCheck, Smartphone,
} from 'lucide-vue-next'
import { fmtDate, limitText, peso, useSaasData } from '~/composables/saas/useSaasData'
import { useSignupFlow } from '~/composables/saas/useSignupFlow'

definePageMeta({ layout: 'website' })

const route = useRoute()
const router = useRouter()
const flow = useSignupFlow()
const { planById } = useSaasData()

const reg = computed(() => flow.state.current)
const plan = computed(() => (reg.value ? planById(reg.value.planId) : undefined))
const status = computed(() => reg.value?.status ?? null)

// ---------- payment method tabs ----------
const METHODS = [
  { key: 'qr', label: 'QR Ph', icon: QrCode },
  { key: 'gcash', label: 'GCash', icon: Smartphone },
  { key: 'card', label: 'Card', icon: CreditCard },
] as const
const method = ref<typeof METHODS[number]['key']>('qr')
const methodName = computed(() => METHODS.find(m => m.key === method.value)?.label ?? 'QR Ph')

// ---------- countdown (payment link expiry) ----------
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
const secondsLeft = computed(() => {
  if (!reg.value) return 0
  return Math.max(0, Math.floor((new Date(reg.value.expiresAt).getTime() - now.value) / 1000))
})
const countdown = computed(() => {
  const m = Math.floor(secondsLeft.value / 60)
  const s = secondsLeft.value % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})
watch(secondsLeft, (left) => {
  if (left === 0 && status.value === 'pending') flow.markFailed('expired')
})

onMounted(() => {
  timer = setInterval(() => { now.value = Date.now() }, 1000)

  // Back from HitPay with a status in the URL
  const s = String(route.query.status ?? '')
  if (reg.value?.status === 'pending') {
    if (s === 'completed') flow.markPaid('HitPay')
    else if (s === 'failed' || s === 'canceled') flow.markFailed('failed')
  }
})
onBeforeUnmount(() => clearInterval(timer))

// ---------- actions ----------
const confirming = ref(false)

/** SAMPLE: pretend HitPay's webhook confirmed the payment. */
const simulatePaid = async () => {
  confirming.value = true
  await new Promise(r => setTimeout(r, 1500))
  confirming.value = false
  flow.markPaid(methodName.value)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
const simulateFailed = () => flow.markFailed('failed')

const tryAgain = async () => {
  const refNo = flow.retry()
  if (refNo) await router.replace({ path: '/site/checkout', query: { ref: refNo } })
}

const goToLogin = async () => {
  flow.clear()
  await router.push('/auth/login')
}

// ---------- sample QR (drawn from the reference, so it changes per payment) ----------
const QR_SIZE = 25
const qrCells = computed(() => {
  const seed = (reg.value?.ref ?? 'RWORK').split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  let x = seed || 1
  const rand = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100) / 100 }
  const inFinder = (r: number, c: number) =>
    (r < 8 && c < 8) || (r < 8 && c >= QR_SIZE - 8) || (r >= QR_SIZE - 8 && c < 8)
  const cells: { r: number, c: number }[] = []
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      if (!inFinder(r, c) && rand() > 0.52) cells.push({ r, c })
    }
  }
  return cells
})
const finders = [[0, 0], [0, QR_SIZE - 7], [QR_SIZE - 7, 0]]
</script>

<template>
  <section class="co">
    <div class="rw-container co__wrap">
      <!-- STEPS -->
      <ol class="co-steps" aria-label="Subscription steps">
        <li class="done"><span><CheckCircle2 :size="16" /></span> Plan</li>
        <li class="done"><span><CheckCircle2 :size="16" /></span> Registration</li>
        <li :class="status === 'paid' ? 'done' : 'on'"><span><CheckCircle2 v-if="status === 'paid'" :size="16" /><b v-else>3</b></span> Payment</li>
        <li :class="{ done: status === 'paid' }"><span><CheckCircle2 v-if="status === 'paid'" :size="16" /><b v-else>4</b></span> Activated</li>
      </ol>

      <!-- NO REGISTRATION -->
      <div v-if="!reg" class="rw-card co-card co-empty">
        <span class="co-empty__icon"><AlertTriangle :size="28" /></span>
        <h2>No registration found</h2>
        <p>Choose a plan and fill up the registration first. Then you can pay here.</p>
        <NuxtLink to="/site/pricing" class="rw-btn rw-btn--primary rw-btn--lg">Choose a plan <ArrowRight :size="18" /></NuxtLink>
      </div>

      <Transition v-else name="rw-fade" mode="out-in">
        <!-- ================= PAY ================= -->
        <div v-if="status === 'pending'" key="pay" class="co-grid">
          <div class="rw-card co-card co-pay">
            <div class="co-hitpay">
              <span class="co-hitpay__logo">HitPay</span>
              <span class="co-hitpay__secure"><LockKeyhole :size="14" /> Secure checkout</span>
            </div>

            <h1>Scan to pay</h1>
            <p class="co-sub">Pay with QR Ph, GCash or card. Your account is activated as soon as the payment is confirmed.</p>

            <div class="co-tabs" role="tablist" aria-label="Payment method">
              <button
                v-for="m in METHODS"
                :key="m.key"
                type="button"
                role="tab"
                :aria-selected="method === m.key"
                :class="{ on: method === m.key }"
                @click="method = m.key"
              >
                <component :is="m.icon" :size="16" /> {{ m.label }}
              </button>
            </div>

            <!-- QR (QR Ph / GCash) -->
            <div v-if="method !== 'card'" class="co-qr">
              <div class="co-qr__frame" :class="{ confirming }">
                <svg :viewBox="`0 0 ${QR_SIZE} ${QR_SIZE}`" role="img" :aria-label="`Sample QR code for ${reg.ref}`" shape-rendering="crispEdges">
                  <rect :width="QR_SIZE" :height="QR_SIZE" fill="#fff" />
                  <rect v-for="(cell, i) in qrCells" :key="i" :x="cell.c" :y="cell.r" width="1" height="1" fill="#0b1b33" />
                  <g v-for="([r, c], i) in finders" :key="`f${i}`">
                    <rect :x="c" :y="r" width="7" height="7" fill="#0b1b33" />
                    <rect :x="c + 1" :y="r + 1" width="5" height="5" fill="#fff" />
                    <rect :x="c + 2" :y="r + 2" width="3" height="3" fill="#0b1b33" />
                  </g>
                </svg>
                <div v-if="confirming" class="co-qr__overlay"><span class="co-spin" /> Confirming payment…</div>
              </div>
              <p class="co-qr__hint">
                Open {{ method === 'gcash' ? 'GCash' : 'your bank or e-wallet app' }}, choose <b>Scan QR</b>, then scan this code.
              </p>
            </div>

            <!-- Card -->
            <div v-else class="co-cardpay">
              <CreditCard :size="28" />
              <p>You will enter your card details on HitPay's secure page. RWorkCentral never sees or saves your card.</p>
              <button type="button" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" :disabled="confirming" @click="simulatePaid">
                <span v-if="confirming" class="co-spin co-spin--light" /> {{ confirming ? 'Confirming payment…' : `Pay ${peso(reg.amount)} by card` }}
              </button>
            </div>

            <div class="co-meta">
              <div><small>Amount</small><b>{{ peso(reg.amount) }}</b></div>
              <div><small>Ref #</small><b>{{ reg.ref }}</b></div>
              <div :class="{ warn: secondsLeft < 120 }"><small>Expires in</small><b><Clock3 :size="14" /> {{ countdown }}</b></div>
            </div>

            <p class="co-waiting"><span class="co-dot" /> Waiting for payment. This page updates on its own.</p>

            <!-- SAMPLE ONLY: until HitPay is connected -->
            <div class="co-sample">
              <span><FlaskConical :size="14" /> Sample only (no real payment)</span>
              <div>
                <button type="button" class="rw-btn rw-btn--sm rw-btn--success" :disabled="confirming" @click="simulatePaid">Simulate: paid</button>
                <button type="button" class="rw-btn rw-btn--sm rw-btn--danger" :disabled="confirming" @click="simulateFailed">Simulate: failed</button>
              </div>
            </div>
          </div>

          <!-- ORDER SUMMARY -->
          <aside class="rw-card co-card co-summary">
            <h3>Order summary</h3>
            <div class="co-plan">
              <div><b>{{ plan?.name }} plan</b><small>{{ limitText(plan?.maxEmployees ?? 0) }} · monthly</small></div>
              <strong>{{ peso(reg.amount) }}</strong>
            </div>
            <dl class="co-dl">
              <div><dt>Company</dt><dd>{{ reg.company }}</dd></div>
              <div><dt>Admin</dt><dd>{{ reg.name }}</dd></div>
              <div><dt>Email</dt><dd>{{ reg.email }}</dd></div>
              <div><dt>Billing</dt><dd>Every month, same date</dd></div>
            </dl>
            <div class="co-total"><span>Total today</span><strong>{{ peso(reg.amount) }}</strong></div>
            <p class="co-note"><ShieldCheck :size="15" /> No automatic charges. Each month we send a new payment link.</p>
            <NuxtLink to="/site/signup" class="co-change">Change plan or details</NuxtLink>
          </aside>
        </div>

        <!-- ================= PAID ================= -->
        <div v-else-if="status === 'paid'" key="paid" class="co-result">
          <div class="rw-card co-card co-success">
            <span class="co-success__icon"><CheckCircle2 :size="40" /></span>
            <h1>Payment successful</h1>
            <p>Thank you! We received <b>{{ peso(reg.amount) }}</b> for your <b>{{ plan?.name }}</b> plan.</p>

            <div class="co-activated">
              <div class="co-activated__head"><CalendarCheck :size="18" /> Account activated</div>
              <dl class="co-dl">
                <div><dt>Company</dt><dd>{{ reg.company }}</dd></div>
                <div><dt>Plan</dt><dd>{{ plan?.name }} · {{ peso(reg.amount) }}/month</dd></div>
                <div><dt>Reference</dt><dd>{{ reg.ref }}</dd></div>
                <div><dt>Paid with</dt><dd>{{ reg.method }}</dd></div>
                <div><dt>Subscription start</dt><dd>{{ fmtDate(reg.paidAt) }}</dd></div>
                <div><dt>Next renewal</dt><dd>{{ fmtDate(reg.renewsAt) }}</dd></div>
              </dl>
              <p class="co-mail"><Mail :size="15" /> Welcome email and receipt sent to <b>{{ reg.email }}</b>.</p>
            </div>

            <button type="button" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" @click="goToLogin">
              Log in to your HRIS dashboard <ArrowRight :size="18" />
            </button>
            <small class="co-foot">Sign in with <b>{{ reg.email }}</b> and the password you created.</small>
          </div>
        </div>

        <!-- ================= FAILED / EXPIRED ================= -->
        <div v-else key="failed" class="co-result">
          <div class="rw-card co-card co-failed">
            <span class="co-failed__icon"><AlertTriangle :size="36" /></span>
            <h1>{{ status === 'expired' ? 'Payment link expired' : 'Payment failed' }}</h1>
            <p v-if="status === 'expired'">The payment link for <b>{{ reg.ref }}</b> expired before the payment was made. No money was taken.</p>
            <p v-else>The payment for <b>{{ reg.ref }}</b> did not go through. No money was taken. Please try again or use another payment method.</p>
            <div class="co-failed__actions">
              <button type="button" class="rw-btn rw-btn--primary rw-btn--lg" @click="tryAgain"><RotateCcw :size="18" /> Try again</button>
              <NuxtLink to="/site/contact" class="rw-btn rw-btn--secondary rw-btn--lg">Contact support</NuxtLink>
            </div>
            <small class="co-foot">Your registration is saved. Trying again makes a new payment link.</small>
          </div>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.co { padding: 36px 0 88px; }
.co__wrap { max-width: 1120px; }

/* steps */
.co-steps { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 26px; margin: 0 0 26px; padding: 0; list-style: none; }
.co-steps li { display: flex; align-items: center; gap: 8px; color: var(--text-muted); font-size: 14px; font-weight: 600; }
.co-steps li span { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; border: 1px solid var(--border); background: var(--bg-card); font-size: 12px; }
.co-steps li.done { color: var(--green); }
.co-steps li.done span { border-color: transparent; background: var(--green-soft); color: var(--green); }
.co-steps li.on { color: var(--primary); }
.co-steps li.on span { border-color: var(--primary); background: var(--primary); color: #fff; }

.co-grid { display: grid; grid-template-columns: 1.2fr .8fr; gap: 24px; align-items: start; }
.co-card { padding: 28px; }

/* pay */
.co-hitpay { display: flex; align-items: center; justify-content: space-between; margin: -4px 0 18px; padding-bottom: 14px; border-bottom: 1px solid var(--border-soft); }
.co-hitpay__logo { padding: 4px 10px; border-radius: 8px; background: linear-gradient(135deg, #5b21b6, #7c3aed); color: #fff; font-size: 14px; font-weight: 800; letter-spacing: .2px; }
.co-hitpay__secure { display: inline-flex; align-items: center; gap: 6px; color: var(--green); font-size: 13px; font-weight: 600; }
.co-pay h1 { margin: 0; font-size: 24px; font-weight: 800; }
.co-sub { margin: 6px 0 18px; color: var(--text-secondary); font-size: 14px; line-height: 1.6; }

.co-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 5px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card-soft); }
.co-tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 38px; border: 0; border-radius: 8px; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
.co-tabs button.on { background: var(--bg-card); color: var(--primary); box-shadow: var(--shadow); }

.co-qr { display: flex; flex-direction: column; align-items: center; gap: 12px; margin: 22px 0 6px; }
.co-qr__frame { position: relative; width: 236px; height: 236px; padding: 14px; border: 1px solid var(--border); border-radius: 18px; background: #fff; box-shadow: 0 10px 30px rgba(16, 24, 40, .1); }
.co-qr__frame svg { display: block; width: 100%; height: 100%; }
.co-qr__frame::before, .co-qr__frame::after { content: ''; position: absolute; left: 10px; right: 10px; height: 2px; background: linear-gradient(90deg, transparent, #327cff, transparent); animation: co-scan 2.4s ease-in-out infinite; }
.co-qr__frame::after { animation-delay: 1.2s; opacity: .5; }
.co-qr__frame.confirming::before, .co-qr__frame.confirming::after { display: none; }
.co-qr__overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 18px; background: rgba(255, 255, 255, .92); color: #0b1b33; font-size: 14px; font-weight: 700; }
.co-qr__hint { max-width: 340px; margin: 0; color: var(--text-secondary); font-size: 13px; text-align: center; }
@keyframes co-scan { 0%, 100% { top: 12px; } 50% { top: calc(100% - 14px); } }

.co-cardpay { display: flex; flex-direction: column; align-items: center; gap: 12px; margin: 22px 0 6px; padding: 22px; border: 1px dashed var(--border); border-radius: 14px; color: var(--primary); text-align: center; }
.co-cardpay p { margin: 0; color: var(--text-secondary); font-size: 14px; line-height: 1.6; }

.co-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 18px; }
.co-meta div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); text-align: center; }
.co-meta small { display: block; color: var(--text-muted); font-size: 12px; }
.co-meta b { display: inline-flex; align-items: center; gap: 5px; margin-top: 2px; color: var(--text-primary); font-size: 15px; }
.co-meta .warn b { color: var(--red); }

.co-waiting { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 16px 0 0; color: var(--text-secondary); font-size: 13px; }
.co-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--orange); animation: co-pulse 1.4s ease-in-out infinite; }
@keyframes co-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, .5); } 50% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); } }

.co-sample { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-top: 18px; padding: 10px 12px; border: 1px dashed var(--orange); border-radius: 12px; background: var(--orange-soft); }
.co-sample > span { display: inline-flex; align-items: center; gap: 6px; color: var(--orange); font-size: 12px; font-weight: 700; }
.co-sample > div { display: flex; gap: 8px; }

/* summary */
.co-summary h3 { margin: 0 0 14px; font-size: 17px; }
.co-plan { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px; border: 1px solid color-mix(in srgb, var(--primary) 35%, var(--border)); border-radius: 12px; background: var(--primary-soft); }
.co-plan b { display: block; font-size: 15px; }
.co-plan small { color: var(--text-secondary); font-size: 12px; }
.co-plan strong { font-size: 18px; }
.co-dl { display: grid; gap: 10px; margin: 16px 0 0; }
.co-dl div { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
.co-dl dt { color: var(--text-muted); }
.co-dl dd { margin: 0; color: var(--text-primary); font-weight: 600; text-align: right; overflow-wrap: anywhere; }
.co-total { display: flex; justify-content: space-between; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border-soft); font-size: 15px; font-weight: 700; }
.co-total strong { font-size: 20px; }
.co-note { display: flex; align-items: flex-start; gap: 8px; margin: 14px 0 0; color: var(--text-secondary); font-size: 13px; line-height: 1.5; }
.co-note svg { flex-shrink: 0; margin-top: 2px; color: var(--green); }
.co-change { display: inline-block; margin-top: 14px; color: var(--primary); font-size: 13px; font-weight: 600; }

/* results */
.co-result { display: grid; place-items: center; }
.co-success, .co-failed, .co-empty { display: flex; flex-direction: column; align-items: center; gap: 12px; width: min(620px, 100%); text-align: center; }
.co-success h1, .co-failed h1, .co-empty h2 { margin: 4px 0 0; font-size: 26px; font-weight: 800; }
.co-success > p, .co-failed > p, .co-empty > p { max-width: 460px; margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }
.co-success__icon { display: grid; place-items: center; width: 84px; height: 84px; border-radius: 50%; background: var(--green-soft); color: var(--green); box-shadow: 0 0 0 12px color-mix(in srgb, var(--green) 8%, transparent); animation: co-pop .55s cubic-bezier(.34, 1.56, .64, 1); }
.co-activated { width: 100%; margin: 10px 0 6px; padding: 18px; border: 1px solid color-mix(in srgb, var(--green) 35%, var(--border)); border-radius: 14px; background: color-mix(in srgb, var(--green) 6%, var(--bg-card)); text-align: left; }
.co-activated__head { display: flex; align-items: center; gap: 8px; color: var(--green); font-size: 15px; font-weight: 800; }
.co-activated .co-dl { margin-top: 12px; }
.co-mail { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; padding-top: 12px; border-top: 1px solid var(--border-soft); color: var(--text-secondary); font-size: 13px; }
.co-foot { color: var(--text-muted); font-size: 12px; }
.co-failed__icon, .co-empty__icon { display: grid; place-items: center; width: 80px; height: 80px; border-radius: 50%; background: var(--red-soft); color: var(--red); box-shadow: 0 0 0 12px color-mix(in srgb, var(--red) 7%, transparent); }
.co-empty__icon { background: var(--orange-soft); color: var(--orange); box-shadow: none; }
.co-failed__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 6px; }
@keyframes co-pop { from { transform: scale(.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }

.co-spin { width: 16px; height: 16px; border: 2px solid rgba(11, 27, 51, .2); border-top-color: #0b1b33; border-radius: 50%; animation: co-rot .7s linear infinite; }
.co-spin--light { border-color: rgba(255, 255, 255, .4); border-top-color: #fff; }
@keyframes co-rot { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .co-qr__frame::before, .co-qr__frame::after, .co-dot { animation: none; }
}
@media (max-width: 900px) {
  .co-grid { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .co-card { padding: 20px; }
  .co-meta { grid-template-columns: 1fr 1fr; }
  .co-meta div:last-child { grid-column: 1 / -1; }
  .co-qr__frame { width: 210px; height: 210px; }
  .co-failed__actions .rw-btn { flex: 1; }
}
</style>
