<!-- Website › Pricing -->
<script setup lang="ts">
import { ref } from 'vue'
import { Check, ChevronDown, Minus } from 'lucide-vue-next'
import SaasPlanCard from '~/components/saas/SaasPlanCard.vue'
import { ALL_MODULES, GRACE_DAYS, REMIND_DAYS_BEFORE, limitShort, peso, useSaasData, effectivePrice, isDiscountActive } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'website' })

const { state } = useSaasData()
const plans = state.plans.filter(p => p.active)

const faqs = [
  { q: 'When do I pay?', a: 'Right after you sign up, we show your first bill. Your account opens as soon as the payment goes through, and your due date is the same day every month after that.' },
  { q: 'Will you charge my card automatically?', a: 'No. We never save or auto-charge your card. Each month we send a HitPay payment link by email and inside the app, and you pay it yourself.' },
  { q: 'How do I pay?', a: 'Through HitPay: GCash, Maya, QR Ph (any bank or e-wallet app) or credit and debit card. Bank transfer can also be confirmed manually by our team.' },
  { q: 'When is the bill sent?', a: `${REMIND_DAYS_BEFORE} days before your due date. Your due date is the same day every month, counted from when your paid plan started.` },
  { q: 'What happens if we do not pay?', a: `After the due date you have a ${GRACE_DAYS}-day grace period with a reminder in the app. After that, access is paused for your whole company until the bill is paid. Your data is kept safe, and access comes back as soon as the payment goes through.` },
  { q: 'Can we change plans?', a: 'Yes. Move up or down anytime; the new price applies from your next bill.' },
  { q: 'What if we have more employees than our plan allows?', a: 'You can keep using the system, but adding new employees is blocked until you move to a bigger plan.' },
]
const open = ref<number | null>(0)
</script>

<template>
  <div>
    <section class="p-hero">
      <div class="rw-container">
        <h1>Simple pricing for every team</h1>
        <p>Monthly plans, paid when billed. No long-term contract.</p>
      </div>
    </section>

    <section class="rw-container p-plans">
      <SaasPlanCard v-for="p in plans" :key="p.id" :plan="p" />
    </section>

    <p class="rw-container p-note">
      Prices in Philippine peso, per company per month. Need a custom setup?
      <NuxtLink to="/site/contact">Contact us</NuxtLink>.
    </p>

    <!-- COMPARE -->
    <section class="rw-container p-compare rw-reveal">
      <h2>Compare plans</h2>
      <div class="rw-card p-compare__card">
        <div class="p-compare__scroll">
          <table class="p-table">
            <thead>
              <tr>
                <th>Module</th>
                <th v-for="p in plans" :key="p.id" :class="{ popular: p.popular }">{{ p.name }}<small>{{ peso(effectivePrice(p)) }}/mo<template v-if="isDiscountActive(p)"> · {{ p.discount!.percent }}% off</template></small></th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Employees included</td>
                <td v-for="p in plans" :key="p.id" :class="{ popular: p.popular }"><b>{{ limitShort(p.maxEmployees) }}</b></td>
              </tr>
              <tr v-for="m in ALL_MODULES" :key="m">
                <td>{{ m }}</td>
                <td v-for="p in plans" :key="p.id" :class="{ popular: p.popular }">
                  <Check v-if="p.modules.includes(m)" :size="18" :stroke-width="2.6" class="yes" />
                  <Minus v-else :size="18" class="no" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="rw-container p-faq">
      <h2 class="rw-reveal">Billing questions</h2>
      <div class="p-faq__list rw-reveal">
        <div v-for="(f, i) in faqs" :key="f.q" class="faq" :class="{ open: open === i }">
          <button type="button" class="faq__q" :aria-expanded="open === i" @click="open = open === i ? null : i">
            {{ f.q }}
            <ChevronDown :size="20" />
          </button>
          <div class="faq__a"><div><p>{{ f.a }}</p></div></div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.p-hero { padding: 64px 0 120px; background: linear-gradient(180deg, #06285d, #0b3f8f); color: #fff; text-align: center; }
.p-hero h1 { margin: 0; font-size: clamp(30px, 4.6vw, 48px); font-weight: 800; letter-spacing: -1px; }
.p-hero p { margin: 12px auto 0; max-width: 560px; color: #c9d8ee; font-size: 17px; }
.p-plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; align-items: start; margin-top: -80px; position: relative; }
.p-note { margin-top: 22px; color: var(--text-secondary); font-size: 14px; text-align: center; }
.p-note a { color: var(--primary); font-weight: 600; }

.p-compare { margin-top: 72px; }
.p-compare h2, .p-faq h2 { margin: 0 0 20px; font-size: clamp(24px, 3vw, 32px); font-weight: 800; text-align: center; }
.p-compare__card { overflow: hidden; }
.p-compare__scroll { overflow-x: auto; }
.p-table { width: 100%; min-width: 560px; border-collapse: collapse; font-size: 15px; }
.p-table th, .p-table td { padding: 14px 18px; border-bottom: 1px solid var(--border-soft); text-align: center; }
.p-table th:first-child, .p-table td:first-child { text-align: left; }
.p-table thead th { background: var(--bg-card-soft); font-size: 16px; }
.p-table thead small { display: block; color: var(--text-secondary); font-size: 13px; font-weight: 500; }
.p-table .popular { background: color-mix(in srgb, var(--primary) 6%, transparent); }
.p-table .yes { color: var(--green); }
.p-table .no { color: var(--text-muted); }
.p-table tbody tr:last-child td { border-bottom: 0; }

.p-faq { max-width: 820px; margin-top: 72px; padding-bottom: 88px; }
.p-faq__list { display: grid; gap: 10px; }
.faq { border: 1px solid var(--border); border-radius: 14px; background: var(--bg-card); }
.faq__q { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; padding: 18px 20px; border: 0; background: transparent; color: var(--text-primary); font-size: 16px; font-weight: 600; text-align: left; cursor: pointer; }
.faq__q svg { flex-shrink: 0; color: var(--text-muted); transition: transform .25s ease; }
.faq.open .faq__q svg { transform: rotate(180deg); color: var(--primary); }
.faq__a { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s ease; }
.faq.open .faq__a { grid-template-rows: 1fr; }
.faq__a > div { overflow: hidden; }
.faq__a p { margin: 0; padding: 0 20px 18px; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }

@media (max-width: 1024px) { .p-plans { grid-template-columns: 1fr 1fr; } }
@media (max-width: 720px) {
  .p-plans { grid-template-columns: 1fr; margin-top: -70px; }
  .p-compare, .p-faq { margin-top: 52px; }
}
</style>
