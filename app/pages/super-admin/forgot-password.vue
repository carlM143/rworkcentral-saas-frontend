<!-- Super Admin › Forgot password -->
<script setup lang="ts">
import { ref } from 'vue'
import { ArrowLeft, KeyRound, MailCheck } from 'lucide-vue-next'
import SaasThemeToggle from '~/components/saas/SaasThemeToggle.vue'
import { useSuperAdminAuth } from '~/composables/saas/useSuperAdminAuth'
import '~/assets/css/saas.css'

definePageMeta({ layout: false })

const auth = useSuperAdminAuth()
const email = ref('')
const touched = ref(false)
const sending = ref(false)
const sent = ref(false)

const valid = () => /^\S+@\S+\.\S+$/.test(email.value)

const submit = async () => {
  touched.value = true
  if (!valid()) return
  sending.value = true
  await auth.requestReset(email.value)
  sending.value = false
  sent.value = true
}
</script>

<template>
  <div class="rw-app fp">
    <div class="fp__top"><SaasThemeToggle /></div>
    <div class="rw-card fp__card">
      <Transition name="rw-fade" mode="out-in">
        <div v-if="sent" key="sent" class="fp__done">
          <span class="fp__icon ok"><MailCheck :size="28" /></span>
          <h2>Check your email</h2>
          <p>If <b>{{ email }}</b> belongs to a Super Admin account, a link to reset the password is on its way. The link works for 60 minutes.</p>
          <NuxtLink to="/super-admin/login" class="rw-btn rw-btn--primary rw-btn--block">Back to sign in</NuxtLink>
        </div>

        <form v-else key="form" novalidate @submit.prevent="submit">
          <span class="fp__icon"><KeyRound :size="26" /></span>
          <h2>Forgot your password?</h2>
          <p>Enter the email of your Super Admin account and we will send a reset link.</p>
          <label class="rw-field">
            <span class="rw-label">Email address</span>
            <input v-model="email" type="email" class="rw-input" :class="{ 'is-invalid': touched && !valid() }" placeholder="you@rworkcentral.app" autocomplete="username">
            <span v-if="touched && !valid()" class="rw-error">Enter a valid email address.</span>
          </label>
          <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" :disabled="sending">{{ sending ? 'Sending…' : 'Send reset link' }}</button>
          <NuxtLink to="/super-admin/login" class="fp__back"><ArrowLeft :size="15" /> Back to sign in</NuxtLink>
        </form>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.fp { position: relative; display: grid; place-items: center; min-height: 100vh; padding: 24px 16px; background: radial-gradient(circle at 20% 0%, color-mix(in srgb, var(--primary) 14%, transparent), transparent 45%), var(--bg-main); }
.fp__top { position: absolute; top: 18px; right: 18px; }
.fp__card { width: min(440px, 100%); padding: 32px; animation: rise .5s cubic-bezier(.16, 1, .3, 1); }
.fp__card form, .fp__done { display: flex; flex-direction: column; gap: 16px; }
.fp__done { align-items: center; text-align: center; }
.fp__icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 16px; background: var(--primary-soft); color: var(--primary); }
.fp__icon.ok { border-radius: 50%; background: var(--green-soft); color: var(--green); animation: pop .5s cubic-bezier(.34, 1.56, .64, 1); }
.fp h2 { margin: 0; font-size: 24px; font-weight: 800; }
.fp p { margin: -6px 0 0; color: var(--text-secondary); font-size: 14px; line-height: 1.7; }
.fp__back { display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: var(--primary); font-size: 14px; font-weight: 600; }
@keyframes rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes pop { from { transform: scale(.3); opacity: 0; } }
@media (max-width: 480px) { .fp__card { padding: 22px 18px; } }
</style>
