<!-- Super Admin › Inquiries: demo requests (website Request a demo page) and Contact page messages.
     After the demo: Create tenant → collect the payment in Tenants. -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  ArrowRight, Briefcase, Building2, CalendarCheck, CheckCircle2, Globe, Inbox, Mail, MapPin, MessageSquareText,
  MonitorCog, Package, Phone, RefreshCw, RotateCcw, Search, Trash2, UserPlus, UserRound, Users, X,
} from 'lucide-vue-next'
import {
  INQUIRY_STATUS, INQUIRY_TOPIC, timeAgo, useInquiries,
  type Inquiry, type InquiryStatus, type InquiryTopic,
} from '~/composables/saas/useInquiries'
import { fmtDate, useSaasData, type Tenant } from '~/composables/saas/useSaasData'
import SaasCreateTenantModal, { type TenantPrefill } from '~/components/saas/SaasCreateTenantModal.vue'

definePageMeta({ layout: 'super-admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { state, update, remove, refresh } = useInquiries()
const saas = useSaasData()

onMounted(refresh)

const search = ref('')
const status = ref<InquiryStatus | 'all'>('all')
const topic = ref<InquiryTopic | 'all'>('all')

const tabs: { key: InquiryStatus | 'all', label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'closed', label: 'Closed' },
]
const counts = computed(() => {
  const c: Record<string, number> = { all: state.items.length }
  for (const i of state.items) c[i.status] = (c[i.status] ?? 0) + 1
  return c
})

const kpis = computed(() => ({
  new: counts.value.new ?? 0,
  demo: state.items.filter(i => i.topic === 'demo' && i.status !== 'closed').length,
  week: state.items.filter(i => Date.now() - new Date(i.createdAt).getTime() < 7 * 86_400_000).length,
}))

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return [...state.items]
    .filter(i =>
      (status.value === 'all' || i.status === status.value)
      && (topic.value === 'all' || i.topic === topic.value)
      && (!q || [i.name, i.company, i.email, i.message].some(v => v.toLowerCase().includes(q))),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})

// ---------- drawer ----------
const selectedId = ref<number | null>(null)
const selected = computed(() => state.items.find(i => i.id === selectedId.value) ?? null)
const note = ref('')
watch(selected, (i) => { note.value = i?.note ?? '' })

const open = (i: Inquiry) => { selectedId.value = i.id }
const close = () => { selectedId.value = null }

const mailto = (i: Inquiry) => {
  const subject = i.topic === 'demo' ? 'Your RWorkCentral demo' : 'Re: your message to RWorkCentral'
  return `mailto:${i.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Hi ${i.name.split(' ')[0]},\n\n`)}`
}

const setStatus = (i: Inquiry, s: InquiryStatus) => {
  update(i.id, { status: s, note: note.value.trim() })
  toast.success?.(`Marked as ${INQUIRY_STATUS[s].label.toLowerCase()}`, `${i.name} · ${i.company || i.email}`)
}
const saveNote = (i: Inquiry) => {
  update(i.id, { note: note.value.trim() })
  toast.success?.('Note saved')
}
const del = (i: Inquiry) => {
  if (!window.confirm(`Delete the inquiry from ${i.name}?`)) return
  remove(i.id)
  close()
  toast.info?.('Inquiry deleted')
}
// ---------- create tenant from an inquiry ----------
const prefill = ref<TenantPrefill | null>(null)
const startTenant = (i: Inquiry) => {
  prefill.value = { name: i.company, contact: i.name, email: i.email, phone: i.phone, planId: i.details?.planId, fromInquiryId: i.id }
}
const onTenantCreated = (t: Tenant) => {
  const i = state.items.find(x => x.id === prefill.value?.fromInquiryId)
  prefill.value = null
  if (i) update(i.id, { tenantId: t.id, status: 'closed', note: note.value.trim() || i.note })
  toast.success?.('Tenant created', `${t.name} (${t.code}). Next: collect the first payment in Tenants.`)
}
const tenantOf = (i: Inquiry) => (i.tenantId ? saas.tenantById(i.tenantId) : undefined)

const reload = () => {
  refresh()
  toast.info?.('Inquiries updated')
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Inquiries</h2>
        <p>Demo requests and messages from the website. After the demo, create the tenant account here.</p>
      </div>
      <button type="button" class="rw-btn rw-btn--secondary" @click="reload"><RefreshCw :size="17" /> Refresh</button>
    </div>

    <div class="rw-kpis kpis3">
      <div class="rw-kpi"><span class="rw-kpi__icon red"><Inbox :size="22" /></span><div><small>New</small><strong>{{ kpis.new }}</strong><span>Not answered yet</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon purple"><CalendarCheck :size="22" /></span><div><small>Open demo requests</small><strong>{{ kpis.demo }}</strong><span>New or contacted</span></div></div>
      <div class="rw-kpi"><span class="rw-kpi__icon blue"><MessageSquareText :size="22" /></span><div><small>This week</small><strong>{{ kpis.week }}</strong><span>Received in the last 7 days</span></div></div>
    </div>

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
          <input v-model="search" class="rw-input" placeholder="Search name, company, email or message…">
        </label>
        <select v-model="topic" class="rw-select" aria-label="Topic">
          <option value="all">All topics</option>
          <option v-for="(t, key) in INQUIRY_TOPIC" :key="key" :value="key">{{ t.label }}</option>
        </select>
      </div>

      <ul class="inq">
        <li
          v-for="i in filtered" :key="i.id"
          class="inq__row" :class="{ unread: i.status === 'new' }" tabindex="0"
          @click="open(i)" @keydown.enter="open(i)"
        >
          <span class="inq__avatar">{{ i.name.replace(/^(Engr|Dr|Atty)\.\s*/, '').slice(0, 1).toUpperCase() }}</span>
          <div class="inq__main">
            <div class="inq__top">
              <b>{{ i.name }}</b>
              <span v-if="i.company" class="inq__co"><Building2 :size="13" /> {{ i.company }}</span>
              <span class="inq__time">{{ timeAgo(i.createdAt) }}</span>
            </div>
            <p class="inq__msg">{{ i.message }}</p>
            <div class="inq__tags">
              <span class="rw-badge rw-badge--plain" :class="`rw-badge--${INQUIRY_TOPIC[i.topic].tone}`">{{ INQUIRY_TOPIC[i.topic].label }}</span>
              <span class="rw-badge" :class="`rw-badge--${INQUIRY_STATUS[i.status].tone}`">{{ INQUIRY_STATUS[i.status].label }}</span>
              <span v-if="i.size" class="inq__size"><Users :size="13" /> {{ i.size }} employees</span>
            </div>
          </div>
        </li>
      </ul>
      <div v-if="!filtered.length" class="rw-empty"><Inbox :size="28" /><p>No inquiry matches the filters.</p></div>
    </section>

    <!-- DRAWER -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="selected" class="rw-overlay rw-drawer-overlay" @mousedown.self="close">
          <aside class="rw-drawer" role="dialog" aria-modal="true" :aria-label="`Inquiry from ${selected.name}`">
            <div class="rw-modal__head">
              <span class="inq__avatar lg">{{ selected.name.replace(/^(Engr|Dr|Atty)\.\s*/, '').slice(0, 1).toUpperCase() }}</span>
              <div style="min-width:0">
                <h3>{{ selected.name }}</h3>
                <p>{{ INQUIRY_TOPIC[selected.topic].label }} · {{ new Date(selected.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) }}</p>
              </div>
              <div class="d-head-btns">
                <button type="button" class="rw-icon-btn del" aria-label="Delete inquiry" title="Delete" @click="del(selected)"><Trash2 :size="17" /></button>
                <button type="button" class="rw-icon-btn" aria-label="Close" @click="close"><X :size="18" /></button>
              </div>
            </div>

            <div class="rw-modal__body">
              <div class="d-status">
                <span class="rw-badge" :class="`rw-badge--${INQUIRY_STATUS[selected.status].tone}`">{{ INQUIRY_STATUS[selected.status].label }}</span>
                <span class="rw-badge rw-badge--plain" :class="`rw-badge--${INQUIRY_TOPIC[selected.topic].tone}`">{{ INQUIRY_TOPIC[selected.topic].label }}</span>
              </div>

              <div>
                <p class="sec-title">Message</p>
                <blockquote class="d-msg">{{ selected.message }}</blockquote>
              </div>

              <div v-if="selected.details">
                <p class="sec-title">Company details</p>
                <dl class="rw-dl">
                  <div><dt><MapPin :size="13" /> Address</dt><dd>{{ selected.details.address || '—' }}</dd></div>
                  <div><dt><Briefcase :size="13" /> Their role</dt><dd>{{ selected.details.role || '—' }}</dd></div>
                  <div><dt><MonitorCog :size="13" /> Current system</dt><dd>{{ selected.details.currentSystem || '—' }}</dd></div>
                  <div><dt><Package :size="13" /> Interested in</dt><dd>{{ saas.planById(selected.details.planId)?.name ?? 'Not sure yet' }}</dd></div>
                  <div><dt><Mail :size="13" /> Company email</dt><dd>{{ selected.details.companyEmail || '—' }}</dd></div>
                  <div><dt><Phone :size="13" /> Company phone</dt><dd>{{ selected.details.companyPhone || '—' }}</dd></div>
                  <div style="grid-column:1/-1"><dt><Globe :size="13" /> Website</dt><dd>{{ selected.details.website || '—' }}</dd></div>
                </dl>
                <div class="d-sched"><CalendarCheck :size="16" /> Preferred demo: <b>{{ selected.details.demoDate ? fmtDate(selected.details.demoDate) : 'Any day' }}</b><template v-if="selected.details.demoTime"> · {{ selected.details.demoTime }}</template></div>
              </div>

              <div v-if="tenantOf(selected)" class="d-tenant">
                <CheckCircle2 :size="18" />
                <div><b>Tenant created: {{ tenantOf(selected)!.name }}</b><small>{{ tenantOf(selected)!.code }}</small></div>
                <NuxtLink :to="{ path: '/super-admin/tenants', query: { open: selected.tenantId } }" class="rw-btn rw-btn--ghost rw-btn--sm">Open <ArrowRight :size="15" /></NuxtLink>
              </div>

              <div>
                <p class="sec-title">{{ selected.details ? 'Contact person' : 'From' }}</p>
                <dl class="rw-dl">
                  <div><dt><UserRound :size="13" /> Name</dt><dd>{{ selected.name }}</dd></div>
                  <div><dt><Building2 :size="13" /> Company</dt><dd>{{ selected.company || '—' }}</dd></div>
                  <div><dt><Phone :size="13" /> Mobile</dt><dd><a v-if="selected.phone" :href="`tel:${selected.phone.replace(/\s/g, '')}`">{{ selected.phone }}</a><template v-else>—</template></dd></div>
                  <div><dt><Users :size="13" /> Employees</dt><dd>{{ selected.size || '—' }}</dd></div>
                  <div style="grid-column:1/-1"><dt><Mail :size="13" /> Email</dt><dd><a :href="`mailto:${selected.email}`">{{ selected.email }}</a></dd></div>
                </dl>
              </div>

              <label class="rw-field">
                <span class="sec-title">Internal note</span>
                <textarea v-model="note" rows="3" class="rw-input" placeholder="e.g. Demo set for Tuesday 10 AM via Google Meet" />
                <button type="button" class="rw-btn rw-btn--ghost rw-btn--sm note-save" :disabled="note.trim() === selected.note" @click="saveNote(selected)">Save note</button>
              </label>
            </div>

            <div class="rw-modal__foot drawer-actions">
              <a :href="mailto(selected)" class="rw-btn rw-btn--secondary rw-btn--sm"><Mail :size="16" /> Reply by email</a>
              <button v-if="!selected.tenantId && selected.topic !== 'support'" type="button" class="rw-btn rw-btn--primary rw-btn--sm" @click="startTenant(selected)"><UserPlus :size="16" /> Create tenant</button>
              <button v-if="selected.status === 'new'" type="button" class="rw-btn rw-btn--secondary rw-btn--sm" @click="setStatus(selected, 'contacted')"><Phone :size="16" /> Mark contacted</button>
              <button v-if="selected.status !== 'closed'" type="button" class="rw-btn rw-btn--success rw-btn--sm" @click="setStatus(selected, 'closed')"><CheckCircle2 :size="16" /> Close</button>
              <button v-else type="button" class="rw-btn rw-btn--secondary rw-btn--sm" @click="setStatus(selected, 'new')"><RotateCcw :size="16" /> Reopen</button>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <SaasCreateTenantModal :open="!!prefill" :prefill="prefill" @close="prefill = null" @created="onTenantCreated" />
  </div>
</template>

<style scoped>
.kpis3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }

.tabs { display: flex; gap: 6px; margin-bottom: 14px; overflow-x: auto; padding-bottom: 2px; }
.tabs__btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-card); color: var(--text-secondary); font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.tabs__btn span { padding: 0 7px; border-radius: 999px; background: var(--bg-card-soft); font-size: 12px; }
.tabs__btn.on { border-color: var(--primary); background: var(--primary); color: #fff; }
.tabs__btn.on span { background: rgba(255, 255, 255, .2); }

.inq { margin: 0; padding: 0; list-style: none; }
.inq__row { position: relative; display: flex; gap: 14px; padding: 16px 20px; border-top: 1px solid var(--border-soft); cursor: pointer; transition: background .15s; }
.inq__row:hover { background: var(--bg-card-soft); }
.inq__row:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.inq__row.unread::before { content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 3px; border-radius: 0 3px 3px 0; background: var(--primary); }
.inq__avatar { display: grid; flex-shrink: 0; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: var(--primary-soft); color: var(--primary); font-size: 15px; font-weight: 800; }
.inq__avatar.lg { width: 46px; height: 46px; font-size: 17px; }
.inq__main { flex: 1; min-width: 0; }
.inq__top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
.inq__top b { font-size: 15px; }
.unread .inq__top b { color: var(--text-primary); font-weight: 800; }
.inq__co { display: inline-flex; align-items: center; gap: 4px; color: var(--text-secondary); font-size: 13px; }
.inq__time { margin-left: auto; color: var(--text-muted); font-size: 12px; white-space: nowrap; }
.inq__msg { display: -webkit-box; margin: 4px 0 8px; overflow: hidden; color: var(--text-secondary); font-size: 14px; line-height: 1.55; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.unread .inq__msg { color: var(--text-primary); }
.inq__tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.inq__size { display: inline-flex; align-items: center; gap: 4px; color: var(--text-muted); font-size: 12px; }

.d-status { display: flex; flex-wrap: wrap; gap: 6px; }
.sec-title { margin: 0 0 8px; color: var(--text-muted); font-size: 12px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; }
.d-msg { margin: 0; padding: 14px 16px; border-left: 3px solid var(--primary); border-radius: 0 12px 12px 0; background: var(--bg-card-soft); color: var(--text-primary); font-size: 14px; line-height: 1.7; white-space: pre-line; }
.rw-dl dt { display: flex; align-items: center; gap: 5px; }
.d-sched { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: rgba(124, 58, 237, .1); color: var(--text-primary); font-size: 13px; }
.d-sched svg { color: #7c3aed; }
.d-tenant { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1px solid color-mix(in srgb, var(--green) 35%, var(--border)); border-radius: 12px; background: color-mix(in srgb, var(--green) 7%, var(--bg-card)); color: var(--green); }
.d-tenant div { flex: 1; min-width: 0; }
.d-tenant b { display: block; color: var(--text-primary); font-size: 14px; }
.d-tenant small { color: var(--text-muted); font-size: 12px; }
.rw-dl a { color: var(--primary); font-weight: 600; overflow-wrap: anywhere; }
textarea.rw-input { height: auto; min-height: 84px; padding-top: 10px; resize: vertical; }
.note-save { align-self: flex-end; margin-top: 6px; }
.drawer-actions { flex-wrap: wrap; justify-content: stretch; }
.drawer-actions .rw-btn { flex: 1 1 auto; }
a.rw-btn { text-decoration: none; }
.d-head-btns { display: flex; gap: 4px; margin-left: auto; }
.d-head-btns .del { color: var(--red); }

@media (max-width: 900px) {
  .kpis3 { gap: 8px; }
  .kpis3 .rw-kpi { padding: 12px; }
  .kpis3 .rw-kpi__icon, .kpis3 .rw-kpi span { display: none; }
}
@media (max-width: 640px) {
  .inq__row { padding: 14px; gap: 10px; }
  .inq__avatar { width: 34px; height: 34px; font-size: 13px; }
  .inq__time { width: 100%; margin-left: 0; order: 3; }
}
</style>
