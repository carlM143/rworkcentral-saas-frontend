<!-- Website › Contact: inquiry / demo request form (frontend only for now) -->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowRight, CheckCircle2, Clock3, Headphones, Mail, MapPin, MessageCircle, Phone, Send,
} from 'lucide-vue-next'
import { useSaasData } from '~/composables/saas/useSaasData'
import { useInquiries } from '~/composables/saas/useInquiries'

definePageMeta({ layout: 'website' })

const route = useRoute()
const { state } = useSaasData()
const inquiries = useInquiries()

// Contact details shown on the page. Replace the phone / Viber with the real ones.
const CONTACT = {
  email: state.settings.supportEmail,
  phone: '+63 9XX XXX XXXX',
  viber: '+63 9XX XXX XXXX',
  location: 'Davao City, Philippines',
  hours: 'Monday to Friday, 8:00 AM – 5:00 PM',
}

const TOPICS = [
  { value: 'pricing', label: 'Pricing and plans', icon: MessageCircle },
  { value: 'support', label: 'Help with my account', icon: Headphones },
  { value: 'other', label: 'Something else', icon: Mail },
] as const

const sizes = ['1–10', '11–25', '26–50', '51–100', '101–300', '300+']

const form = reactive({
  topic: (TOPICS.some(t => t.value === route.query.topic) ? String(route.query.topic) : 'pricing') as typeof TOPICS[number]['value'],
  name: '',
  company: '',
  email: '',
  phone: '',
  size: '',
  message: '',
})
const touched = ref(false)
const sending = ref(false)
const sent = ref(false)

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.name.trim().length < 2) e.name = 'Enter your name.'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email.'
  if (form.phone && !/^[0-9+\s-]{10,16}$/.test(form.phone)) e.phone = 'Enter a valid mobile number.'
  if (form.message.trim().length < 10) e.message = 'Tell us a little more (at least 10 characters).'
  return e
})
const show = (key: string) => touched.value && errors.value[key]

const submit = async () => {
  touched.value = true
  if (Object.keys(errors.value).length) return
  sending.value = true
  await new Promise(r => setTimeout(r, 900)) // sample only: later POST /api/saas/inquiries
  inquiries.add({ ...form }) // sample: shows up in Super Admin › Inquiries (same browser)
  sending.value = false
  sent.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const reset = () => {
  Object.assign(form, { name: '', company: '', email: '', phone: '', size: '', message: '' })
  touched.value = false
  sent.value = false
}

const channels = computed(() => [
  { icon: Mail, title: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}`, note: 'We reply within one business day' },
  { icon: Phone, title: 'Call or text', value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, '')}`, note: 'Business hours' },
  { icon: MessageCircle, title: 'Viber', value: CONTACT.viber, href: null, note: 'Chat with our team' },
  { icon: MapPin, title: 'Office', value: CONTACT.location, href: null, note: 'Serving companies nationwide' },
])
</script>

<template>
  <div class="contact">
    <!-- HEADER -->
    <section class="contact-hero">
      <div class="contact-hero__bg" aria-hidden="true">
        <div class="contact-hero__grid" />
        <span class="contact-hero__orb contact-hero__orb--1" />
        <span class="contact-hero__orb contact-hero__orb--2" />
      </div>
      <div class="rw-container contact-hero__inner">
        <span class="contact-hero__eyebrow"><Headphones :size="16" /> We're here to help</span>
        <h1>Talk to the RWorkCentral team</h1>
        <p>Questions about plans or help with your account? Send us a message and we'll get back to you.</p>
      </div>
    </section>

    <section class="contact-body">
      <div class="rw-container contact-grid">
        <!-- LEFT: form / success -->
        <div class="rw-card contact-card">
          <Transition name="rw-fade" mode="out-in">
            <div v-if="sent" key="sent" class="sent">
              <span class="sent__icon"><CheckCircle2 :size="32" /></span>
              <h2>Message sent!</h2>
              <p>
                Thanks, <b>{{ form.name.split(' ')[0] }}</b>. We'll reply to <b>{{ form.email }}</b>
                within one business day.
              </p>
              <div class="sent__actions">
                <NuxtLink to="/site/request-demo" class="rw-btn rw-btn--primary rw-btn--lg">Request a demo <ArrowRight :size="18" /></NuxtLink>
                <button type="button" class="rw-btn rw-btn--secondary rw-btn--lg" @click="reset">Send another</button>
              </div>
              <small>Sample screen: your message appears in Super Admin › Inquiries on this browser.</small>
            </div>

            <form v-else key="form" class="form" novalidate @submit.prevent="submit">
              <div>
                <h2>Send us a message</h2>
                <p class="form__sub">Fields marked <b>*</b> are required.</p>
              </div>

              <fieldset class="topics">
                <legend class="rw-label">What can we help with?</legend>
                <label
                  v-for="t in TOPICS"
                  :key="t.value"
                  class="topic"
                  :class="{ on: form.topic === t.value }"
                >
                  <input v-model="form.topic" type="radio" name="topic" :value="t.value">
                  <component :is="t.icon" :size="18" />
                  <span>{{ t.label }}</span>
                </label>
              </fieldset>

              <div class="form__grid">
                <label class="rw-field">
                  <span class="rw-label">Your name <b>*</b></span>
                  <input v-model="form.name" class="rw-input" :class="{ 'is-invalid': show('name') }" placeholder="Juan Dela Cruz" autocomplete="name">
                  <span v-if="show('name')" class="rw-error">{{ errors.name }}</span>
                </label>

                <label class="rw-field">
                  <span class="rw-label">Company</span>
                  <input v-model="form.company" class="rw-input" placeholder="e.g. Davao Fresh Foods Inc." autocomplete="organization">
                </label>

                <label class="rw-field">
                  <span class="rw-label">Email <b>*</b></span>
                  <input v-model="form.email" type="email" class="rw-input" :class="{ 'is-invalid': show('email') }" placeholder="you@company.com" autocomplete="email">
                  <span v-if="show('email')" class="rw-error">{{ errors.email }}</span>
                </label>

                <label class="rw-field">
                  <span class="rw-label">Mobile number</span>
                  <input v-model="form.phone" type="tel" class="rw-input" :class="{ 'is-invalid': show('phone') }" placeholder="09XX XXX XXXX" autocomplete="tel">
                  <span v-if="show('phone')" class="rw-error">{{ errors.phone }}</span>
                </label>

                <label class="rw-field form__wide">
                  <span class="rw-label">Number of employees</span>
                  <select v-model="form.size" class="rw-select">
                    <option value="">Choose one (optional)</option>
                    <option v-for="s in sizes" :key="s" :value="s">{{ s }} employees</option>
                  </select>
                </label>

                <label class="rw-field form__wide">
                  <span class="rw-label">Message <b>*</b></span>
                  <textarea
                    v-model="form.message"
                    class="rw-input rw-textarea"
                    :class="{ 'is-invalid': show('message') }"
                    rows="5"
                    maxlength="2000"
                    :placeholder="form.topic === 'demo' ? 'Tell us about your company and a good day and time for the demo.' : 'How can we help?'"
                  />
                  <span v-if="show('message')" class="rw-error">{{ errors.message }}</span>
                  <span v-else class="rw-hint">{{ form.message.length }}/2000</span>
                </label>
              </div>

              <button type="submit" class="rw-btn rw-btn--primary rw-btn--lg rw-btn--block" :disabled="sending">
                <span v-if="sending" class="spin" />
                <Send v-else :size="18" />
                {{ sending ? 'Sending...' : 'Send message' }}
              </button>
            </form>
          </Transition>
        </div>

        <!-- RIGHT: contact details -->
        <aside class="contact-aside">
          <div class="channels">
            <component
              :is="c.href ? 'a' : 'div'"
              v-for="c in channels"
              :key="c.title"
              :href="c.href ?? undefined"
              class="channel"
              :class="{ 'is-link': c.href }"
            >
              <span class="channel__icon"><component :is="c.icon" :size="20" /></span>
              <span class="channel__text">
                <small>{{ c.title }}</small>
                <strong>{{ c.value }}</strong>
                <em>{{ c.note }}</em>
              </span>
            </component>
          </div>

          <div class="hours">
            <Clock3 :size="18" />
            <div>
              <strong>Support hours</strong>
              <span>{{ CONTACT.hours }}</span>
            </div>
          </div>

          <div class="demo-box">
            <h3>Want to see it in action?</h3>
            <p>Book a free demo. We'll walk your team through RWorkCentral using your own setup.</p>
            <NuxtLink to="/site/request-demo" class="rw-btn rw-btn--lg demo-box__btn">Request a demo <ArrowRight :size="18" /></NuxtLink>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* HEADER */
.contact-hero { position: relative; isolation: isolate; overflow: hidden; padding: 64px 0 120px; background: linear-gradient(180deg, #06285d 0%, #062f6c 55%, #0b3f8f 100%); color: #fff; }
.contact-hero__bg { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; }
.contact-hero__grid {
  position: absolute; inset: -1px;
  background-image: linear-gradient(rgba(255, 255, 255, .06) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, .06) 1px, transparent 1px);
  background-size: 56px 56px;
  -webkit-mask-image: radial-gradient(ellipse 70% 80% at 50% 30%, #000 25%, transparent 80%);
  mask-image: radial-gradient(ellipse 70% 80% at 50% 30%, #000 25%, transparent 80%);
}
.contact-hero__orb { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .5; animation: c-float 20s ease-in-out infinite; }
.contact-hero__orb--1 { top: -200px; right: -100px; width: 520px; height: 520px; background: radial-gradient(circle, #327cff, transparent 65%); }
.contact-hero__orb--2 { bottom: -260px; left: -140px; width: 480px; height: 480px; background: radial-gradient(circle, #7c4dff, transparent 65%); opacity: .35; animation-duration: 24s; animation-direction: reverse; }
@keyframes c-float { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-70px, 50px); } }
.contact-hero__inner { position: relative; max-width: 820px; text-align: center; }
.contact-hero__eyebrow { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border: 1px solid rgba(255, 255, 255, .18); border-radius: 999px; background: rgba(255, 255, 255, .06); color: #b9d3ff; font-size: 13px; font-weight: 600; }
.contact-hero h1 { margin: 18px 0 14px; font-size: clamp(32px, 4.6vw, 50px); font-weight: 800; line-height: 1.1; letter-spacing: -1px; }
.contact-hero p { max-width: 640px; margin: 0 auto; color: #c9d8ee; font-size: 17px; line-height: 1.7; }

/* BODY */
.contact-body { position: relative; margin-top: -72px; padding-bottom: 88px; }
.contact-grid { display: grid; grid-template-columns: 1.25fr .75fr; gap: 28px; align-items: start; }
.contact-card { padding: 28px; box-shadow: 0 24px 60px rgba(4, 31, 76, .14); }

.form { display: flex; flex-direction: column; gap: 20px; }
.form h2, .sent h2 { margin: 0; font-size: 22px; font-weight: 800; }
.form__sub { margin: 4px 0 0; color: var(--text-muted); font-size: 13px; }
.form__sub b { color: var(--red); }
.form__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form__wide { grid-column: 1 / -1; }

.topics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0; padding: 0; border: 0; }
.topics legend { margin-bottom: 8px; padding: 0; }
.topic { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-card-soft); color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; transition: border-color .18s, box-shadow .18s, background .18s, color .18s; }
.topic input { position: absolute; opacity: 0; pointer-events: none; }
.topic svg { color: var(--primary); }
.topic:hover { border-color: color-mix(in srgb, var(--primary) 45%, var(--border)); }
.topic.on { border-color: var(--primary); background: var(--primary-soft); color: var(--text-primary); box-shadow: 0 0 0 3px rgba(36, 107, 253, .12); }
.topic:focus-within { box-shadow: 0 0 0 3px rgba(36, 107, 253, .25); }

.sent { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 28px 6px; text-align: center; }
.sent__icon { display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%; background: var(--green-soft); color: var(--green); animation: pop .5s cubic-bezier(.34, 1.56, .64, 1); }
.sent p { max-width: 440px; margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.7; }
.sent__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 6px; }
.sent__actions .rw-btn { font-weight: 700; }
.sent small { color: var(--text-muted); font-size: 12px; }
@keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }

/* ASIDE */
.contact-aside { display: flex; flex-direction: column; gap: 16px; }
.channels { display: grid; gap: 12px; }
.channel { display: flex; align-items: flex-start; gap: 14px; padding: 18px; border: 1px solid var(--border); border-radius: 16px; background: var(--bg-card); box-shadow: var(--shadow); transition: transform .18s ease, border-color .18s ease; }
.channel.is-link:hover { transform: translateY(-2px); border-color: var(--primary); }
.channel__icon { display: grid; flex-shrink: 0; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: var(--primary-soft); color: var(--primary); }
.channel__text { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
.channel__text small { color: var(--text-muted); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; }
.channel__text strong { overflow-wrap: anywhere; color: var(--text-primary); font-size: 15px; }
.channel__text em { color: var(--text-secondary); font-size: 13px; font-style: normal; }

.hours { display: flex; align-items: flex-start; gap: 12px; padding: 16px 18px; border: 1px dashed var(--primary); border-radius: 14px; background: var(--primary-soft); color: var(--primary); }
.hours div { display: flex; flex-direction: column; gap: 2px; }
.hours strong { color: var(--text-primary); font-size: 14px; }
.hours span { color: var(--text-secondary); font-size: 13px; }

.demo-box { position: relative; overflow: hidden; padding: 24px; border-radius: 18px; background: linear-gradient(160deg, #0b3f8f 0%, #062f6c 60%, #041f4c 100%); color: #fff; }
.demo-box::after { content: ''; position: absolute; top: -90px; right: -90px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(50, 124, 255, .5), transparent 65%); pointer-events: none; }
.demo-box h3 { position: relative; margin: 0; font-size: 18px; }
.demo-box p { position: relative; margin: 8px 0 18px; color: #c9d8ee; font-size: 14px; line-height: 1.6; }
.demo-box__btn { position: relative; background: #fff; color: #062f6c; }
.demo-box__btn:hover { background: #e8f0ff; }

.spin { width: 16px; height: 16px; border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff; border-radius: 50%; animation: s .7s linear infinite; }
@keyframes s { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .contact-hero__orb { animation: none; }
}
@media (max-width: 1024px) {
  .contact-grid { grid-template-columns: 1fr; }
  .topics { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .contact-hero { padding: 44px 0 104px; }
  .contact-card { padding: 20px; }
  .form__grid { grid-template-columns: 1fr; }
  .sent__actions .rw-btn { flex: 1; }
}
</style>
