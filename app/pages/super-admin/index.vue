<!-- Super Admin › Dashboard -->
<script setup lang="ts">
import { computed } from 'vue'
import { AlertTriangle, ArrowRight, Banknote, Building2, Clock4, Sparkles, Users } from 'lucide-vue-next'
import { INVOICE_STATUS, TENANT_STATUS, daysBetween, fmtDate, peso, todayIso, useSaasData } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'super-admin' })

const { state, stats, planById, tenantById } = useSaasData()
const today = todayIso()

const maxRevenue = computed(() => Math.max(...state.revenue.map(r => r.amount)))

const attention = computed(() =>
  state.tenants
    .filter(t => ['grace', 'suspended', 'due'].includes(t.status))
    .sort((a, b) => ['suspended', 'grace', 'due'].indexOf(a.status) - ['suspended', 'grace', 'due'].indexOf(b.status)),
)

// New sign-ups whose first bill is not paid yet (no free trial)
const pendingTenants = computed(() =>
  state.tenants.filter(t => t.status === 'pending').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)

const payments = computed(() =>
  state.invoices.filter(i => i.status === 'paid').sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? '')).slice(0, 5),
)

const byPlan = computed(() => state.plans.map(p => ({
  plan: p,
  count: state.tenants.filter(t => t.planId === p.id).length,
})))
const maxPlan = computed(() => Math.max(1, ...byPlan.value.map(x => x.count)))

const dueText = (t: { status: string, paidUntil: string }) => {
  const d = daysBetween(today, t.paidUntil)
  if (t.status === 'suspended') return `No access since ${fmtDate(t.paidUntil)}`
  if (d < 0) return `${Math.abs(d)} day(s) overdue`
  if (d === 0) return 'Due today'
  return `Due in ${d} day(s)`
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Good day, Platform Owner</h2>
        <p>Here is how RWorkCentral is doing today, {{ fmtDate(today) }}.</p>
      </div>
      <NuxtLink to="/super-admin/tenants" class="rw-btn rw-btn--primary"><Building2 :size="18" /> View tenants</NuxtLink>
    </div>

    <div class="rw-kpis">
      <div class="rw-kpi"><span class="rw-kpi__icon blue"><Banknote :size="22" /></span><div><small>Monthly revenue</small><strong>{{ peso(stats.mrr) }}</strong><span>From active plans</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon green"><Building2 :size="22" /></span><div><small>Active tenants</small><strong>{{ stats.active }}</strong><span>of {{ stats.tenants }} companies</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon purple"><Sparkles :size="22" /></span><div><small>Awaiting payment</small><strong>{{ stats.pending }}</strong><span>New sign-ups, first bill unpaid</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon orange"><AlertTriangle :size="22" /></span><div><small>Need attention</small><strong>{{ stats.attention }}</strong><span>Due, grace or no access</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon red"><Clock4 :size="22" /></span><div><small>Unpaid invoices</small><strong>{{ peso(stats.unpaid) }}</strong><span>Open and overdue</span></div></div>
    </div>

    <div class="dash-grid">
      <!-- REVENUE -->
      <section class="rw-card dash-revenue">
        <div class="rw-card__head">
          <div><h3 class="rw-card__title">Collected payments</h3><p class="rw-card__sub">Last 6 months</p></div>
          <span class="rw-badge rw-badge--plain rw-badge--blue">{{ peso(state.revenue.reduce((s, r) => s + r.amount, 0)) }}</span>
        </div>
        <div class="rw-card__body">
          <div class="bars">
            <div v-for="(r, i) in state.revenue" :key="r.month" class="bars__col">
              <span class="bars__val">{{ peso(r.amount) }}</span>
              <div class="bars__track"><div class="bars__bar" :class="{ current: i === state.revenue.length - 1 }" :style="{ height: `${(r.amount / maxRevenue) * 100}%`, animationDelay: `${i * 60}ms` }" /></div>
              <span class="bars__label">{{ r.month }}</span>
            </div>
          </div>
          <p class="rw-hint">December so far. Payments are counted when HitPay confirms them.</p>
        </div>
      </section>

      <!-- BY PLAN -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Tenants by plan</h3><p class="rw-card__sub">{{ stats.employees }} employees in total</p></div></div>
        <div class="rw-card__body plan-split">
          <div v-for="x in byPlan" :key="x.plan.id" class="plan-split__row">
            <div class="plan-split__top"><b>{{ x.plan.name }}</b><span>{{ x.count }} tenant(s) · {{ peso(x.plan.price) }}/mo</span></div>
            <div class="rw-meter"><span :style="{ width: `${(x.count / maxPlan) * 100}%` }" /></div>
          </div>
        </div>
      </section>

      <!-- ATTENTION -->
      <section class="rw-card">
        <div class="rw-card__head">
          <div><h3 class="rw-card__title">Needs attention</h3><p class="rw-card__sub">Unpaid or about to be due</p></div>
          <NuxtLink to="/super-admin/invoices" class="rw-btn rw-btn--ghost rw-btn--sm">Invoices <ArrowRight :size="15" /></NuxtLink>
        </div>
        <ul class="list">
          <li v-for="t in attention" :key="t.id">
            <div class="list__main"><b>{{ t.name }}</b><small>{{ planById(t.planId)?.name }} · {{ dueText(t) }}</small></div>
            <span class="rw-badge" :class="`rw-badge--${TENANT_STATUS[t.status].tone}`">{{ TENANT_STATUS[t.status].label }}</span>
          </li>
          <li v-if="!attention.length" class="rw-empty">All tenants are paid up.</li>
        </ul>
      </section>

      <!-- NEW SIGN-UPS AWAITING FIRST PAYMENT -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Waiting for first payment</h3><p class="rw-card__sub">New sign-ups; the account opens once the first bill is paid</p></div></div>
        <ul class="list">
          <li v-for="t in pendingTenants" :key="t.id">
            <div class="list__main"><b>{{ t.name }}</b><small>{{ planById(t.planId)?.name }} · {{ t.contact }}</small></div>
            <span class="list__date">Signed up {{ fmtDate(t.createdAt) }}<small>{{ Math.max(0, daysBetween(t.createdAt, today)) }} day(s) ago</small></span>
          </li>
          <li v-if="!pendingTenants.length" class="rw-empty">No sign-ups waiting for payment.</li>
        </ul>
      </section>

      <!-- PAYMENTS -->
      <section class="rw-card dash-payments">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Recent payments</h3><p class="rw-card__sub">Confirmed through HitPay or marked paid</p></div></div>
        <div class="rw-table-wrap">
          <table class="rw-table">
            <thead><tr><th>Invoice</th><th>Tenant</th><th>Method</th><th>Paid on</th><th class="rw-right">Amount</th></tr></thead>
            <tbody>
              <tr v-for="i in payments" :key="i.id">
                <td class="rw-td-main"><span class="rw-cell-main">{{ i.number }}</span><span class="rw-cell-sub">{{ i.period }}</span></td>
                <td data-label="Tenant">{{ tenantById(i.tenantId)?.name }}</td>
                <td data-label="Method">{{ i.method }}</td>
                <td data-label="Paid on">{{ fmtDate(i.paidAt) }}</td>
                <td data-label="Amount" class="rw-right"><span class="rw-badge rw-badge--plain" :class="`rw-badge--${INVOICE_STATUS[i.status].tone}`">{{ peso(i.amount) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dash-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.dash-revenue, .dash-payments { grid-column: span 1; }
.dash-payments { grid-column: 1 / -1; }

.bars { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; height: 220px; margin-bottom: 10px; }
.bars__col { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; }
.bars__val { color: var(--text-muted); font-size: 11px; white-space: nowrap; }
.bars__track { display: flex; align-items: flex-end; flex: 1; width: 100%; max-width: 44px; }
.bars__bar { width: 100%; border-radius: 8px 8px 4px 4px; background: color-mix(in srgb, var(--primary) 35%, transparent); transform-origin: bottom; animation: grow .8s cubic-bezier(.16, 1, .3, 1) both; }
.bars__bar.current { background: linear-gradient(180deg, #4b8bff, var(--primary)); }
.bars__label { color: var(--text-secondary); font-size: 13px; font-weight: 600; }
@keyframes grow { from { transform: scaleY(0); } }

.plan-split { display: grid; gap: 18px; }
.plan-split__top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; margin-bottom: 8px; font-size: 14px; }
.plan-split__top span { color: var(--text-secondary); font-size: 13px; }

.list { margin: 0; padding: 0; list-style: none; }
.list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 20px; border-top: 1px solid var(--border-soft); }
.list li:first-child { border-top: 0; }
.list__main { min-width: 0; }
.list__main b { display: block; font-size: 14px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.list__main small, .list__date small { display: block; color: var(--text-muted); font-size: 12px; }
.list__date { flex-shrink: 0; font-size: 13px; font-weight: 600; text-align: right; }

@media (max-width: 1100px) { .dash-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .bars { gap: 6px; height: 190px; }
  .bars__val { display: none; }
  .list li { padding: 12px 14px; }
}
</style>
