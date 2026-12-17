<!-- Website › Pricing -->
<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import SaasPlanCard from '~/components/saas/SaasPlanCard.vue'
import { GRACE_DAYS, REMIND_DAYS_BEFORE, useSaasData } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'website' })

const { state } = useSaasData()
const plans = state.plans.filter(p => p.active)

const faqs = [
  { q: 'How do we start?', a: 'Request a demo. Our team walks you through RWorkCentral, helps you pick a plan, then sets up your company account.' },
  { q: 'When do I pay?', a: 'After the demo, once you decide to go ahead. We send your first bill and your account opens as soon as it is paid. Your due date is the same day every month after that.' },
  { q: 'Will you charge my card automatically?', a: 'No. We never save or auto-charge your card. Each month we send a HitPay payment link by email and inside the app, and you pay it yourself.' },
  { q: 'How do I pay?', a: 'Through a secure HitPay payment link that we send you, or by bank transfer arranged with our team.' },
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
      Prices in Philippine peso, per company per month. Not sure which plan fits?
      <NuxtLink to="/site/request-demo">Request a demo</NuxtLink>.
    </p>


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

.p-faq h2 { margin: 0 0 20px; font-size: clamp(24px, 3vw, 32px); font-weight: 800; text-align: center; }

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
}
</style>
