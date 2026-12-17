<!-- Super Admin › Tenants (client companies): create accounts after a demo, collect payments (HitPay link or recorded by hand) -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  Ban, Banknote, Building2, ExternalLink, Link2, Mail, Phone, Plus, RotateCcw, Search, UserRound, X,
} from 'lucide-vue-next'
import {
  TENANT_STATUS, daysBetween, fmtDate, peso, todayIso, useSaasData,
  type Tenant, type TenantStatus, limitShort, limitText,
} from '~/composables/saas/useSaasData'
import SaasCreateTenantModal from '~/components/saas/SaasCreateTenantModal.vue'
import SaasPaymentModal from '~/components/saas/SaasPaymentModal.vue'

definePageMeta({ layout: 'super-admin' })

const route = useRoute()
const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { state, planById } = useSaasData()
const today = todayIso()

const search = ref('')
const status = ref<TenantStatus | 'all'>((route.query.status as TenantStatus) || 'all')
const plan = ref('all')
const page = ref(1)
const PER_PAGE = 8

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return state.tenants.filter(t =>
    (status.value === 'all' || t.status === status.value)
    && (plan.value === 'all' || t.planId === plan.value)
    && (!q || [t.name, t.code, t.contact, t.email].some(v => v.toLowerCase().includes(q))),
  )
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER_PAGE)))
const rows = computed(() => filtered.value.slice((page.value - 1) * PER_PAGE, page.value * PER_PAGE))
watch([search, status, plan], () => { page.value = 1 })

const counts = computed(() => {
  const c: Record<string, number> = { all: state.tenants.length }
  for (const t of state.tenants) c[t.status] = (c[t.status] ?? 0) + 1
  return c
})
const tabs: { key: TenantStatus | 'all', label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'pending', label: 'Awaiting payment' },
  { key: 'suspended', label: 'No access' },
]

const untilText = (t: Tenant) => {
  const d = daysBetween(today, t.paidUntil)
  if (t.status === 'pending') return 'Not paid yet'
  if (d < 0) return `Ended ${Math.abs(d)} day(s) ago`
  return `${d} day(s) left`
}

// ---------- drawer ----------
const selected = ref<Tenant | null>(null)
const usage = computed(() => {
  if (!selected.value) return { pct: 0, max: 0 }
  const max = planById(selected.value.planId)?.maxEmployees ?? 0
  return { max, pct: max ? Math.min(100, Math.round((selected.value.employees / max) * 100)) : 0 }
})

const HITPAY_DASHBOARD = 'https://dashboard.hit-pay.com' // receipts and payouts live here

const turnOff = (t: Tenant) => {
  t.status = 'suspended'
  toast.warning?.('Access turned off', `${t.name} can no longer sign in.`)
}
const turnOn = (t: Tenant) => {
  t.status = t.paidUntil >= today ? 'active' : 'pending'
  toast.success?.('Access turned on', t.status === 'active' ? `${t.name} can sign in again.` : `${t.name} will open after their next HitPay payment.`)
}
// ---------- create tenant / payment ----------
const creating = ref(false)
const paying = ref<Tenant | null>(null)
const onCreated = (t: Tenant) => {
  creating.value = false
  status.value = 'all'
  search.value = ''
  selected.value = t
  toast.success?.('Tenant created', `${t.name} (${t.code}). Collect the first payment to open the account.`)
}
const onPaid = (t: Tenant) => {
  paying.value = null
  selected.value = t
}

// open a tenant from a link: /super-admin/tenants?open=13
onMounted(() => {
  const id = Number(route.query.open)
  if (id) selected.value = state.tenants.find(t => t.id === id) ?? null
})

const changePlan = (t: Tenant, planId: string) => {
  t.planId = planId
  toast.success?.('Plan changed', `${t.name} is now on ${planById(planId)?.name}. New price applies on the next bill.`)
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Tenants</h2>
        <p>Client companies, their plan and subscription. Create the account after the demo, then collect the payment.</p>
      </div>
      <div class="head-btns">
        <a :href="HITPAY_DASHBOARD" target="_blank" rel="noopener" class="rw-btn rw-btn--secondary"><ExternalLink :size="17" /> HitPay dashboard</a>
        <button type="button" class="rw-btn rw-btn--primary" @click="creating = true"><Plus :size="18" /> Add tenant</button>
      </div>
    </div>

    <!-- STATUS TABS -->
    <div class="tabs" role="tablist">
      <button
        v-for="t in tabs" :key="t.key" type="button" role="tab"
        class="tabs__btn" :class="{ on: status === t.key }" :aria-selected="status === t.key"
        @click="status = t.key"
      >
        {{ t.label }} <span>{{ counts[t.key] ?? 0 }}</span>
      </button>
    </div>

    <section class="rw-card">
      <div class="rw-toolbar">
        <label class="rw-search">
          <Search :size="17" />
          <input v-model="search" class="rw-input" placeholder="Search company, code, contact or email…">
        </label>
        <select v-model="plan" class="rw-select" aria-label="Plan">
          <option value="all">All plans</option>
          <option v-for="p in state.plans" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>

      <div class="rw-table-wrap">
        <table class="rw-table">
          <thead>
            <tr><th>Company</th><th>Plan</th><th>Employees</th><th>Status</th><th>Active until</th><th>Contact</th></tr>
          </thead>
          <tbody>
            <tr v-for="t in rows" :key="t.id" class="clickable" tabindex="0" @click="selected = t" @keydown.enter="selected = t">
              <td class="rw-td-main">
                <div class="co">
                  <span class="co__logo">{{ t.name.slice(0, 2).toUpperCase() }}</span>
                  <div><span class="rw-cell-main">{{ t.name }}</span><span class="rw-cell-sub">{{ t.code }} · since {{ fmtDate(t.createdAt) }}</span></div>
                </div>
              </td>
              <td data-label="Plan"><b>{{ planById(t.planId)?.name }}</b><span class="rw-cell-sub">{{ peso(planById(t.planId)?.price ?? 0) }}/mo</span></td>
              <td data-label="Employees">{{ t.employees }} / {{ limitShort(planById(t.planId)?.maxEmployees ?? 0) }}</td>
              <td data-label="Status"><span class="rw-badge" :class="`rw-badge--${TENANT_STATUS[t.status].tone}`">{{ TENANT_STATUS[t.status].label }}</span></td>
              <td data-label="Active until">{{ fmtDate(t.paidUntil) }}<span class="rw-cell-sub">{{ untilText(t) }}</span></td>
              <td data-label="Contact">{{ t.contact }}<span class="rw-cell-sub">{{ t.email }}</span></td>
            </tr>
          </tbody>
        </table>
        <div v-if="!rows.length" class="rw-empty"><Building2 :size="28" /><p>No tenant matches the filters.</p></div>
      </div>

      <div class="rw-pager">
        <span>Showing {{ filtered.length ? (page - 1) * PER_PAGE + 1 : 0 }}–{{ Math.min(page * PER_PAGE, filtered.length) }} of {{ filtered.length }}</span>
        <div class="rw-pager__btns">
          <button type="button" :disabled="page === 1" aria-label="Previous page" @click="page--">‹</button>
          <button v-for="n in pages" :key="n" type="button" :class="{ 'is-active': n === page }" @click="page = n">{{ n }}</button>
          <button type="button" :disabled="page === pages" aria-label="Next page" @click="page++">›</button>
        </div>
      </div>
    </section>

    <!-- TENANT DRAWER -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="selected" class="rw-overlay rw-drawer-overlay" @mousedown.self="selected = null">
          <aside class="rw-drawer" role="dialog" aria-modal="true" :aria-label="selected.name">
            <div class="rw-modal__head">
              <span class="co__logo lg">{{ selected.name.slice(0, 2).toUpperCase() }}</span>
              <div style="min-width:0">
                <h3>{{ selected.name }}</h3>
                <p>{{ selected.code }} · since {{ fmtDate(selected.createdAt) }}</p>
              </div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="selected = null"><X :size="18" /></button>
            </div>

            <div class="rw-modal__body">
              <div class="status-box" :class="TENANT_STATUS[selected.status].tone">
                <span class="rw-badge" :class="`rw-badge--${TENANT_STATUS[selected.status].tone}`">{{ TENANT_STATUS[selected.status].label }}</span>
                <p>{{ TENANT_STATUS[selected.status].hint }}<template v-if="selected.status !== 'pending'"> · Active until <b>{{ fmtDate(selected.paidUntil) }}</b></template></p>
              </div>

              <div>
                <p class="sec-title">Plan</p>
                <select class="rw-select" :value="selected.planId" @change="changePlan(selected!, ($event.target as HTMLSelectElement).value)">
                  <option v-for="p in state.plans" :key="p.id" :value="p.id">{{ p.name }} · {{ peso(p.price) }}/mo · {{ limitText(p.maxEmployees).toLowerCase() }}</option>
                </select>
              </div>

              <div>
                <p class="sec-title">Employees used</p>
                <div class="usage"><b>{{ selected.employees }}</b> of {{ limitShort(usage.max) }}</div>
                <div class="rw-meter"><span :class="{ warn: usage.pct >= 85 && usage.pct < 100, full: usage.pct >= 100 }" :style="{ width: `${usage.pct}%` }" /></div>
              </div>

              <div>
                <p class="sec-title">Contact</p>
                <dl class="rw-dl">
                  <div><dt><UserRound :size="13" /> Admin</dt><dd>{{ selected.contact }}</dd></div>
                  <div><dt><Phone :size="13" /> Mobile</dt><dd>{{ selected.phone }}</dd></div>
                  <div style="grid-column:1/-1"><dt><Mail :size="13" /> Email</dt><dd>{{ selected.email }}</dd></div>
                </dl>
              </div>

              <div>
                <p class="sec-title">Payments</p>
                <button type="button" class="rw-btn rw-btn--block pay-btn" :class="selected.status === 'pending' ? 'rw-btn--primary' : 'rw-btn--secondary'" @click="paying = selected">
                  <Banknote :size="17" /> {{ selected.status === 'pending' ? 'Collect first payment' : 'Renew / record payment' }}
                </button>
                <ul class="pays">
                  <li v-for="py in selected.payments ?? []" :key="py.id">
                    <span class="pays__icon" :class="py.via"><Link2 v-if="py.via === 'hitpay'" :size="15" /><Banknote v-else :size="15" /></span>
                    <div><b>{{ py.method }} · {{ peso(py.amount) }}</b><small>{{ fmtDate(py.paidAt) }} · Ref {{ py.reference }} · until {{ fmtDate(py.coversUntil) }}</small></div>
                  </li>
                  <li v-if="!(selected.payments ?? []).length" class="muted">No payment yet.</li>
                </ul>
              </div>
            </div>

            <div class="rw-modal__foot drawer-actions">
              <a :href="`mailto:${selected.email}`" class="rw-btn rw-btn--secondary rw-btn--sm"><Mail :size="16" /> Email admin</a>
              <button v-if="selected.status !== 'suspended'" type="button" class="rw-btn rw-btn--danger rw-btn--sm" @click="turnOff(selected!)"><Ban :size="16" /> Turn off access</button>
              <button v-else type="button" class="rw-btn rw-btn--primary rw-btn--sm" @click="turnOn(selected!)"><RotateCcw :size="16" /> Turn on access</button>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <SaasCreateTenantModal :open="creating" @close="creating = false" @created="onCreated" />
    <SaasPaymentModal :tenant="paying" @close="paying = null" @paid="onPaid" />
  </div>
</template>

<style scoped>
.tabs { display: flex; gap: 6px; margin-bottom: 14px; overflow-x: auto; padding-bottom: 2px; }
.tabs__btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-card); color: var(--text-secondary); font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.tabs__btn span { padding: 0 7px; border-radius: 999px; background: var(--bg-card-soft); font-size: 12px; }
.tabs__btn.on { border-color: var(--primary); background: var(--primary); color: #fff; }
.tabs__btn.on span { background: rgba(255, 255, 255, .2); }

.clickable { cursor: pointer; }
.clickable:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.co { display: flex; align-items: center; gap: 12px; }
.co__logo { display: grid; flex-shrink: 0; place-items: center; width: 38px; height: 38px; border-radius: 10px; background: var(--primary-soft); color: var(--primary); font-size: 13px; font-weight: 800; }
.co__logo.lg { width: 46px; height: 46px; font-size: 15px; }

.status-box { padding: 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg-card-soft); }
.status-box p { margin: 8px 0 0; color: var(--text-secondary); font-size: 13px; }
.status-box.red { border-color: color-mix(in srgb, var(--red) 35%, var(--border)); }
.status-box.orange { border-color: color-mix(in srgb, var(--orange) 35%, var(--border)); }
.sec-title { margin: 0 0 8px; color: var(--text-muted); font-size: 12px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; }
.usage { margin-bottom: 8px; color: var(--text-secondary); font-size: 14px; }
.usage b { color: var(--text-primary); font-size: 18px; }
.rw-dl dt { display: flex; align-items: center; gap: 5px; }
a.rw-btn { text-decoration: none; }
.head-btns { display: flex; flex-wrap: wrap; gap: 8px; }
.pay-btn { gap: 8px; margin-bottom: 10px; }
.pays { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.pays li { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--border-soft); border-radius: 10px; }
.pays b { display: block; font-size: 13px; }
.pays small { color: var(--text-muted); font-size: 12px; }
.pays .muted { color: var(--text-muted); font-size: 13px; }
.pays__icon { display: grid; flex-shrink: 0; place-items: center; width: 30px; height: 30px; border-radius: 8px; }
.pays__icon.hitpay { background: rgba(124, 58, 237, .12); color: #7c3aed; }
.pays__icon.external { background: var(--green-soft); color: var(--green); }
.drawer-actions { justify-content: stretch; }
.drawer-actions .rw-btn { flex: 1 1 calc(50% - 10px); }
</style>
