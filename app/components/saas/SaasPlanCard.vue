<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import type { Plan } from '~/composables/saas/useSaasData'
import { peso, TRIAL_DAYS } from '~/composables/saas/useSaasData'

defineProps<{ plan: Plan, compact?: boolean }>()
</script>

<template>
  <article class="plan" :class="{ 'is-popular': plan.popular }">
    <span v-if="plan.popular" class="plan__ribbon">Most popular</span>
    <h3 class="plan__name">{{ plan.name }}</h3>
    <p class="plan__tagline">{{ plan.tagline }}</p>

    <div class="plan__price">
      <strong>{{ peso(plan.price) }}</strong>
      <span>/ month</span>
    </div>
    <p class="plan__limit">Up to <b>{{ plan.maxEmployees }}</b> employees</p>

    <NuxtLink
      :to="{ path: '/site/signup', query: { plan: plan.id } }"
      class="rw-btn rw-btn--block"
      :class="plan.popular ? 'rw-btn--primary' : 'rw-btn--secondary'"
    >
      Start {{ TRIAL_DAYS }}-day free trial
    </NuxtLink>

    <ul class="plan__features">
      <li v-for="m in (compact ? plan.modules.slice(0, 6) : plan.modules)" :key="m">
        <Check :size="16" :stroke-width="2.5" /> {{ m }}
      </li>
      <li v-if="compact && plan.modules.length > 6" class="plan__more">
        + {{ plan.modules.length - 6 }} more modules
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
.plan__price { display: flex; align-items: baseline; gap: 6px; }
.plan__price strong { font-size: 36px; font-weight: 800; letter-spacing: -1px; }
.plan__price span { color: var(--text-secondary); font-size: 14px; }
.plan__limit { margin: 6px 0 20px; color: var(--text-secondary); font-size: 14px; }
.plan__limit b { color: var(--text-primary); }
.plan__features { display: grid; gap: 10px; margin: 22px 0 0; padding: 20px 0 0; border-top: 1px solid var(--border-soft); list-style: none; }
.plan__features li { display: flex; align-items: center; gap: 9px; font-size: 14px; }
.plan__features svg { flex-shrink: 0; color: var(--green); }
.plan__more { color: var(--primary); font-weight: 600; }
</style>
