<!-- Super Admin › Invoices (monthly HitPay payment links) -->
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CheckCircle2, Copy, FileText, Link2, ReceiptText, Search, Wallet, X } from 'lucide-vue-next'
import {
  INVOICE_STATUS, addMonth, fmtDate, peso, todayIso, useSaasData,
  type Invoice, type InvoiceStatus,
} from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'super-admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { state, tenantById } = useSaasData()
const today = todayIso()

const search = ref('')
const status = ref<InvoiceStatus | 'all'>('all')
const page = ref(1)
const PER_PAGE = 8

const sorted = computed(() => [...state.invoices].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)))
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return sorted.value.filter(i =>
    (status.value === 'all' || i.status === status.value)
    && (!q || i.number.toLowerCase().includes(q) || (tenantById(i.tenantId)?.name ?? '').toLowerCase().includes(q)),
  )
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER_PAGE)))
const rows = computed(() => filtered.value.slice((page.value - 1) * PER_PAGE, page.value * PER_PAGE))
watch([search, status], () => { page.value = 1 })

const month = today.slice(0, 7)
const totals = computed(() => ({
  collected: state.invoices.filter(i => i.status === 'paid' && (i.paidAt ?? '').startsWith(month)).reduce((s, i) => s + i.amount, 0),
  open: state.invoices.filter(i => i.status === 'open').reduce((s, i) => s + i.amount, 0),
  overdue: state.invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.amount, 0),
  overdueCount: state.invoices.filter(i => i.status === 'overdue').length,
}))

const copyLink = async (i: Invoice) => {
  const link = `https://securecheckout.hit-pay.com/payment-request/@rworkcentral/${i.number.toLowerCase()}` // sample link
  try { await navigator.clipboard.writeText(link) } catch { /* clipboard blocked */ }
  toast.info?.('Payment link copied', 'Sample link only. The real HitPay link comes from the backend.')
}

// ---------- mark as paid (manual, e.g. bank transfer) ----------
const paying = ref<Invoice | null>(null)
const payForm = reactive({ method: 'Bank transfer (manual)', date: today, reference: '' })
const openPay = (i: Invoice) => {
  paying.value = i
  Object.assign(payForm, { method: 'Bank transfer (manual)', date: today, reference: '' })
}
const confirmPay = () => {
  const i = paying.value!
  i.status = 'paid'
  i.paidAt = payForm.date
  i.method = payForm.method
  const t = tenantById(i.tenantId)
  if (t) {
    t.paidUntil = addMonth(t.paidUntil > today ? t.paidUntil : today)
    t.status = 'active'
  }
  toast.success?.('Invoice marked as paid', `${i.number} · ${t?.name ?? ''} now has access until ${fmtDate(t?.paidUntil)}.`)
  paying.value = null
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Invoices</h2>
        <p>Monthly bills sent as HitPay payment links. Paid automatically when HitPay confirms.</p>
      </div>
    </div>

    <div class="rw-kpis">
      <div class="rw-kpi"><span class="rw-kpi__icon green"><CheckCircle2 :size="22" /></span><div><small>Collected this month</small><strong>{{ peso(totals.collected) }}</strong><span>Paid invoices</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon blue"><ReceiptText :size="22" /></span><div><small>Open</small><strong>{{ peso(totals.open) }}</strong><span>Sent, not yet due</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon red"><Wallet :size="22" /></span><div><small>Overdue</small><strong>{{ peso(totals.overdue) }}</strong><span>{{ totals.overdueCount }} invoice(s)</span></div></div>
    </div>

    <section class="rw-card">
      <div class="rw-toolbar">
        <label class="rw-search">
          <Search :size="17" />
          <input v-model="search" class="rw-input" placeholder="Search invoice number or company…">
        </label>
        <select v-model="status" class="rw-select" aria-label="Status">
          <option value="all">All statuses</option>
          <option v-for="(s, key) in INVOICE_STATUS" :key="key" :value="key">{{ s.label }}</option>
        </select>
      </div>

      <div class="rw-table-wrap">
        <table class="rw-table">
          <thead><tr><th>Invoice</th><th>Company</th><th>Due date</th><th>Status</th><th class="rw-right">Amount</th><th class="rw-right">Actions</th></tr></thead>
          <tbody>
            <tr v-for="i in rows" :key="i.id">
              <td class="rw-td-main"><span class="rw-cell-main">{{ i.number }}</span><span class="rw-cell-sub">{{ i.period }}</span></td>
              <td data-label="Company">{{ tenantById(i.tenantId)?.name }}</td>
              <td data-label="Due date">{{ fmtDate(i.dueAt) }}<span v-if="i.paidAt" class="rw-cell-sub">Paid {{ fmtDate(i.paidAt) }} · {{ i.method }}</span></td>
              <td data-label="Status"><span class="rw-badge" :class="`rw-badge--${INVOICE_STATUS[i.status].tone}`">{{ INVOICE_STATUS[i.status].label }}</span></td>
              <td data-label="Amount" class="rw-right"><b>{{ peso(i.amount) }}</b></td>
              <td data-label="Actions" class="rw-right">
                <div class="acts">
                  <template v-if="i.status === 'open' || i.status === 'overdue'">
                    <button type="button" class="rw-btn rw-btn--ghost rw-btn--sm" title="Copy payment link" @click="copyLink(i)"><Copy :size="15" /><span class="hide-sm">Link</span></button>
                    <button type="button" class="rw-btn rw-btn--secondary rw-btn--sm" @click="openPay(i)"><CheckCircle2 :size="15" /> Mark paid</button>
                  </template>
                  <span v-else class="rw-hint"><FileText :size="14" /> Receipt</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!rows.length" class="rw-empty"><ReceiptText :size="28" /><p>No invoice matches the filters.</p></div>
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

    <!-- MARK AS PAID -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="paying" class="rw-overlay" @mousedown.self="paying = null">
          <form class="rw-modal" @submit.prevent="confirmPay">
            <div class="rw-modal__head">
              <div><h3>Mark {{ paying.number }} as paid</h3><p>Use this for payments outside HitPay, like a bank transfer. Access is restored right away.</p></div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="paying = null"><X :size="18" /></button>
            </div>
            <div class="rw-modal__body">
              <div class="pay-sum">
                <div><small>Company</small><b>{{ tenantById(paying.tenantId)?.name }}</b></div>
                <div><small>Amount</small><b>{{ peso(paying.amount) }}</b></div>
              </div>
              <label class="rw-field"><span class="rw-label">Payment method</span>
                <select v-model="payForm.method" class="rw-select">
                  <option>Bank transfer (manual)</option><option>GCash</option><option>Maya</option><option>QR Ph</option><option>Card</option><option>Cash</option>
                </select>
              </label>
              <label class="rw-field"><span class="rw-label">Date paid</span><input v-model="payForm.date" type="date" class="rw-input" :max="today"></label>
              <label class="rw-field"><span class="rw-label">Reference no. (optional)</span><input v-model="payForm.reference" class="rw-input" placeholder="e.g. bank reference"></label>
            </div>
            <div class="rw-modal__foot">
              <button type="button" class="rw-btn rw-btn--secondary" @click="paying = null">Cancel</button>
              <button type="submit" class="rw-btn rw-btn--success"><CheckCircle2 :size="17" /> Confirm payment</button>
            </div>
          </form>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.acts { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.rw-hint { display: inline-flex; align-items: center; gap: 5px; }
.pay-sum { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.pay-sum div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.pay-sum small { display: block; color: var(--text-muted); font-size: 12px; }
.pay-sum b { font-size: 16px; }
@media (max-width: 760px) { .hide-sm { display: none; } }
</style>
