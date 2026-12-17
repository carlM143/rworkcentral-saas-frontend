<script setup lang="ts">
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'
import type { Plan } from '~/composables/saas/useSaasData'
import { limitText, peso, discountText, effectivePrice, isDiscountActive } from '~/composables/saas/useSaasData'

const props = defineProps<{ plan: Plan, compact?: boolean }>()

// Website bullets; plans made in Super Admin without bullets show the limit and first modules
const bullets = computed(() => props.plan.highlights?.length
  ? props.plan.highlights
  : [limitText(props.plan.maxEmployees), ...props.plan.modules.slice(0, 4)])
</script>

<template>
  <article class="plan" :class="{ 'is-popular': plan.popular }">
    <span v-if="plan.popular" class="plan__ribbon">Most popular</span>
    <h3 class="plan__name">{{ plan.name }}</h3>
    <p class="plan__tagline">{{ plan.tagline }}</p>

    <div v-if="isDiscountActive(plan)" class="plan__promo">
      <span class="plan__off">{{ plan.discount!.percent }}% OFF</span>
      <small>{{ discountText(plan) }}</small>
    </div>
    <div class="plan__price">
      <strong>{{ peso(effectivePrice(plan)) }}</strong>
      <span>/ month</span>
      <s v-if="isDiscountActive(plan)" class="plan__was">{{ peso(plan.price) }}</s>
    </div>
    <p class="plan__limit"><b>{{ limitText(plan.maxEmployees) }}</b></p>

    <NuxtLink
      :to="{ path: '/site/signup', query: { plan: plan.id } }"
      class="rw-btn rw-btn--block"
      :class="plan.popular ? 'rw-btn--primary' : 'rw-btn--secondary'"
    >
      Select {{ plan.name }}
    </NuxtLink>

    <ul class="plan__features">
      <li v-for="h in bullets" :key="h">
        <Check :size="16" :stroke-width="2.5" /> {{ h }}
      </li>
    </ul>
  </article>
</template>

<style scoped>
.plan {
  position: relative; display: flex; flex-direction: column;
  padding: 28px 24px; border: 1px solid var(--border); border-radius: 18px;
  background: var(--bg-card); box-shadow: var(--shadow);
  transition: transform .25s cubic-bezier(.16, 1, .3, 1), box-shadow .25s ease, border-color .25s ease;
}
.plan:hover { transform: translateY(-4px); box-shadow: 0 18px 40px rgba(16, 24, 40, .12); }
.plan.is-popular { border: 2px solid var(--primary); box-shadow: 0 18px 44px rgba(36, 107, 253, .18); }
.plan__ribbon {
  position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
  padding: 5px 14px; border-radius: 999px; background: var(--primary); color: #fff;
  font-size: 12px; font-weight: 700; white-space: nowrap;
}
.plan__name { margin: 0; font-size: 20px; font-weight: 700; }
.plan__tagline { min-height: 42px; margin: 6px 0 18px; color: var(--text-secondary); font-size: 14px; }
.plan__price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.plan__was { color: var(--text-muted); font-size: 16px; font-weight: 600; }
.plan__promo { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.plan__off { padding: 3px 9px; border-radius: 999px; background: linear-gradient(135deg, #f97316, #ef4444); color: #fff; font-size: 11px; font-weight: 800; letter-spacing: .4px; box-shadow: 0 4px 12px rgba(239, 68, 68, .3); }
.plan__promo small { color: #f97316; font-size: 12px; font-weight: 600; }
.plan__price strong { font-size: 36px; font-weight: 800; letter-spacing: -1px; }
.plan__price span { color: var(--text-secondary); font-size: 14px; }
.plan__limit { margin: 6px 0 20px; color: var(--text-secondary); font-size: 14px; }
.plan__limit b { color: var(--text-primary); }
.plan__features { display: grid; gap: 10px; margin: 22px 0 0; padding: 20px 0 0; border-top: 1px solid var(--border-soft); list-style: none; }
.plan__features li { display: flex; align-items: center; gap: 9px; font-size: 14px; }
.plan__features svg { flex-shrink: 0; color: var(--green); }
.plan__more { color: var(--primary); font-weight: 600; }
</style>
