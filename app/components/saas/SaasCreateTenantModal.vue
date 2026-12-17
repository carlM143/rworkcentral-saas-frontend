<!-- Super Admin: create a client company (tenant). Used from Inquiries (after a demo) and Tenants. -->
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { Building2, X } from 'lucide-vue-next'
import { effectivePrice, limitText, peso, useSaasData, type Tenant } from '~/composables/saas/useSaasData'

export interface TenantPrefill {
  name?: string
  contact?: string
  email?: string
  phone?: string
  planId?: string
  fromInquiryId?: number
}

const props = defineProps<{ open: boolean, prefill?: TenantPrefill | null }>()
const emit = defineEmits<{ close: [], created: [tenant: Tenant] }>()

const { state, addTenant } = useSaasData()
const plans = computed(() => state.plans.filter(p => p.active))

const form = reactive({ name: '', contact: '', email: '', phone: '', planId: '' })
const touched = ref(false)

watch(() => props.open, (open) => {
  if (!open) return
  touched.value = false
  const p = props.prefill ?? {}
  Object.assign(form, {
    name: p.name ?? '', contact: p.contact ?? '', email: p.email ?? '', phone: p.phone ?? '',
    planId: p.planId && plans.value.some(x => x.id === p.planId) ? p.planId : (plans.value.find(x => x.popular)?.id ?? plans.value[0]?.id ?? ''),
  })
}, { immediate: true })

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.name.trim().length < 2) e.name = 'Enter the company name.'
  if (form.contact.trim().length < 2) e.contact = 'Enter the admin\'s name.'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email.'
  if (state.tenants.some(t => t.email.toLowerCase() === form.email.trim().toLowerCase())) e.email = 'A tenant already uses this email.'
  if (!form.planId) e.planId = 'Choose a plan.'
  return e
})
const err = (k: string) => touched.value && errors.value[k]

const save = () => {
  touched.value = true
  if (Object.keys(errors.value).length) return
  const tenant = addTenant({
    name: form.name.trim(), contact: form.contact.trim(), email: form.email.trim(), phone: form.phone.trim(),
    planId: form.planId, fromInquiryId: props.prefill?.fromInquiryId,
  })
  emit('created', tenant)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="rw-fade">
      <div v-if="open" class="rw-overlay" @mousedown.self="emit('close')">
        <form class="rw-modal ct-modal" novalidate @submit.prevent="save">
          <div class="rw-modal__head">
            <span class="ct-icon"><Building2 :size="20" /></span>
            <div><h3>Create tenant account</h3><p>The account stays locked until the first payment.</p></div>
            <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="emit('close')"><X :size="18" /></button>
          </div>
          <div class="rw-modal__body ct-body">
            <label class="rw-field full">
              <span class="rw-label">Company name *</span>
              <input v-model="form.name" class="rw-input" :class="{ 'is-invalid': err('name') }">
              <span v-if="err('name')" class="rw-error">{{ errors.name }}</span>
            </label>
            <label class="rw-field">
              <span class="rw-label">Admin name *</span>
              <input v-model="form.contact" class="rw-input" :class="{ 'is-invalid': err('contact') }">
              <span v-if="err('contact')" class="rw-error">{{ errors.contact }}</span>
            </label>
            <label class="rw-field">
              <span class="rw-label">Mobile</span>
              <input v-model="form.phone" class="rw-input">
            </label>
            <label class="rw-field full">
              <span class="rw-label">Admin email (login) *</span>
              <input v-model="form.email" type="email" class="rw-input" :class="{ 'is-invalid': err('email') }">
              <span class="rw-hint">The login invite and the payment link go to this email.</span>
              <span v-if="err('email')" class="rw-error">{{ errors.email }}</span>
            </label>
            <div class="rw-field full">
              <span class="rw-label">Plan *</span>
              <div class="ct-plans">
                <label v-for="p in plans" :key="p.id" class="ct-plan" :class="{ on: form.planId === p.id }">
                  <input v-model="form.planId" type="radio" :value="p.id">
                  <b>{{ p.name }}</b>
                  <span>{{ peso(effectivePrice(p)) }}/mo</span>
                  <small>{{ limitText(p.maxEmployees) }}</small>
                </label>
              </div>
              <span v-if="err('planId')" class="rw-error">{{ errors.planId }}</span>
            </div>
          </div>
          <div class="rw-modal__foot">
            <button type="button" class="rw-btn rw-btn--secondary" @click="emit('close')">Cancel</button>
            <button type="submit" class="rw-btn rw-btn--primary">Create tenant</button>
          </div>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ct-modal { width: min(560px, 100%); }
.ct-icon { display: grid; flex-shrink: 0; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--primary-soft); color: var(--primary); }
.ct-body { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.ct-body .full { grid-column: 1 / -1; }
.ct-plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ct-plan { position: relative; display: flex; flex-direction: column; gap: 2px; padding: 12px; border: 1px solid var(--border); border-radius: 12px; cursor: pointer; transition: border-color .15s, background .15s; }
.ct-plan input { position: absolute; opacity: 0; pointer-events: none; }
.ct-plan b { font-size: 14px; }
.ct-plan span { color: var(--text-primary); font-size: 13px; font-weight: 600; }
.ct-plan small { color: var(--text-muted); font-size: 12px; }
.ct-plan.on { border-color: var(--primary); background: var(--primary-soft); }
.ct-plan:has(input:focus-visible) { outline: 2px solid var(--primary); outline-offset: 2px; }
@media (max-width: 560px) {
  .ct-body { grid-template-columns: 1fr; }
  .ct-plans { grid-template-columns: 1fr; }
}
</style>
