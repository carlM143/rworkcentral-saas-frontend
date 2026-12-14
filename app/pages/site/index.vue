<!-- Website › Landing page -->
<script setup lang="ts">
import {
  ArrowRight, BadgeCheck, BarChart3, CalendarCheck2, CheckCircle2, Clock3, CreditCard, FileCheck2,
  HandCoins, Landmark, QrCode, ShieldCheck, Smartphone, UserPlus, Users, Wallet, Workflow,
} from 'lucide-vue-next'
import SaasPlanCard from '~/components/saas/SaasPlanCard.vue'
import { GRACE_DAYS, TRIAL_DAYS, useSaasData } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'website' })

const { state } = useSaasData()

const features = [
  { icon: Users, title: 'Employee records', text: '201 files, documents, government IDs and employment history in one place.' },
  { icon: Clock3, title: 'Timekeeping', text: 'QR and biometric time logs, late and undertime, corrections with approval.' },
  { icon: Wallet, title: 'Payroll', text: 'Semi-monthly payroll with overtime, holiday pay, deductions and payslips.' },
  { icon: Landmark, title: 'Government contributions', text: 'SSS, PhilHealth, Pag-IBIG and BIR withholding tax, ready for reports.' },
  { icon: CalendarCheck2, title: 'Leave & holidays', text: 'Leave credits and policies, regular and special holidays by location.' },
  { icon: Workflow, title: 'Approval workflows', text: 'Set approvers per department for leave, overtime, WFH and more.' },
  { icon: HandCoins, title: 'Loans', text: 'Company and government loans with automatic payroll deductions.' },
  { icon: FileCheck2, title: 'Evaluations', text: 'Send evaluation forms to evaluators and collect them online.' },
  { icon: BarChart3, title: 'Reports & analytics', text: 'Payroll, contribution, 13th-month and compliance reports in a click.' },
]

const steps = [
  { icon: UserPlus, title: `Start your ${TRIAL_DAYS}-day free trial`, text: 'Sign up with your company details. No credit card needed.' },
  { icon: Users, title: 'Set up your company', text: 'Add departments, schedules and employees, or import them from a file.' },
  { icon: CreditCard, title: 'Pay monthly when billed', text: 'We send a payment link each month. Pay with GCash, Maya, QR Ph or card.' },
]

const highlights = [
  { value: '13', label: 'HR modules' },
  { value: 'PH', label: 'SSS · PhilHealth · Pag-IBIG · BIR' },
  { value: `${TRIAL_DAYS} days`, label: 'Free trial' },
  { value: '24/7', label: 'Web & mobile access' },
]
</script>

<template>
  <div class="landing">
    <!-- HERO -->
    <section class="hero">
      <div class="hero__glow" aria-hidden="true" />
      <div class="rw-container hero__grid">
        <div class="hero__copy">
          <span class="hero__eyebrow"><BadgeCheck :size="16" /> Built for Philippine companies</span>
          <h1>HR, timekeeping and payroll <span>in one place.</span></h1>
          <p>
            RWorkCentral handles your employees, attendance, leave, payroll and government contributions,
            so HR spends less time on spreadsheets and more time on people.
          </p>
          <div class="hero__cta">
            <NuxtLink to="/site/signup" class="rw-btn rw-btn--primary rw-btn--lg">
              Start {{ TRIAL_DAYS }}-day free trial <ArrowRight :size="18" />
            </NuxtLink>
            <NuxtLink to="/site/pricing" class="rw-btn rw-btn--lg hero__ghost">See pricing</NuxtLink>
          </div>
          <ul class="hero__notes">
            <li><CheckCircle2 :size="16" /> No credit card needed</li>
            <li><CheckCircle2 :size="16" /> Pay monthly, no auto-charge</li>
          </ul>
        </div>

        <!-- Product preview (illustration made with HTML) -->
        <div class="hero__preview" aria-hidden="true">
          <div class="mock">
            <div class="mock__bar"><i /><i /><i /><span>app.rworkcentral.app/admin</span></div>
            <div class="mock__body">
              <div class="mock__stats">
                <div><small>Employees</small><b>128</b><em class="up">+6 this month</em></div>
                <div><small>Present today</small><b>117</b><em>91% attendance</em></div>
                <div><small>Next payroll</small><b>Dec 15</b><em>Cutoff 2</em></div>
              </div>
              <div class="mock__chart">
                <small>Attendance this week</small>
                <div class="mock__bars">
                  <span style="--h: 72%" /><span style="--h: 88%" /><span style="--h: 81%" /><span style="--h: 94%" /><span style="--h: 90%" /><span style="--h: 46%" /><span style="--h: 30%" />
                </div>
              </div>
              <div class="mock__list">
                <div><span class="dot green" /> Leave approved · Ana Cruz <em>2m ago</em></div>
                <div><span class="dot blue" /> Payroll generated · Cutoff 1 <em>1h ago</em></div>
                <div><span class="dot orange" /> Overtime request · Mark Reyes <em>3h ago</em></div>
              </div>
            </div>
          </div>
          <div class="float float--a"><QrCode :size="18" /> Time in · 7:58 AM</div>
          <div class="float float--b"><ShieldCheck :size="18" /> Payslip sent</div>
        </div>
      </div>
    </section>

    <!-- HIGHLIGHTS -->
    <section class="rw-container highlights-wrap">
      <div class="highlights rw-reveal">
        <div v-for="h in highlights" :key="h.label" class="highlight">
          <strong>{{ h.value }}</strong>
          <span>{{ h.label }}</span>
        </div>
      </div>
    </section>

    <!-- FEATURES -->
    <section id="features" class="section">
      <div class="rw-container">
        <header class="section__head rw-reveal">
          <span class="section__eyebrow">Features</span>
          <h2>Everything HR needs, from hiring to payday</h2>
          <p>One system for admins, HR, supervisors and employees, with an employee portal on any phone.</p>
        </header>
        <div class="features">
          <article v-for="(f, i) in features" :key="f.title" class="feature rw-reveal" :style="{ transitionDelay: `${(i % 3) * 80}ms` }">
            <span class="feature__icon"><component :is="f.icon" :size="22" /></span>
            <h3>{{ f.title }}</h3>
            <p>{{ f.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- PORTAL -->
    <section class="section section--soft">
      <div class="rw-container split rw-reveal">
        <div>
          <span class="section__eyebrow">Employee Portal</span>
          <h2>Employees help themselves</h2>
          <p class="split__text">
            Employees file leave, overtime and WFH requests, scan QR for attendance,
            and download payslips from their phone. HR just approves.
          </p>
          <ul class="checks">
            <li><CheckCircle2 :size="18" /> Requests with approval tracking</li>
            <li><CheckCircle2 :size="18" /> Payslips and leave credits anytime</li>
            <li><CheckCircle2 :size="18" /> Works on Android, iPhone and desktop</li>
          </ul>
        </div>
        <div class="phone" aria-hidden="true">
          <div class="phone__screen">
            <div class="phone__top"><Smartphone :size="16" /> Employee Portal</div>
            <div class="phone__card"><small>Leave credits</small><b>12.5 days</b></div>
            <div class="phone__card"><small>Next payslip</small><b>Dec 15</b></div>
            <div class="phone__btn">File a leave request</div>
            <div class="phone__btn ghost">Scan QR to time in</div>
          </div>
        </div>
      </div>
    </section>

    <!-- HOW IT WORKS -->
    <section id="how" class="section">
      <div class="rw-container">
        <header class="section__head rw-reveal">
          <span class="section__eyebrow">How it works</span>
          <h2>Up and running in a day</h2>
        </header>
        <ol class="steps">
          <li v-for="(s, i) in steps" :key="s.title" class="step rw-reveal" :style="{ transitionDelay: `${i * 90}ms` }">
            <span class="step__num">{{ i + 1 }}</span>
            <span class="step__icon"><component :is="s.icon" :size="22" /></span>
            <h3>{{ s.title }}</h3>
            <p>{{ s.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- PRICING TEASER -->
    <section class="section section--soft">
      <div class="rw-container">
        <header class="section__head rw-reveal">
          <span class="section__eyebrow">Pricing</span>
          <h2>Simple monthly plans</h2>
          <p>Start free for {{ TRIAL_DAYS }} days. Choose a plan when you are ready.</p>
        </header>
        <div class="plans rw-reveal">
          <SaasPlanCard v-for="p in state.plans.filter(x => x.active)" :key="p.id" :plan="p" compact />
        </div>
        <p class="plans__more rw-reveal">
          <NuxtLink to="/site/pricing">Compare all features <ArrowRight :size="16" /></NuxtLink>
        </p>
      </div>
    </section>

    <!-- BILLING -->
    <section class="section">
      <div class="rw-container billing rw-reveal">
        <div class="billing__icon"><CreditCard :size="26" /></div>
        <div>
          <h2>Pay monthly. Only when you are billed.</h2>
          <p>
            Every month we send a secure HitPay payment link to your email and inside the app.
            Pay with GCash, Maya, QR Ph or card. Your card is never saved or charged automatically.
            If a bill stays unpaid for {{ GRACE_DAYS }} days after the due date, access is paused until payment.
            Your data stays safe.
          </p>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="cta">
      <div class="rw-container cta__inner rw-reveal">
        <h2>Ready to simplify HR?</h2>
        <p>Try every feature free for {{ TRIAL_DAYS }} days. No credit card needed.</p>
        <NuxtLink to="/site/signup" class="rw-btn rw-btn--lg cta__btn">Start free trial <ArrowRight :size="18" /></NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* HERO */
.hero { position: relative; overflow: hidden; padding: 72px 0 96px; background: linear-gradient(180deg, #06285d 0%, #062f6c 55%, #0b3f8f 100%); color: #fff; }
.hero__glow { position: absolute; top: -200px; right: -160px; width: 620px; height: 620px; border-radius: 50%; background: radial-gradient(circle, rgba(50, 124, 255, .45), transparent 65%); pointer-events: none; }
.hero__grid { position: relative; display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: clamp(40px, 6vw, 96px); }
.hero__eyebrow { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border: 1px solid rgba(255, 255, 255, .18); border-radius: 999px; background: rgba(255, 255, 255, .06); color: #b9d3ff; font-size: 13px; font-weight: 600; }
.hero h1 { margin: 18px 0 16px; font-size: clamp(34px, 5vw, 56px); font-weight: 800; line-height: 1.08; letter-spacing: -1.2px; }
.hero h1 span { background: linear-gradient(90deg, #7fb0ff, #c7dcff); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero__copy > p { max-width: 600px; margin: 0; color: #c9d8ee; font-size: 17px; line-height: 1.7; }
.hero__cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
.hero__ghost { border-color: rgba(255, 255, 255, .28); background: rgba(255, 255, 255, .06); color: #fff; }
.hero__ghost:hover { background: rgba(255, 255, 255, .12); }
.hero__notes { display: flex; flex-wrap: wrap; gap: 18px; margin: 22px 0 0; padding: 0; list-style: none; color: #c9d8ee; font-size: 14px; }
.hero__notes li { display: inline-flex; align-items: center; gap: 7px; }
.hero__notes svg { color: #5fd39b; }

.hero__preview { position: relative; }
.mock { overflow: hidden; border: 1px solid rgba(255, 255, 255, .14); border-radius: 16px; background: var(--bg-card); color: var(--text-primary); box-shadow: 0 30px 70px rgba(0, 0, 0, .35); transform: perspective(1400px) rotateY(-6deg) rotateX(3deg); animation: float-in 1s cubic-bezier(.16, 1, .3, 1) both; }
.mock__bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid var(--border-soft); background: var(--bg-card-soft); }
.mock__bar i { width: 10px; height: 10px; border-radius: 50%; background: #ef4444; }
.mock__bar i:nth-child(2) { background: #f59e0b; }
.mock__bar i:nth-child(3) { background: #16a663; }
.mock__bar span { margin-left: 10px; color: var(--text-muted); font-size: 12px; }
.mock__body { display: grid; gap: 14px; padding: 16px; }
.mock__stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.mock__stats div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 10px; }
.mock__stats small, .mock__chart small { display: block; color: var(--text-muted); font-size: 11px; }
.mock__stats b { display: block; margin: 2px 0; font-size: 20px; }
.mock__stats em { color: var(--text-secondary); font-size: 11px; font-style: normal; }
.mock__stats em.up { color: var(--green); }
.mock__chart { padding: 12px; border: 1px solid var(--border-soft); border-radius: 10px; }
.mock__bars { display: flex; align-items: flex-end; gap: 8px; height: 90px; margin-top: 10px; }
.mock__bars span { flex: 1; height: var(--h); border-radius: 6px 6px 3px 3px; background: linear-gradient(180deg, #4b8bff, #246bfd); transform-origin: bottom; animation: grow .9s cubic-bezier(.16, 1, .3, 1) both; }
.mock__bars span:nth-child(2) { animation-delay: .06s; }
.mock__bars span:nth-child(3) { animation-delay: .12s; }
.mock__bars span:nth-child(4) { animation-delay: .18s; }
.mock__bars span:nth-child(5) { animation-delay: .24s; }
.mock__bars span:nth-child(6) { animation-delay: .3s; opacity: .55; }
.mock__bars span:nth-child(7) { animation-delay: .36s; opacity: .55; }
.mock__list { display: grid; gap: 8px; }
.mock__list div { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 9px; background: var(--bg-card-soft); font-size: 12px; }
.mock__list em { margin-left: auto; color: var(--text-muted); font-style: normal; }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.dot.green { background: var(--green); }
.dot.blue { background: var(--primary); }
.dot.orange { background: var(--orange); }
.float { position: absolute; display: inline-flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 12px; background: var(--bg-card); color: var(--text-primary); font-size: 13px; font-weight: 600; box-shadow: 0 14px 34px rgba(0, 0, 0, .25); animation: bob 4s ease-in-out infinite; }
.float svg { color: var(--primary); }
.float--a { bottom: -18px; left: -22px; }
.float--b { top: -16px; right: -10px; animation-delay: -2s; }
.float--b svg { color: var(--green); }
@keyframes float-in { from { opacity: 0; transform: perspective(1400px) rotateY(-6deg) rotateX(3deg) translateY(30px); } }
@keyframes grow { from { transform: scaleY(0); } }
@keyframes bob { 50% { transform: translateY(-8px); } }

/* HIGHLIGHTS */
.highlights-wrap { position: relative; z-index: 2; margin-top: -44px; }
.highlights { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; overflow: hidden; border: 1px solid var(--border); border-radius: 16px; background: var(--border); box-shadow: var(--shadow); }
.highlight { padding: 22px 20px; background: var(--bg-card); text-align: center; }
.highlight strong { display: block; color: var(--primary); font-size: 26px; font-weight: 800; }
.highlight span { color: var(--text-secondary); font-size: 14px; }

/* SECTIONS */
.section { padding: 88px 0; }
.section--soft { background: var(--bg-card-soft); border-top: 1px solid var(--border-soft); border-bottom: 1px solid var(--border-soft); }
.section__head { max-width: 680px; margin: 0 auto 44px; text-align: center; }
.section__eyebrow { color: var(--primary); font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
.section h2 { margin: 10px 0 12px; font-size: clamp(26px, 3.4vw, 38px); font-weight: 800; line-height: 1.15; letter-spacing: -.6px; }
.section__head p { margin: 0; color: var(--text-secondary); font-size: 17px; }

.features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.feature { padding: 24px; border: 1px solid var(--border); border-radius: 16px; background: var(--bg-card); transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease, opacity .6s ease; }
.feature:hover { transform: translateY(-4px); border-color: color-mix(in srgb, var(--primary) 40%, var(--border)); box-shadow: 0 16px 36px rgba(16, 24, 40, .1); }
.feature__icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 12px; background: var(--primary-soft); color: var(--primary); }
.feature h3 { margin: 16px 0 6px; font-size: 17px; }
.feature p { margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.6; }

.split { display: grid; grid-template-columns: 1.1fr .9fr; align-items: center; gap: 48px; }
.split h2 { text-align: left; }
.split__text { margin: 0; color: var(--text-secondary); font-size: 17px; line-height: 1.7; }
.checks { display: grid; gap: 12px; margin: 22px 0 0; padding: 0; list-style: none; font-size: 15px; }
.checks li { display: flex; align-items: center; gap: 10px; }
.checks svg { flex-shrink: 0; color: var(--green); }
.phone { justify-self: center; width: 260px; padding: 12px; border-radius: 36px; background: linear-gradient(160deg, #0b3f8f, #041f4c); box-shadow: 0 30px 60px rgba(4, 31, 76, .35); }
.phone__screen { display: grid; gap: 10px; padding: 18px 14px 22px; border-radius: 26px; background: var(--bg-card); }
.phone__top { display: flex; align-items: center; gap: 6px; color: var(--primary); font-size: 13px; font-weight: 700; }
.phone__card { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; }
.phone__card small { display: block; color: var(--text-muted); font-size: 12px; }
.phone__card b { font-size: 20px; }
.phone__btn { padding: 12px; border-radius: 12px; background: var(--primary); color: #fff; font-size: 14px; font-weight: 600; text-align: center; }
.phone__btn.ghost { border: 1px solid var(--border); background: transparent; color: var(--text-primary); }

.steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin: 0; padding: 0; list-style: none; counter-reset: step; }
.step { position: relative; padding: 28px 24px; border: 1px solid var(--border); border-radius: 16px; background: var(--bg-card); }
.step__num { position: absolute; top: 18px; right: 20px; color: var(--border); font-size: 44px; font-weight: 800; line-height: 1; }
.step__icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--primary); color: #fff; box-shadow: 0 8px 20px rgba(36, 107, 253, .3); }
.step h3 { margin: 18px 0 6px; font-size: 17px; }
.step p { margin: 0; color: var(--text-secondary); font-size: 15px; line-height: 1.6; }

.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; align-items: start; }
.plans__more { margin: 26px 0 0; text-align: center; }
.plans__more a { display: inline-flex; align-items: center; gap: 6px; color: var(--primary); font-size: 15px; font-weight: 600; }

.billing { display: flex; gap: 24px; align-items: flex-start; padding: 32px; border: 1px solid color-mix(in srgb, var(--primary) 30%, var(--border)); border-radius: 18px; background: var(--primary-soft); }
.billing__icon { display: grid; flex-shrink: 0; place-items: center; width: 56px; height: 56px; border-radius: 14px; background: var(--primary); color: #fff; }
.billing h2 { margin: 0 0 10px; font-size: clamp(22px, 2.6vw, 28px); }
.billing p { margin: 0; color: var(--text-secondary); font-size: 16px; line-height: 1.7; }

.cta { padding: 80px 0; background: linear-gradient(120deg, #1e6df3, #062f6c); color: #fff; text-align: center; }
.cta h2 { margin: 0; font-size: clamp(26px, 3.4vw, 38px); font-weight: 800; }
.cta p { margin: 10px 0 26px; color: #d5e2f3; font-size: 17px; }
.cta__btn { background: #fff; color: #062f6c; }
.cta__btn:hover { background: #eaf1ff; }

@media (max-width: 1024px) {
  .hero__grid, .split { grid-template-columns: 1fr; }
  .hero__preview { max-width: 560px; margin: 10px auto 0; width: 100%; }
  .features, .plans { grid-template-columns: repeat(2, 1fr); }
  .steps { grid-template-columns: 1fr; }
  .phone { margin-top: 10px; }
}
@media (max-width: 720px) {
  .hero { padding: 48px 0 84px; }
  .hero__cta .rw-btn { flex: 1; }
  .highlights { grid-template-columns: repeat(2, 1fr); }
  .highlights-wrap { margin-top: -40px; }
  .features, .plans { grid-template-columns: 1fr; }
  .section { padding: 64px 0; }
  .billing { flex-direction: column; padding: 24px; }
  .mock__stats { grid-template-columns: 1fr 1fr; }
  .mock__stats div:last-child { display: none; }
  .float--a { left: 6px; bottom: -22px; }
  .float--b { right: 6px; }
}
</style>
