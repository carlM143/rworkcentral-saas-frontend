<!--
  Subscription notice at the top of every HRIS page:
  payment due within 7 days (blue), due today or overdue (red, cannot be closed).
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { AlertTriangle, CreditCard, X } from 'lucide-vue-next'
import { useTenantBilling } from '~/composables/saas/useTenantBilling'
import '~/assets/css/saas.css'

const props = withDefaults(defineProps<{ billingPath?: string }>(), { billingPath: '/admin/billing' })

const billing = useTenantBilling()
const { banner, state } = billing
onMounted(() => { billing.load() })
const hidden = ref(false)

const DISMISS_KEY = 'rw-billing-banner-hidden'
const key = computed(() => `${state.data?.status}:${state.data?.paid_until}`)

watch(key, (k) => {
  try { hidden.value = sessionStorage.getItem(DISMISS_KEY) === k } catch { hidden.value = false }
}, { immediate: true })

const dismiss = () => {
  hidden.value = true
  try { sessionStorage.setItem(DISMISS_KEY, key.value) } catch { /* ignore */ }
}

const warn = computed(() => banner.value?.tone === 'warn')
const icon = computed(() => (warn.value ? AlertTriangle : CreditCard))
// the 'due today / overdue' notice cannot be closed
const show = computed(() => !!banner.value && !(!warn.value && hidden.value))
</script>

<template>
  <Transition name="rw-banner">
    <div v-if="show && banner" class="rw-billing-banner" :class="warn ? 'is-red' : 'is-blue'" role="status">
      <span class="rw-billing-banner__icon"><component :is="icon" :size="18" /></span>
      <p>{{ banner.text }}</p>
      <NuxtLink :to="props.billingPath" class="rw-billing-banner__btn">View billing</NuxtLink>
      <button v-if="!warn" type="button" class="rw-billing-banner__x" aria-label="Hide for now" @click="dismiss">
        <X :size="16" />
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.rw-billing-banner {
  display: flex; align-items: center; gap: 12px;
  margin-bottom: 18px; padding: 12px 14px;
  border: 1px solid; border-radius: 12px;
  font-size: 14px; line-height: 1.5;
}
.rw-billing-banner p { flex: 1; min-width: 0; margin: 0; color: var(--text-primary); }
.rw-billing-banner__icon { display: grid; flex-shrink: 0; place-items: center; width: 34px; height: 34px; border-radius: 10px; color: #fff; }
.rw-billing-banner__btn { flex-shrink: 0; padding: 8px 14px; border-radius: 9px; color: #fff; font-size: 13px; font-weight: 700; white-space: nowrap; }
.rw-billing-banner__x { display: grid; flex-shrink: 0; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 8px; background: transparent; color: var(--text-secondary); cursor: pointer; }
.rw-billing-banner__x:hover { background: var(--bg-card-soft); color: var(--text-primary); }

.is-purple { border-color: color-mix(in srgb, var(--purple) 35%, var(--border)); background: var(--purple-soft); }
.is-purple .rw-billing-banner__icon, .is-purple .rw-billing-banner__btn { background: var(--purple); }
.is-blue { border-color: color-mix(in srgb, var(--primary) 35%, var(--border)); background: var(--primary-soft); }
.is-blue .rw-billing-banner__icon, .is-blue .rw-billing-banner__btn { background: var(--primary); }
.is-red { border-color: color-mix(in srgb, var(--red) 45%, var(--border)); background: var(--red-soft); }
.is-red .rw-billing-banner__icon, .is-red .rw-billing-banner__btn { background: var(--red); }
.is-red .rw-billing-banner__icon { animation: pulse 1.8s ease-in-out infinite; }
@keyframes pulse { 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--red) 20%, transparent); } }

.rw-banner-enter-active, .rw-banner-leave-active { transition: opacity .25s ease, transform .25s ease; }
.rw-banner-enter-from, .rw-banner-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 640px) {
  .rw-billing-banner { flex-wrap: wrap; align-items: flex-start; }
  .rw-billing-banner p { flex-basis: calc(100% - 90px); font-size: 13px; }
  .rw-billing-banner__btn { order: 3; width: 100%; text-align: center; }
}
</style>
