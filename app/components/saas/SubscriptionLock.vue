<!--
  Shown instead of the page when the company cannot use the HRIS yet or anymore:
  - pending: just signed up, first bill not paid (no free trial)
  - suspended: unpaid after the grace period
  Admin portal: only Billing can be opened (to pay).
  Employee portal: a message to contact HR.
-->
<script setup lang="ts">
import { CreditCard, Lock, ShieldCheck } from 'lucide-vue-next'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'
import { fmtDate, peso } from '~/composables/saas/useSaasData'
import '~/assets/css/saas.css'

withDefaults(defineProps<{ portal?: 'admin' | 'employee' }>(), { portal: 'admin' })

const { state, openInvoice } = useTenantBilling()
</script>

<template>
  <section class="rw-lock" role="alert">
    <div class="rw-lock__card">
      <span class="rw-lock__icon" :class="{ 'is-new': state.status === 'pending' }">
        <CreditCard v-if="state.status === 'pending'" :size="30" />
        <Lock v-else :size="30" />
      </span>

      <!-- New company: pay the first bill to start -->
      <template v-if="portal === 'admin' && state.status === 'pending'">
        <h2>Activate your account</h2>
        <p>
          Welcome to RWorkCentral! Pay your first bill to start using the HRIS for your company.
          Your account is activated as soon as the payment goes through.
        </p>
        <div v-if="openInvoice" class="rw-lock__due">
          <div><small>Invoice</small><b>{{ openInvoice.number }}</b></div>
          <div><small>Amount</small><b>{{ peso(openInvoice.amount) }}</b></div>
        </div>
        <NuxtLink to="/admin/billing" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block">Go to Billing and pay</NuxtLink>
      </template>

      <template v-else-if="portal === 'admin'">
        <h2>Access paused</h2>
        <p>
          Your RWorkCentral subscription was not paid by {{ fmtDate(state.paidUntil) }}.
          Your company's records are safe. Pay the bill to restore access for everyone right away.
        </p>
        <div v-if="openInvoice" class="rw-lock__due">
          <div><small>Invoice</small><b>{{ openInvoice.number }}</b></div>
          <div><small>Amount due</small><b>{{ peso(openInvoice.amount) }}</b></div>
        </div>
        <NuxtLink to="/admin/billing" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block">Go to Billing and pay</NuxtLink>
      </template>

      <template v-else>
        <h2>RWorkCentral is unavailable</h2>
        <p>
          {{ state.status === 'pending' ? 'Your company\'s account is not active yet' : 'Your company\'s subscription is on hold' }}, so the Employee Portal cannot be used right now.
          Please contact your HR or administrator. Your records are safe.
        </p>
      </template>

      <small v-if="state.status !== 'pending'" class="rw-lock__note"><ShieldCheck :size="14" /> No data is deleted while access is paused.</small>
      <small v-else class="rw-lock__note"><ShieldCheck :size="14" /> Pay securely through HitPay.</small>
    </div>
  </section>
</template>

<style scoped>
.rw-lock { display: grid; place-items: center; min-height: calc(100vh - 160px); padding: 24px 0; }
.rw-lock__card {
  display: flex; flex-direction: column; align-items: center; gap: 14px;
  width: min(520px, 100%); padding: 36px 28px; border: 1px solid var(--border); border-radius: 20px;
  background: var(--bg-card); box-shadow: var(--shadow); text-align: center;
  animation: rise .5s cubic-bezier(.16, 1, .3, 1);
}
.rw-lock__icon.is-new { background: var(--primary-soft) !important; color: var(--primary) !important; box-shadow: 0 0 0 10px color-mix(in srgb, var(--primary) 8%, transparent) !important; }
.rw-lock__icon { display: grid; place-items: center; width: 76px; height: 76px; border-radius: 50%; background: var(--red-soft); color: var(--red); box-shadow: 0 0 0 10px color-mix(in srgb, var(--red) 8%, transparent); }
.rw-lock h2 { margin: 6px 0 0; color: var(--text-primary); font-size: 22px; font-weight: 800; }
.rw-lock p { margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }
.rw-lock__due { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; }
.rw-lock__due div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.rw-lock__due small { display: block; color: var(--text-muted); font-size: 12px; }
.rw-lock__due b { color: var(--text-primary); font-size: 16px; }
.rw-lock__note { display: inline-flex; align-items: center; gap: 6px; color: var(--text-muted); font-size: 13px; }
@keyframes rise { from { opacity: 0; transform: translateY(14px); } }
</style>
