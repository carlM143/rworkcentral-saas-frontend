<!--
  Admin › Billing: the company's own subscription, from the API.
  Plan, employees used, next payment, plans (request a change), payment history, how to pay.
-->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowUpRight, Building2, CalendarClock, Check, CheckCircle2, Clock, CreditCard, Loader2,
  Lock, ReceiptText, ShieldCheck, Users, X,
} from 'lucide-vue-next'
import { billingErrorMessage, useTenantBilling, type BillingPlan } from '~/composables/saas/useTenantBilling'
import { fmtDate, peso } from '~/composables/saas/useSaasData'
import '~/assets/css/saas.css'

definePageMeta({ layout: 'admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const route = useRoute()
const billing = useTenantBilling()
const { state, data, plan, plans, payments, pendingRequest, nextPayment, paymentInstructions, employeesUsed, limit, atLimit, usagePct, usageView } = billing

onMounted(() => { billing.refresh() })

// Sent here from Add Employee when the plan is full
const limitReached = computed(() => route.query.limit === 'reached' && atLimit.value)

const STATUS: Record<string, { label: string, tone: string }> = {
  active: { label: 'Active', tone: 'green' },
  pending: { label: 'Awaiting payment', tone: 'purple' },
  ended: { label: 'Ended', tone: 'red' },
}
const statusInfo = computed(() => STATUS[data.value?.status ?? ''] ?? { label: data.value?.status ?? '', tone: 'blue' })
const slotsLeft = computed(() => Math.max(0, limit.value - employeesUsed.value))
const periodText = (from: string, to: string) => `${fmtDate(from)} – ${fmtDate(to)}`

// ---------- how to pay ----------
const payOpen = ref(false)

// ---------- request a plan ----------
const switching = ref<number | null>(null)
const sending = ref(false)
const target = computed<BillingPlan | null>(() => plans.value.find(p => p.id === switching.value) ?? null)
const tooSmall = computed(() => !!target.value && target.value.max_employees > 0 && employeesUsed.value > target.value.max_employees)
const isUpgrade = (p: BillingPlan) => p.effective_price > (plan.value?.effective_price ?? 0)
const limitLabel = (max: number) => (max > 0 ? `Up to ${max} employees` : 'Unlimited employees')

const confirmRequest = async () => {
  if (!target.value || tooSmall.value || sending.value) return
  sending.value = true
  try {
    const name = target.value.name
    await billing.requestPlan(target.value.id)
    toast.success?.('Plan requested', `We received your request for ${name}. We will contact you to confirm.`)
    switching.value = null
  } catch (error) {
    toast.error?.('Could not send request', billingErrorMessage(error, 'Please try again.'))
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="billing">
    <div class="rw-page-head">
      <div>
        <h2>Billing</h2>
        <p>Your RWorkCentral plan, payments and plan changes.</p>
      </div>
      <button v-if="data" type="button" class="rw-btn rw-btn--primary" @click="payOpen = true"><CreditCard :size="18" /> How to pay</button>
    </div>

    <div v-if="!data && state.loading" class="rw-card state"><Loader2 :size="32" class="spin" /><span>Loading billing…</span></div>

    <div v-else-if="!data" class="rw-card state" role="alert">
      <b>We could not load your billing</b>
      <span>Please check your connection and try again.</span>
      <button type="button" class="rw-btn rw-btn--primary" @click="billing.refresh()">Retry</button>
    </div>

    <template v-else>
      <div v-if="data.status === 'pending'" class="welcome-alert" role="status">
        <CreditCard :size="20" />
        <div>
          <b>Welcome to RWorkCentral!</b>
          <p>Your account opens once your first payment is confirmed. See how to pay below.</p>
        </div>
        <button type="button" class="rw-btn rw-btn--primary rw-btn--sm" @click="payOpen = true">How to pay</button>
      </div>

      <div v-if="limitReached" class="limit-alert" role="alert">
        <Users :size="20" />
        <div>
          <b>Employee limit reached</b>
          <p>Your {{ plan?.name }} plan allows up to {{ limit }} employees. Request a bigger plan below to add new employees.</p>
        </div>
      </div>

      <!-- SUMMARY -->
      <div class="top">
        <article class="rw-card sub" :class="`tone-${statusInfo.tone}`">
          <template v-if="plan">
            <div class="sub__head">
              <span class="sub__icon"><Building2 :size="22" /></span>
              <div>
                <small>Current plan</small>
                <h3>{{ plan.name }} <span class="rw-badge" :class="`rw-badge--${statusInfo.tone}`">{{ statusInfo.label }}</span></h3>
              </div>
              <div class="sub__price"><b>{{ peso(plan.effective_price) }}</b><span>/ month</span></div>
            </div>

            <div class="sub__grid">
              <div>
                <small><CalendarClock :size="14" /> Paid until</small>
                <b>{{ fmtDate(data.paid_until ?? undefined) }}</b>
                <span>{{ data.status === 'active' ? 'Your access is active' : statusInfo.label }}</span>
              </div>
              <div>
                <small><ReceiptText :size="14" /> Next payment</small>
                <b>{{ nextPayment ? peso(nextPayment.amount) : '—' }}</b>
                <span>{{ nextPayment ? `due ${fmtDate(nextPayment.due_on)}` : 'Nothing scheduled' }}</span>
              </div>
            </div>

            <div v-if="data.access !== 'open'" class="sub__alert red"><Lock :size="16" /> Access is limited until your payment is confirmed.</div>

            <div class="sub__actions">
              <button type="button" class="rw-btn rw-btn--primary" @click="payOpen = true"><CreditCard :size="17" /> How to pay</button>
              <a href="#plans" class="rw-btn rw-btn--secondary">Change plan</a>
            </div>
          </template>
          <template v-else>
            <div class="sub__head">
              <span class="sub__icon"><Building2 :size="22" /></span>
              <div>
                <small>Current plan</small>
                <h3>No plan assigned — contact us</h3>
              </div>
            </div>
            <p class="rw-hint">No plan is set for {{ data.company_name }} yet. Choose one below or contact us.</p>
          </template>
        </article>

        <article class="rw-card usage">
          <div class="usage__head"><span class="usage__icon"><Users :size="20" /></span><div><small>Employees used</small><h3>{{ employeesUsed }} <span>of {{ limit > 0 ? limit : 'unlimited' }}</span></h3></div></div>
          <div class="rw-meter"><span :class="{ warn: usagePct >= 85 && usagePct < 100, full: usagePct >= 100 }" :style="{ width: `${usagePct}%` }" /></div>
          <p v-if="atLimit" class="usage__msg red">You reached your plan's limit. Adding employees is blocked until you move to a bigger plan.</p>
          <p v-else-if="limit > 0 && usagePct >= 85" class="usage__msg orange">Almost full: {{ slotsLeft }} slot(s) left.</p>
          <p v-else-if="limit > 0" class="usage__msg">{{ slotsLeft }} slot(s) left{{ plan ? ` on ${plan.name}` : '' }}.</p>
          <p v-else class="usage__msg">{{ usageView.label }}{{ plan ? ` on ${plan.name}` : '' }}.</p>
          <ul v-if="plan" class="usage__mods">
            <li v-for="m in plan.modules" :key="m"><Check :size="14" :stroke-width="2.6" /> {{ m }}</li>
          </ul>
        </article>
      </div>

      <!-- PLANS -->
      <section id="plans" class="rw-card block">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Plans</h3><p class="rw-card__sub">Request a plan and we will confirm it with you. Nothing changes until we do.</p></div></div>
        <div class="plans">
          <article v-for="p in plans" :key="p.id" class="plan" :class="{ current: p.is_current }">
            <div class="plan__top"><h4>{{ p.name }}</h4><span v-if="p.is_current" class="rw-badge rw-badge--blue rw-badge--plain">Current</span></div>
            <p class="plan__price"><b>{{ peso(p.effective_price) }}</b> / month<template v-if="p.is_discount_active"> <s>{{ peso(p.price) }}</s> <em class="plan__off">{{ p.discount_label || `${p.discount_percent}% off` }}</em></template></p>
            <p class="plan__limit">{{ limitLabel(p.max_employees) }} · {{ p.modules.length }} modules</p>
            <span v-if="p.is_current" class="plan__here"><CheckCircle2 :size="16" /> Your plan</span>
            <span v-else-if="pendingRequest?.to_plan_id === p.id" class="plan__req"><Clock :size="16" /> Requested</span>
            <button
              v-else type="button" class="rw-btn rw-btn--sm rw-btn--block"
              :class="isUpgrade(p) ? 'rw-btn--primary' : 'rw-btn--secondary'"
              @click="switching = p.id"
            >
              Request this plan <ArrowUpRight :size="15" />
            </button>
          </article>
        </div>
      </section>

      <!-- PAYMENTS -->
      <section class="rw-card block">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Payment history</h3><p class="rw-card__sub">Payments we recorded for your company.</p></div></div>
        <div class="rw-table-wrap">
          <table class="rw-table">
            <thead><tr><th>Period</th><th>Paid on</th><th>Method</th><th class="rw-right">Amount</th></tr></thead>
            <tbody>
              <tr v-for="pay in payments" :key="pay.id">
                <td class="rw-td-main"><span class="rw-cell-main">{{ periodText(pay.period_start, pay.period_end) }}</span><span class="rw-cell-sub">{{ pay.months }} month{{ pay.months === 1 ? '' : 's' }}</span></td>
                <td data-label="Paid on">{{ fmtDate(pay.paid_at) }}</td>
                <td data-label="Method">{{ pay.method || '—' }}<span v-if="pay.reference" class="rw-cell-sub">Ref {{ pay.reference }}</span></td>
                <td data-label="Amount" class="rw-right"><b>{{ peso(pay.amount) }}</b></td>
              </tr>
            </tbody>
          </table>
          <div v-if="!payments.length" class="rw-empty"><ReceiptText :size="28" /><p>No payments yet.</p></div>
        </div>
      </section>

      <section class="howpay">
        <ShieldCheck :size="22" />
        <p>
          You pay each bill yourself; nothing is charged automatically. When your subscription is unpaid after its due date,
          access is paused for the whole company until it is paid. Your data is kept.
        </p>
      </section>
    </template>

    <!-- HOW TO PAY MODAL -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="payOpen" class="rw-overlay" @mousedown.self="payOpen = false">
          <div class="rw-modal">
            <div class="rw-modal__head">
              <div><h3>How to pay</h3><p>{{ nextPayment ? `${peso(nextPayment.amount)} due ${fmtDate(nextPayment.due_on)}` : 'Payment instructions' }}</p></div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="payOpen = false"><X :size="18" /></button>
            </div>
            <div class="rw-modal__body">
              <p class="instructions">{{ paymentInstructions }}</p>
            </div>
            <div class="rw-modal__foot">
              <button type="button" class="rw-btn rw-btn--primary" @click="payOpen = false">Done</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- REQUEST PLAN MODAL -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="target" class="rw-overlay" @mousedown.self="switching = null">
          <div class="rw-modal">
            <div class="rw-modal__head">
              <div><h3>Request {{ target.name }}?</h3><p>{{ peso(target.effective_price) }} / month · {{ limitLabel(target.max_employees).toLowerCase() }}</p></div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="switching = null"><X :size="18" /></button>
            </div>
            <div class="rw-modal__body">
              <p v-if="tooSmall" class="sub__alert red">You have {{ employeesUsed }} employees, more than {{ target.name }} allows ({{ target.max_employees }}). Deactivate some employees first or choose a bigger plan.</p>
              <p v-else class="rw-hint">We will review your request and contact you. Your plan changes only after we confirm it.</p>
            </div>
            <div class="rw-modal__foot">
              <button type="button" class="rw-btn rw-btn--secondary" @click="switching = null">Cancel</button>
              <button type="button" class="rw-btn rw-btn--primary" :disabled="tooSmall || sending" @click="confirmRequest">{{ sending ? 'Sending…' : 'Send request' }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.plan__price s { color: var(--text-muted); font-size: 12px; }
.plan__off { padding: 2px 7px; border-radius: 999px; background: rgba(249, 115, 22, .14); color: #f97316; font-size: 11px; font-style: normal; font-weight: 700; }
.welcome-alert { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; padding: 16px 18px; border: 1px solid color-mix(in srgb, var(--primary) 35%, var(--border)); border-radius: 14px; background: var(--primary-soft); color: var(--primary); }
.welcome-alert > div { flex: 1; min-width: 0; }
.welcome-alert b { display: block; color: var(--text-primary); font-size: 15px; }
.welcome-alert p { margin: 2px 0 0; color: var(--text-secondary); font-size: 13px; line-height: 1.6; }
@media (max-width: 640px) { .welcome-alert { flex-wrap: wrap; } .welcome-alert .rw-btn { width: 100%; } }
.billing { width: 100%; max-width: 1660px; margin: 0 auto; }
.limit-alert { display: flex; gap: 12px; margin-bottom: 16px; padding: 14px 16px; border: 1px solid color-mix(in srgb, var(--red) 45%, var(--border)); border-radius: 12px; background: var(--red-soft); color: var(--red); animation: shake .45s ease; }
.limit-alert svg { flex-shrink: 0; margin-top: 2px; }
.limit-alert b { font-size: 15px; }
.limit-alert p { margin: 3px 0 0; color: var(--text-primary); font-size: 14px; }
@keyframes shake { 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }
.top { display: grid; grid-template-columns: 1.5fr 1fr; gap: 16px; margin-bottom: 16px; }
.block { margin-bottom: 16px; }

.sub { padding: 22px; border-top: 4px solid var(--primary); }
.sub.tone-purple { border-top-color: var(--purple); }
.sub.tone-green { border-top-color: var(--green); }
.sub.tone-orange { border-top-color: var(--orange); }
.sub.tone-red { border-top-color: var(--red); }
.sub__head { display: flex; align-items: center; gap: 14px; }
.sub__head > div:nth-child(2) { flex: 1; min-width: 0; }
.sub__head small, .usage__head small { color: var(--text-muted); font-size: 13px; font-weight: 600; }
.sub__head h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 2px 0 0; color: var(--text-primary); font-size: 22px; font-weight: 800; }
.sub__icon, .usage__icon { display: grid; flex-shrink: 0; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: var(--primary-soft); color: var(--primary); }
.sub__price { text-align: right; }
.sub__price b { display: block; color: var(--text-primary); font-size: 24px; font-weight: 800; }
.sub__price span { color: var(--text-secondary); font-size: 13px; }
.sub__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 20px; }
.sub__grid > div { padding: 14px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.sub__grid small { display: inline-flex; align-items: center; gap: 5px; color: var(--text-muted); font-size: 12px; font-weight: 600; }
.sub__grid b { display: block; margin: 3px 0; color: var(--text-primary); font-size: 18px; }
.sub__grid span { color: var(--text-secondary); font-size: 13px; }
.sub__alert { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; padding: 11px 13px; border-radius: 10px; font-size: 14px; font-weight: 600; }
.sub__alert.red { background: var(--red-soft); color: var(--red); }
.sub__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }

.usage { display: flex; flex-direction: column; gap: 14px; padding: 22px; }
.usage__head { display: flex; align-items: center; gap: 14px; }
.usage__head h3 { margin: 2px 0 0; color: var(--text-primary); font-size: 26px; font-weight: 800; }
.usage__head h3 span { color: var(--text-muted); font-size: 15px; font-weight: 600; }
.usage__msg { margin: 0; color: var(--text-secondary); font-size: 14px; }
.usage__msg.red { color: var(--red); font-weight: 600; }
.usage__msg.orange { color: var(--orange); font-weight: 600; }
.usage__mods { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; margin: 0; padding: 14px 0 0; border-top: 1px solid var(--border-soft); list-style: none; }
.usage__mods li { display: flex; align-items: center; gap: 6px; color: var(--text-secondary); font-size: 13px; }
.usage__mods svg { flex-shrink: 0; color: var(--green); }

.plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; padding: 20px; }
.plan { display: flex; flex-direction: column; gap: 6px; padding: 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card-soft); }
.plan.current { border: 2px solid var(--primary); background: var(--primary-soft); }
.plan__top { display: flex; align-items: center; justify-content: space-between; }
.plan h4 { margin: 0; color: var(--text-primary); font-size: 17px; }
.plan__price { margin: 0; color: var(--text-secondary); font-size: 14px; }
.plan__price b { color: var(--text-primary); font-size: 22px; }
.plan__limit { margin: 0 0 8px; color: var(--text-secondary); font-size: 13px; }
.plan__here { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; margin-top: auto; color: var(--primary); font-size: 14px; font-weight: 700; }
.plan .rw-btn { margin-top: auto; }

.howpay { display: flex; gap: 14px; margin-bottom: 16px; padding: 16px 18px; border: 1px dashed var(--border); border-radius: 14px; color: var(--text-secondary); }
.howpay svg { flex-shrink: 0; color: var(--green); }
.howpay p { margin: 0; font-size: 14px; line-height: 1.7; }
.howpay b { color: var(--text-primary); }


.instructions { margin: 0; padding: 14px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); color: var(--text-primary); font-size: 14px; line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; }
.plan__req { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; margin-top: auto; color: var(--orange); font-size: 14px; font-weight: 700; }
.state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 48px 20px; text-align: center; color: var(--text-secondary); }
.state b { color: var(--text-primary); font-size: 17px; }
.spin { color: var(--primary); animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 1100px) { .top { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .sub, .usage { padding: 16px; }
  .sub__head { flex-wrap: wrap; }
  .sub__price { width: 100%; text-align: left; }
  .sub__grid { grid-template-columns: 1fr; }
  .sub__actions .rw-btn { flex: 1; }
  .plans { padding: 14px; }
  .usage__mods { grid-template-columns: 1fr; }
}
</style>
