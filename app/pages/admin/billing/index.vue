<!--
  Admin › Billing: the company's own subscription.
  Plan, employees used, next bill, Pay Now (HitPay), change plan, invoices.
  SAMPLE DATA for now (see composables/saas/useTenantBilling.ts).
-->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowUpRight, Building2, CalendarClock, Check, CheckCircle2, CreditCard, FlaskConical, Loader2,
  Lock, ReceiptText, ShieldCheck, Users, X,
} from 'lucide-vue-next'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'
import { INVOICE_STATUS, REMIND_DAYS_BEFORE, TENANT_STATUS, fmtDate, peso, type TenantStatus, limitText, effectivePrice, isDiscountActive } from '~/composables/saas/useSaasData'
import '~/assets/css/saas.css'

definePageMeta({ layout: 'admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const route = useRoute()
const router = useRouter()
// Sent here from Add Employee when the plan is full
const limitReached = computed(() => route.query.limit === 'reached' && atLimit.value)
const billing = useTenantBilling()
const { state, plan, plans, daysLeft, accessEnds, openInvoice, limit, atLimit, usagePct } = billing

const statusInfo = computed(() => TENANT_STATUS[state.status])

const nextLine = computed(() => {
  switch (state.status) {
    case 'pending': return { label: 'First payment', date: state.paidUntil, hint: 'Pay to activate your account' }
    case 'active': return { label: 'Paid until', date: state.paidUntil, hint: `Next bill is sent ${REMIND_DAYS_BEFORE} days before` }
    case 'due': return { label: 'Payment due', date: state.paidUntil, hint: `${Math.max(0, daysLeft.value)} day(s) left` }
    case 'grace': return { label: 'Overdue since', date: state.paidUntil, hint: `Access pauses on ${fmtDate(accessEnds.value)}` }
    default: return { label: 'Unpaid since', date: state.paidUntil, hint: 'Access is paused until paid' }
  }
})

// ---------- Pay now (HitPay) ----------
const payOpen = ref(false)
const payStep = ref<'review' | 'redirect' | 'done'>('review')
const methods = ['GCash', 'Maya', 'QR Ph', 'Card']
const openPay = () => { payStep.value = 'review'; payOpen.value = true }
const continueToHitPay = async () => {
  payStep.value = 'redirect'
  const ref = openInvoice.value?.number ?? ''
  // Later: POST /admin/billing/invoices/{ref}/pay → Laravel creates the HitPay
  // payment request and returns its checkout URL → window.location.href = url.
  // HitPay then sends the payer back to /admin/billing/payment?status=…&ref=…
  // SAMPLE: go straight to the "successful" result page.
  await new Promise(r => setTimeout(r, 1400))
  payOpen.value = false
  await router.push({ path: '/admin/billing/payment', query: { status: 'completed', ref } })
}

// "Try again" on the failed page comes back with ?pay=1
onMounted(() => {
  if (route.query.pay === '1' && openInvoice.value) openPay()
})

// ---------- change plan ----------
const switching = ref<string | null>(null)
const target = computed(() => plans.value.find(p => p.id === switching.value) ?? null)
const tooSmall = computed(() => !!target.value && target.value.maxEmployees > 0 && state.employees > target.value.maxEmployees)
const confirmSwitch = () => {
  if (!target.value || tooSmall.value) return
  billing.changePlan(target.value.id)
  toast.success?.('Plan changed', `You are now on ${target.value.name}. The new price applies on your next bill.`)
  switching.value = null
}

// ---------- preview (sample only) ----------
const previewLabels: Record<TenantStatus, string> = {
  pending: 'Awaiting first payment', active: 'Active (paid)', due: 'Bill due', grace: 'Grace period', suspended: 'No access',
}
const setEmployees = (atMax: boolean) => {
  const max = limit.value || 300 // unlimited plan: sample numbers only
  state.employees = atMax ? max : Math.max(1, Math.round(max * 0.19))
}
</script>

<template>
  <section class="billing">
    <div class="rw-page-head">
      <div>
        <h2>Billing</h2>
        <p>Your RWorkCentral plan, monthly bills and payments.</p>
      </div>
      <button v-if="openInvoice" type="button" class="rw-btn rw-btn--primary" @click="openPay"><CreditCard :size="18" /> Pay {{ peso(openInvoice.amount) }}</button>
    </div>

    <div v-if="state.status === 'pending'" class="welcome-alert" role="status">
      <CreditCard :size="20" />
      <div>
        <b>Welcome to RWorkCentral!</b>
        <p>Pay your first bill to activate your account. Everything opens for your company as soon as the payment goes through.</p>
      </div>
      <button v-if="openInvoice" type="button" class="rw-btn rw-btn--primary rw-btn--sm" @click="openPay">Pay {{ peso(openInvoice.amount) }}</button>
    </div>

    <div v-if="limitReached" class="limit-alert" role="alert">
      <Users :size="20" />
      <div>
        <b>Employee limit reached</b>
        <p>Your {{ plan?.name }} plan allows up to {{ limit }} employees. Upgrade to a bigger plan below to add new employees.</p>
      </div>
    </div>

    <!-- SUMMARY -->
    <div class="top">
      <article class="rw-card sub" :class="`tone-${statusInfo.tone}`">
        <div class="sub__head">
          <span class="sub__icon"><Building2 :size="22" /></span>
          <div>
            <small>Current plan</small>
            <h3>{{ plan?.name }} <span class="rw-badge" :class="`rw-badge--${statusInfo.tone}`">{{ statusInfo.label }}</span></h3>
          </div>
          <div class="sub__price"><b>{{ peso(plan?.price ?? 0) }}</b><span>/ month</span></div>
        </div>

        <div class="sub__grid">
          <div>
            <small><CalendarClock :size="14" /> {{ nextLine.label }}</small>
            <b>{{ fmtDate(nextLine.date) }}</b>
            <span>{{ nextLine.hint }}</span>
          </div>
          <div>
            <small><ReceiptText :size="14" /> Amount due</small>
            <b>{{ openInvoice ? peso(openInvoice.amount) : '₱0' }}</b>
            <span>{{ openInvoice ? `${openInvoice.number} · due ${fmtDate(openInvoice.dueAt)}` : 'Nothing to pay right now' }}</span>
          </div>
        </div>

        <div v-if="state.status === 'suspended'" class="sub__alert red"><Lock :size="16" /> Access is paused for your whole company. Pay now to restore it right away.</div>
        <div v-else-if="state.status === 'grace'" class="sub__alert red"><Lock :size="16" /> Access pauses on {{ fmtDate(accessEnds) }} if the bill stays unpaid.</div>

        <div class="sub__actions">
          <button v-if="openInvoice" type="button" class="rw-btn rw-btn--primary" @click="openPay"><CreditCard :size="17" /> Pay now</button>
          <a href="#plans" class="rw-btn rw-btn--secondary">Change plan</a>
        </div>
      </article>

      <article class="rw-card usage">
        <div class="usage__head"><span class="usage__icon"><Users :size="20" /></span><div><small>Employees used</small><h3>{{ state.employees }} <span>of {{ limit > 0 ? limit : 'unlimited' }}</span></h3></div></div>
        <div class="rw-meter"><span :class="{ warn: usagePct >= 85 && usagePct < 100, full: usagePct >= 100 }" :style="{ width: `${usagePct}%` }" /></div>
        <p v-if="atLimit" class="usage__msg red">You reached your plan's limit. Adding employees is blocked until you move to a bigger plan.</p>
        <p v-else-if="usagePct >= 85" class="usage__msg orange">Almost full: {{ limit - state.employees }} slot(s) left.</p>
        <p v-else-if="limit > 0" class="usage__msg">{{ limit - state.employees }} slot(s) left on {{ plan?.name }}.</p>
        <p v-else class="usage__msg">No employee limit on {{ plan?.name }}.</p>
        <ul class="usage__mods">
          <li v-for="m in plan?.modules" :key="m"><Check :size="14" :stroke-width="2.6" /> {{ m }}</li>
        </ul>
      </article>
    </div>

    <!-- PLANS -->
    <section id="plans" class="rw-card block">
      <div class="rw-card__head"><div><h3 class="rw-card__title">Plans</h3><p class="rw-card__sub">Switching applies from your next bill. No refunds or charges are made right away.</p></div></div>
      <div class="plans">
        <article v-for="p in plans" :key="p.id" class="plan" :class="{ current: p.id === state.planId }">
          <div class="plan__top"><h4>{{ p.name }}</h4><span v-if="p.id === state.planId" class="rw-badge rw-badge--blue rw-badge--plain">Current</span></div>
          <p class="plan__price"><b>{{ peso(effectivePrice(p)) }}</b> / month<template v-if="isDiscountActive(p)"> <s>{{ peso(p.price) }}</s> <em class="plan__off">{{ p.discount!.percent }}% off</em></template></p>
          <p class="plan__limit">{{ limitText(p.maxEmployees) }} · {{ p.modules.length }} modules</p>
          <button
            v-if="p.id !== state.planId" type="button" class="rw-btn rw-btn--sm rw-btn--block"
            :class="p.price > (plan?.price ?? 0) ? 'rw-btn--primary' : 'rw-btn--secondary'"
            @click="switching = p.id"
          >
            {{ p.price > (plan?.price ?? 0) ? 'Upgrade' : 'Switch' }} to {{ p.name }} <ArrowUpRight :size="15" />
          </button>
          <span v-else class="plan__here"><CheckCircle2 :size="16" /> Your plan</span>
        </article>
      </div>
    </section>

    <!-- INVOICES -->
    <section class="rw-card block">
      <div class="rw-card__head"><div><h3 class="rw-card__title">Invoices</h3><p class="rw-card__sub">Bills are sent by email and here, {{ REMIND_DAYS_BEFORE }} days before the due date.</p></div></div>
      <div class="rw-table-wrap">
        <table class="rw-table">
          <thead><tr><th>Invoice</th><th>Due date</th><th>Status</th><th class="rw-right">Amount</th><th class="rw-right">Action</th></tr></thead>
          <tbody>
            <tr v-for="i in state.invoices" :key="i.number">
              <td class="rw-td-main"><span class="rw-cell-main">{{ i.number }}</span><span class="rw-cell-sub">{{ i.period }}</span></td>
              <td data-label="Due date">{{ fmtDate(i.dueAt) }}<span v-if="i.paidAt" class="rw-cell-sub">Paid {{ fmtDate(i.paidAt) }} · {{ i.method }}</span></td>
              <td data-label="Status"><span class="rw-badge" :class="`rw-badge--${INVOICE_STATUS[i.status].tone}`">{{ INVOICE_STATUS[i.status].label }}</span></td>
              <td data-label="Amount" class="rw-right"><b>{{ peso(i.amount) }}</b></td>
              <td data-label="Action" class="rw-right">
                <button v-if="i.status === 'open' || i.status === 'overdue'" type="button" class="rw-btn rw-btn--primary rw-btn--sm" @click="openPay">Pay now</button>
                <span v-else class="rw-hint">Receipt sent by email</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!state.invoices.length" class="rw-empty"><ReceiptText :size="28" /><p>No invoices yet.</p></div>
      </div>
    </section>

    <!-- HOW PAYMENT WORKS -->
    <section class="howpay">
      <ShieldCheck :size="22" />
      <p>
        Payments go through <b>HitPay</b>: GCash, Maya, QR Ph or card. You pay each bill yourself;
        your card is never saved or charged automatically. If a bill is still unpaid {{ billing.GRACE_DAYS }} days after the due date,
        access is paused for the whole company until it is paid. Your data is kept.
      </p>
    </section>

    <!-- PREVIEW (sample only) -->
    <section class="preview">
      <div class="preview__head"><FlaskConical :size="18" /><b>Preview (sample only)</b><span>Remove once the backend is connected.</span></div>
      <div class="preview__row">
        <button
          v-for="s in billing.PREVIEW_STATES" :key="s" type="button"
          class="chip" :class="{ on: state.status === s }" @click="billing.setPreview(s)"
        >{{ previewLabels[s] }}</button>
      </div>
      <div class="preview__row">
        <span class="preview__label">Payment result page:</span>
        <NuxtLink class="chip" :to="{ path: '/admin/billing/payment', query: { status: 'completed', ref: openInvoice?.number } }">Successful</NuxtLink>
        <NuxtLink class="chip" :to="{ path: '/admin/billing/payment', query: { status: 'pending', ref: openInvoice?.number } }">Processing</NuxtLink>
        <NuxtLink class="chip" :to="{ path: '/admin/billing/payment', query: { status: 'failed', ref: openInvoice?.number } }">Failed</NuxtLink>
        <NuxtLink class="chip" :to="{ path: '/admin/billing/payment', query: { status: 'canceled', ref: openInvoice?.number } }">Cancelled</NuxtLink>
      </div>
      <div class="preview__row">
        <button type="button" class="chip" :class="{ on: !atLimit }" @click="setEmployees(false)">Employees: normal</button>
        <button type="button" class="chip" :class="{ on: atLimit }" @click="setEmployees(true)">Employees: at limit</button>
      </div>
    </section>

    <!-- PAY MODAL -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="payOpen && (openInvoice || payStep === 'done')" class="rw-overlay" @mousedown.self="payStep !== 'redirect' && (payOpen = false)">
          <div class="rw-modal pay">
            <div class="rw-modal__head">
              <div><h3>{{ payStep === 'done' ? 'Payment received' : 'Pay your bill' }}</h3><p>Secure checkout by HitPay</p></div>
              <button v-if="payStep !== 'redirect'" type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="payOpen = false"><X :size="18" /></button>
            </div>

            <div v-if="payStep === 'review' && openInvoice" class="rw-modal__body">
              <div class="pay__sum">
                <div><small>Invoice</small><b>{{ openInvoice.number }}</b><span>{{ openInvoice.period }}</span></div>
                <div class="amt"><small>Amount</small><b>{{ peso(openInvoice.amount) }}</b><span>{{ plan?.name }} plan</span></div>
              </div>
              <div>
                <p class="pay__label">You can pay with</p>
                <div class="pay__methods"><span v-for="m in methods" :key="m">{{ m }}</span></div>
              </div>
              <p class="rw-hint">You will be taken to HitPay to pay. When the payment goes through, access is restored right away and a receipt is emailed to you.</p>
            </div>

            <div v-else-if="payStep === 'redirect'" class="rw-modal__body pay__state">
              <Loader2 :size="40" class="spin" />
              <b>Opening HitPay secure checkout…</b>
              <span>Please do not close this window.</span>
            </div>

            <div v-else class="rw-modal__body pay__state">
              <span class="pay__ok"><CheckCircle2 :size="40" /></span>
              <b>Thank you! Your payment was received.</b>
              <span>Paid until {{ fmtDate(state.paidUntil) }}. Access is active for everyone.</span>
            </div>

            <div class="rw-modal__foot">
              <template v-if="payStep === 'review'">
                <button type="button" class="rw-btn rw-btn--secondary" @click="payOpen = false">Cancel</button>
                <button type="button" class="rw-btn rw-btn--primary" @click="continueToHitPay"><CreditCard :size="17" /> Continue to HitPay</button>
              </template>
              <button v-else-if="payStep === 'done'" type="button" class="rw-btn rw-btn--primary" @click="payOpen = false">Done</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- CHANGE PLAN MODAL -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="target" class="rw-overlay" @mousedown.self="switching = null">
          <div class="rw-modal">
            <div class="rw-modal__head">
              <div><h3>Switch to {{ target.name }}?</h3><p>{{ peso(effectivePrice(target)) }} / month · {{ limitText(target.maxEmployees).toLowerCase() }}</p></div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="switching = null"><X :size="18" /></button>
            </div>
            <div class="rw-modal__body">
              <p v-if="tooSmall" class="sub__alert red">You have {{ state.employees }} employees, more than {{ target.name }} allows ({{ target.maxEmployees }}). Deactivate some employees first or choose a bigger plan.</p>
              <p v-else class="rw-hint">The new price starts on your next bill ({{ fmtDate(state.paidUntil) }}). Modules not in {{ target.name }} will be hidden from the menu.</p>
            </div>
            <div class="rw-modal__foot">
              <button type="button" class="rw-btn rw-btn--secondary" @click="switching = null">Cancel</button>
              <button type="button" class="rw-btn rw-btn--primary" :disabled="tooSmall" @click="confirmSwitch">Switch plan</button>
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

.preview { padding: 16px 18px; border: 1px dashed color-mix(in srgb, var(--orange) 55%, var(--border)); border-radius: 14px; background: var(--orange-soft); }
.preview__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; color: var(--text-primary); font-size: 14px; }
.preview__head svg { color: var(--orange); }
.preview__head span { color: var(--text-secondary); font-size: 13px; }
.preview__row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.chip { padding: 7px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-card); color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
.chip.on { border-color: var(--primary); background: var(--primary); color: #fff; }
.preview__label { align-self: center; color: var(--text-secondary); font-size: 13px; font-weight: 600; }

.pay__sum { display: grid; grid-template-columns: 1.3fr 1fr; gap: 10px; }
.pay__sum > div { padding: 14px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.pay__sum small { display: block; color: var(--text-muted); font-size: 12px; }
.pay__sum b { display: block; color: var(--text-primary); font-size: 16px; }
.pay__sum .amt b { color: var(--primary); font-size: 24px; }
.pay__sum span { color: var(--text-secondary); font-size: 12px; }
.pay__label { margin: 0 0 8px; color: var(--text-secondary); font-size: 13px; font-weight: 600; }
.pay__methods { display: flex; flex-wrap: wrap; gap: 8px; }
.pay__methods span { padding: 8px 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-card); color: var(--text-primary); font-size: 14px; font-weight: 600; }
.pay__state { align-items: center; gap: 10px; padding: 36px 20px; text-align: center; }
.pay__state b { color: var(--text-primary); font-size: 17px; }
.pay__state span { color: var(--text-secondary); font-size: 14px; }
.pay__ok { color: var(--green); animation: pop .5s cubic-bezier(.34, 1.56, .64, 1); }
.spin { color: var(--primary); animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pop { from { transform: scale(.3); opacity: 0; } }

@media (max-width: 1100px) { .top { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .sub, .usage { padding: 16px; }
  .sub__head { flex-wrap: wrap; }
  .sub__price { width: 100%; text-align: left; }
  .sub__grid, .pay__sum { grid-template-columns: 1fr; }
  .sub__actions .rw-btn { flex: 1; }
  .plans { padding: 14px; }
  .usage__mods { grid-template-columns: 1fr; }
}
</style>
