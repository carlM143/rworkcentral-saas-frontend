<!--
  Website › Checkout (step 3 of the subscription flow)
  Choose a plan → Register → Pay via HitPay → Account activated → Log in

  States: pay ("Continue to HitPay") · paid (Payment successful + Account activated)
          · failed (error + Try again).

  The customer pays on HitPay's own page (HitPay shows the payment options), and the
  money goes straight to the company's HitPay account.

  SAMPLE (frontend only). Later:
  - "Continue to HitPay" calls Laravel, which creates the HitPay payment request and
    returns its URL → window.location.href = url.
  - HitPay sends the payer back here with ?ref=…&status=completed|failed|canceled.
  - The account is opened by the HitPay WEBHOOK (not by this page): this page asks
    Laravel for the status and only shows it.
-->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle, ArrowRight, CalendarCheck, CheckCircle2, ExternalLink, FlaskConical,
  LockKeyhole, Mail, RotateCcw, ShieldCheck,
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

onMounted(() => {
  // Back from HitPay with a status in the URL
  const s = String(route.query.status ?? '')
  if (reg.value?.status === 'pending') {
    if (s === 'completed') flow.markPaid('HitPay')
    else if (s === 'failed' || s === 'canceled') flow.markFailed('failed')
  }
})

// ---------- actions ----------
const redirecting = ref(false)  // "Opening HitPay…"
const atHitPay = ref(false)     // SAMPLE: pretend the customer is on HitPay's page

/** Later: const { url } = await $api.post('/saas/checkout', { ref }); window.location.href = url */
const goToHitPay = async () => {
  redirecting.value = true
  await new Promise(r => setTimeout(r, 1200))
  redirecting.value = false
  atHitPay.value = true
}

/** SAMPLE: what HitPay does when it sends the customer back here. */
const simulateReturn = async (result: 'completed' | 'failed') => {
  atHitPay.value = false
  await router.replace({ path: '/site/checkout', query: { ref: reg.value?.ref, status: result } })
  if (result === 'completed') flow.markPaid('HitPay')
  else flow.markFailed('failed')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const tryAgain = async () => {
  const refNo = flow.retry()
  if (refNo) await router.replace({ path: '/site/checkout', query: { ref: refNo } })
}

const goToLogin = async () => {
  flow.clear()
  await router.push('/auth/login')
}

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

            <h1>Pay with HitPay</h1>
            <p class="co-sub">You will be taken to HitPay's secure page to finish the payment. Your account opens as soon as HitPay confirms it.</p>

            <ol class="co-how">
              <li><span>1</span><div><b>Continue to HitPay</b><small>Opens HitPay's secure payment page.</small></div></li>
              <li><span>2</span><div><b>Choose how to pay and confirm</b><small>HitPay shows the payment options available.</small></div></li>
              <li><span>3</span><div><b>Come back here automatically</b><small>Your HRIS account is activated right away.</small></div></li>
            </ol>

            <div class="co-amount">
              <div><small>Amount to pay</small><strong>{{ peso(reg.amount) }}</strong></div>
              <div><small>Reference</small><b>{{ reg.ref }}</b></div>
            </div>

            <button type="button" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block co-go" :disabled="redirecting || atHitPay" @click="goToHitPay">
              <span v-if="redirecting" class="co-spin co-spin--light" />
              <template v-if="redirecting">Opening HitPay…</template>
              <template v-else>Continue to HitPay <ExternalLink :size="18" /></template>
            </button>
            <p class="co-safe"><LockKeyhole :size="13" /> RWorkCentral never sees or saves your card or e-wallet details.</p>

            <!-- SAMPLE ONLY: until HitPay is connected -->
            <Transition name="rw-fade">
              <div v-if="atHitPay" class="co-sample">
                <span><FlaskConical :size="14" /> Sample only: HitPay is not connected yet. Pick what HitPay sends back:</span>
                <div>
                  <button type="button" class="rw-btn rw-btn--sm rw-btn--success" @click="simulateReturn('completed')">Paid</button>
                  <button type="button" class="rw-btn rw-btn--sm rw-btn--danger" @click="simulateReturn('failed')">Failed / cancelled</button>
                </div>
              </div>
            </Transition>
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
            <p class="co-note"><ShieldCheck :size="15" /> No automatic charges. You renew each month from the Billing page in your HRIS.</p>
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
            <p v-else>The payment for <b>{{ reg.ref }}</b> did not go through or was cancelled on HitPay. No money was taken. Please try again.</p>
            <div class="co-failed__actions">
              <button type="button" class="rw-btn rw-btn--primary rw-btn--lg" @click="tryAgain"><RotateCcw :size="18" /> Try again</button>
              <NuxtLink to="/site/contact" class="rw-btn rw-btn--secondary rw-btn--lg">Contact support</NuxtLink>
            </div>
            <small class="co-foot">Your registration is saved. Trying again opens a new HitPay payment.</small>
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

.co-how { display: grid; gap: 12px; margin: 4px 0 20px; padding: 0; list-style: none; }
.co-how li { display: flex; align-items: flex-start; gap: 12px; }
.co-how li > span { display: grid; flex-shrink: 0; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--primary-soft); color: var(--primary); font-size: 13px; font-weight: 800; }
.co-how b { display: block; font-size: 14px; }
.co-how small { color: var(--text-muted); font-size: 13px; }

.co-amount { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
.co-amount div { padding: 14px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.co-amount small { display: block; color: var(--text-muted); font-size: 12px; }
.co-amount strong { font-size: 24px; font-weight: 800; }
.co-amount b { display: block; margin-top: 6px; font-size: 15px; }

.co-go { gap: 8px; height: 52px; font-size: 16px; }
.co-safe { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 10px 0 0; color: var(--text-muted); font-size: 12px; text-align: center; }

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

@media (max-width: 900px) {
  .co-grid { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .co-card { padding: 20px; }
  .co-amount { grid-template-columns: 1fr; }
  .co-failed__actions .rw-btn { flex: 1; }
}
</style>
