<!-- Super Admin › Dashboard -->
<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, Banknote, Building2, CalendarClock, ExternalLink, Inbox, Sparkles } from 'lucide-vue-next'
import { REMIND_DAYS_BEFORE, addDays, daysBetween, fmtDate, peso, todayIso, useSaasData } from '~/composables/saas/useSaasData'
import { INQUIRY_STATUS, INQUIRY_TOPIC, timeAgo, useInquiries } from '~/composables/saas/useInquiries'

definePageMeta({ layout: 'super-admin' })

const { state, stats, planById } = useSaasData()
const inquiries = useInquiries()
const today = todayIso()
const HITPAY_DASHBOARD = 'https://dashboard.hit-pay.com'

// New sign-ups whose first HitPay payment has not come in yet
const pendingTenants = computed(() =>
  state.tenants.filter(t => t.status === 'pending').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)

// Active tenants whose subscription ends soon (they renew on their HRIS Billing page)
const endingSoon = computed(() => {
  const limit = addDays(today, REMIND_DAYS_BEFORE)
  return state.tenants
    .filter(t => t.status === 'active' && t.paidUntil <= limit)
    .sort((a, b) => a.paidUntil.localeCompare(b.paidUntil))
})

const latestInquiries = computed(() =>
  [...inquiries.state.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
)

const byPlan = computed(() => state.plans.map(p => ({
  plan: p,
  count: state.tenants.filter(t => t.planId === p.id && t.status === 'active').length,
})))
const maxPlan = computed(() => Math.max(1, ...byPlan.value.map(x => x.count)))

const endsText = (paidUntil: string) => {
  const d = daysBetween(today, paidUntil)
  return d <= 0 ? 'Ends today' : `Ends in ${d} day(s)`
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Good day, Platform Owner</h2>
        <p>Here is how RWorkCentral is doing today, {{ fmtDate(today) }}.</p>
      </div>
      <a :href="HITPAY_DASHBOARD" target="_blank" rel="noopener" class="rw-btn rw-btn--primary"><ExternalLink :size="17" /> HitPay dashboard</a>
    </div>

    <div class="rw-kpis">
      <div class="rw-kpi"><span class="rw-kpi__icon green"><Building2 :size="22" /></span><div><small>Active tenants</small><strong>{{ stats.active }}</strong><span>of {{ stats.tenants }} companies</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon purple"><Sparkles :size="22" /></span><div><small>Awaiting payment</small><strong>{{ stats.pending }}</strong><span>Signed up, not paid yet</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon orange"><CalendarClock :size="22" /></span><div><small>Ending soon</small><strong>{{ stats.endingSoon }}</strong><span>Within {{ REMIND_DAYS_BEFORE }} days</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon red"><Inbox :size="22" /></span><div><small>New inquiries</small><strong>{{ inquiries.newCount.value }}</strong><span>From the website</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon blue"><Banknote :size="22" /></span><div><small>Est. monthly revenue</small><strong>{{ peso(stats.mrr) }}</strong><span>Plan prices × active tenants</span></div></div>
    </div>

    <div class="dash-grid">
      <!-- INQUIRIES -->
      <section class="rw-card">
        <div class="rw-card__head">
          <div><h3 class="rw-card__title">Latest inquiries</h3><p class="rw-card__sub">Demo requests and questions from the Contact page</p></div>
          <NuxtLink to="/super-admin/inquiries" class="rw-btn rw-btn--ghost rw-btn--sm">View all <ArrowRight :size="15" /></NuxtLink>
        </div>
        <ul class="list">
          <li v-for="i in latestInquiries" :key="i.id">
            <div class="list__main"><b>{{ i.name }}<template v-if="i.company"> · {{ i.company }}</template></b><small>{{ INQUIRY_TOPIC[i.topic].label }} · {{ timeAgo(i.createdAt) }}</small></div>
            <span class="rw-badge" :class="`rw-badge--${INQUIRY_STATUS[i.status].tone}`">{{ INQUIRY_STATUS[i.status].label }}</span>
          </li>
          <li v-if="!latestInquiries.length" class="rw-empty">No inquiries yet.</li>
        </ul>
      </section>

      <!-- BY PLAN -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Active tenants by plan</h3><p class="rw-card__sub">{{ stats.employees }} employees in total</p></div></div>
        <div class="rw-card__body plan-split">
          <div v-for="x in byPlan" :key="x.plan.id" class="plan-split__row">
            <div class="plan-split__top"><b>{{ x.plan.name }}</b><span>{{ x.count }} tenant(s) · {{ peso(x.plan.price) }}/mo</span></div>
            <div class="rw-meter"><span :style="{ width: `${(x.count / maxPlan) * 100}%` }" /></div>
          </div>
        </div>
      </section>

      <!-- NEW SIGN-UPS AWAITING PAYMENT -->
      <section class="rw-card">
        <div class="rw-card__head">
          <div><h3 class="rw-card__title">Waiting for first payment</h3><p class="rw-card__sub">Collect the first payment in Tenants to open the account</p></div>
          <NuxtLink to="/super-admin/tenants" class="rw-btn rw-btn--ghost rw-btn--sm">Tenants <ArrowRight :size="15" /></NuxtLink>
        </div>
        <ul class="list">
          <li v-for="t in pendingTenants" :key="t.id">
            <div class="list__main"><b>{{ t.name }}</b><small>{{ planById(t.planId)?.name }} · {{ t.contact }}</small></div>
            <span class="list__date">Signed up {{ fmtDate(t.createdAt) }}<small>{{ Math.max(0, daysBetween(t.createdAt, today)) }} day(s) ago</small></span>
          </li>
          <li v-if="!pendingTenants.length" class="rw-empty">No sign-ups waiting for payment.</li>
        </ul>
      </section>

      <!-- ENDING SOON -->
      <section class="rw-card">
        <div class="rw-card__head"><div><h3 class="rw-card__title">Subscriptions ending soon</h3><p class="rw-card__sub">They renew on their HRIS Billing page through HitPay</p></div></div>
        <ul class="list">
          <li v-for="t in endingSoon" :key="t.id">
            <div class="list__main"><b>{{ t.name }}</b><small>{{ planById(t.planId)?.name }} · {{ t.email }}</small></div>
            <span class="list__date">{{ fmtDate(t.paidUntil) }}<small>{{ endsText(t.paidUntil) }}</small></span>
          </li>
          <li v-if="!endingSoon.length" class="rw-empty">No subscription ends in the next {{ REMIND_DAYS_BEFORE }} days.</li>
        </ul>
      </section>
    </div>

    <p class="hp-foot">
      <span class="hp-logo">HitPay</span>
      Online payments go to your HitPay account. Payments made outside HitPay are recorded per tenant.
    </p>
  </div>
</template>

<style scoped>
.dash-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }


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

.hp-logo { padding: 2px 8px; border-radius: 6px; background: linear-gradient(135deg, #5b21b6, #7c3aed); color: #fff; font-size: 12px; font-weight: 800; }
.hp-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 18px 0 0; color: var(--text-muted); font-size: 13px; }
@media (max-width: 1100px) { .dash-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) {
  .list li { padding: 12px 14px; }
}
</style>
