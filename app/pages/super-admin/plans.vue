<!-- Super Admin › Plans (price, employee limit and modules per plan) -->
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { BadgePercent, Check, Package, Pencil, Plus, Star, Users, X } from 'lucide-vue-next'
import { ALL_MODULES, peso, useSaasData, type Plan, limitShort, discountText, effectivePrice, fmtDate, isDiscountActive, todayIso } from '~/composables/saas/useSaasData'

definePageMeta({ layout: 'super-admin' })

const toast = useToast() as Record<string, (title: string, message?: string) => void>
const { state } = useSaasData()

const tenantsOn = (id: string) => state.tenants.filter(t => t.planId === id).length

// ---------- editor ----------
const editing = ref<Plan | null>(null)
const isNew = ref(false)
const draft = reactive({
  name: '', tagline: '', price: 0, maxEmployees: 0, modules: [] as string[], highlights: [] as string[], popular: false, active: true,
  // promo
  promoOn: false, promoPercent: 10, promoLabel: 'Promo', promoEndsAt: '' as string,
})
const touched = ref(false)

const open = (plan?: Plan) => {
  isNew.value = !plan
  editing.value = plan ?? ({} as Plan)
  Object.assign(draft, plan
    ? {
        name: plan.name, tagline: plan.tagline, price: plan.price, maxEmployees: plan.maxEmployees, modules: [...plan.modules], highlights: [...(plan.highlights ?? [])], popular: !!plan.popular, active: plan.active,
        promoOn: !!plan.discount, promoPercent: plan.discount?.percent ?? 10, promoLabel: plan.discount?.label ?? 'Promo', promoEndsAt: plan.discount?.endsAt ?? '',
      }
    : { name: '', tagline: '', price: 0, maxEmployees: 25, modules: ['Employees', 'Employee Portal'], highlights: [], popular: false, active: true, promoOn: false, promoPercent: 10, promoLabel: 'Promo', promoEndsAt: '' })
  touched.value = false
}

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (draft.name.trim().length < 2) e.name = 'Enter a plan name.'
  if (!(draft.price > 0)) e.price = 'Enter a monthly price.'
  if (!(draft.maxEmployees >= 0)) e.maxEmployees = 'Enter the employee limit (0 = unlimited).'
  if (!draft.modules.length) e.modules = 'Pick at least one module.'
  if (draft.promoOn) {
    if (!(draft.promoPercent >= 1 && draft.promoPercent <= 90)) e.promoPercent = '1 to 90%.'
    if (!draft.promoLabel.trim()) e.promoLabel = 'Enter a promo name (e.g. Launch promo).'
    if (draft.promoEndsAt && draft.promoEndsAt < todayIso()) e.promoEndsAt = 'The end date has already passed.'
  }
  return e
})

// Promo price preview in the editor
const promoPreview = computed(() => Math.round((draft.price || 0) * (1 - (draft.promoPercent || 0) / 100)))

const toggleModule = (m: string) => {
  draft.modules = draft.modules.includes(m) ? draft.modules.filter(x => x !== m) : [...draft.modules, m]
}

const save = () => {
  touched.value = true
  if (Object.keys(errors.value).length) return
  if (draft.popular) state.plans.forEach(p => { p.popular = false })
  const { promoOn, promoPercent, promoLabel, promoEndsAt, ...base } = draft
  const data = {
    ...base,
    modules: ALL_MODULES.filter(m => draft.modules.includes(m)),
    discount: promoOn ? { percent: promoPercent, label: promoLabel.trim(), endsAt: promoEndsAt || null } : null,
  }
  if (isNew.value) {
    state.plans.push({ id: draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...data })
    toast.success?.('Plan added', `${draft.name} is now available.`)
  } else {
    Object.assign(editing.value!, data)
    toast.success?.('Plan saved', 'New prices apply to the next bill of each tenant.')
  }
  editing.value = null
}
</script>

<template>
  <div>
    <div class="rw-page-head">
      <div>
        <h2>Plans</h2>
        <p>Monthly price, employee limit and the modules each plan opens.</p>
      </div>
      <button type="button" class="rw-btn rw-btn--primary" @click="open()"><Plus :size="18" /> Add plan</button>
    </div>

    <div class="plans">
      <article v-for="p in state.plans" :key="p.id" class="rw-card plan" :class="{ off: !p.active }">
        <div class="plan__top">
          <span class="plan__icon"><Package :size="20" /></span>
          <div>
            <h3>{{ p.name }} <Star v-if="p.popular" :size="15" class="star" /></h3>
            <p>{{ p.tagline }}</p>
          </div>
          <span class="rw-badge" :class="p.active ? 'rw-badge--green' : 'rw-badge--gray'">{{ p.active ? 'Shown' : 'Hidden' }}</span>
        </div>

        <!-- promo ribbon -->
        <div v-if="p.discount" class="promo" :class="{ ended: !isDiscountActive(p) }">
          <BadgePercent :size="16" />
          <span><b>{{ p.discount.percent }}% off</b> · {{ p.discount.label }}</span>
          <small>{{ isDiscountActive(p) ? (p.discount.endsAt ? `until ${fmtDate(p.discount.endsAt)}` : 'no end date') : 'ended' }}</small>
        </div>

        <div class="plan__nums">
          <div class="price"><small>Price</small><b>{{ peso(effectivePrice(p)) }}</b><span><s v-if="isDiscountActive(p)">{{ peso(p.price) }}</s> / month</span></div>
          <div><small>Limit</small><b>{{ limitShort(p.maxEmployees) }}</b><span>employees</span></div>
          <div><small>Tenants</small><b>{{ tenantsOn(p.id) }}</b><span>using it</span></div>
        </div>

        <ul class="plan__mods">
          <li v-for="m in ALL_MODULES" :key="m" :class="{ on: p.modules.includes(m) }">
            <Check v-if="p.modules.includes(m)" :size="14" :stroke-width="2.6" /><X v-else :size="14" /> {{ m }}
          </li>
        </ul>

        <button type="button" class="rw-btn rw-btn--secondary rw-btn--block" @click="open(p)"><Pencil :size="16" /> Edit plan</button>
      </article>
    </div>

    <!-- EDIT MODAL -->
    <Teleport to="body">
      <Transition name="rw-fade">
        <div v-if="editing" class="rw-overlay" @mousedown.self="editing = null">
          <form class="rw-modal plan-modal" @submit.prevent="save">
            <div class="rw-modal__head">
              <div><h3>{{ isNew ? 'Add plan' : `Edit ${editing.name}` }}</h3><p>Changes apply from each tenant's next bill.</p></div>
              <button type="button" class="rw-icon-btn" style="margin-left:auto" aria-label="Close" @click="editing = null"><X :size="18" /></button>
            </div>
            <div class="rw-modal__body">
              <div class="grid2">
                <label class="rw-field"><span class="rw-label">Plan name <b>*</b></span><input v-model="draft.name" class="rw-input" :class="{ 'is-invalid': touched && errors.name }"><span v-if="touched && errors.name" class="rw-error">{{ errors.name }}</span></label>
                <label class="rw-field"><span class="rw-label">Monthly price (₱) <b>*</b></span><input v-model.number="draft.price" type="number" min="0" step="1" class="rw-input" :class="{ 'is-invalid': touched && errors.price }"><span v-if="touched && errors.price" class="rw-error">{{ errors.price }}</span></label>
              </div>
              <label class="rw-field"><span class="rw-label">Short description</span><input v-model="draft.tagline" class="rw-input" placeholder="Shown on the pricing page"></label>
              <label class="rw-field"><span class="rw-label"><Users :size="13" /> Max employees <b>*</b></span><input v-model.number="draft.maxEmployees" type="number" min="0" class="rw-input" :class="{ 'is-invalid': touched && errors.maxEmployees }"><span class="rw-hint">0 = unlimited</span><span v-if="touched && errors.maxEmployees" class="rw-error">{{ errors.maxEmployees }}</span></label>

              <div class="rw-field">
                <span class="rw-label">Modules included <b>*</b></span>
                <div class="mods">
                  <button v-for="m in ALL_MODULES" :key="m" type="button" class="mod" :class="{ on: draft.modules.includes(m) }" @click="toggleModule(m)">
                    <Check v-if="draft.modules.includes(m)" :size="14" :stroke-width="2.6" /> {{ m }}
                  </button>
                </div>
                <span v-if="touched && errors.modules" class="rw-error">{{ errors.modules }}</span>
              </div>

              <!-- PROMO / DISCOUNT -->
              <div class="promo-box" :class="{ on: draft.promoOn }">
                <label class="switch"><input v-model="draft.promoOn" type="checkbox"><span /> <BadgePercent :size="15" /> Discount / promo</label>
                <template v-if="draft.promoOn">
                  <div class="grid3">
                    <label class="rw-field"><span class="rw-label">Discount (%)</span><input v-model.number="draft.promoPercent" type="number" min="1" max="90" class="rw-input" :class="{ 'is-invalid': touched && errors.promoPercent }"><span v-if="touched && errors.promoPercent" class="rw-error">{{ errors.promoPercent }}</span></label>
                    <label class="rw-field"><span class="rw-label">Promo name</span><input v-model="draft.promoLabel" class="rw-input" placeholder="e.g. Launch promo" :class="{ 'is-invalid': touched && errors.promoLabel }"><span v-if="touched && errors.promoLabel" class="rw-error">{{ errors.promoLabel }}</span></label>
                    <label class="rw-field"><span class="rw-label">Ends on (optional)</span><input v-model="draft.promoEndsAt" type="date" class="rw-input" :min="todayIso()" :class="{ 'is-invalid': touched && errors.promoEndsAt }"><span v-if="touched && errors.promoEndsAt" class="rw-error">{{ errors.promoEndsAt }}</span></label>
                  </div>
                  <p class="promo-preview">
                    Customers see <s>{{ peso(draft.price || 0) }}</s> <b>{{ peso(promoPreview) }}</b> / month
                    <span>· Bills issued while the promo is on use this price.</span>
                  </p>
                </template>
              </div>

              <div class="switches">
                <label class="switch"><input v-model="draft.active" type="checkbox"><span /> Show on pricing page</label>
                <label class="switch"><input v-model="draft.popular" type="checkbox"><span /> Mark as most popular</label>
              </div>
            </div>
            <div class="rw-modal__foot">
              <button type="button" class="rw-btn rw-btn--secondary" @click="editing = null">Cancel</button>
              <button type="submit" class="rw-btn rw-btn--primary">{{ isNew ? 'Add plan' : 'Save changes' }}</button>
            </div>
          </form>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.promo { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: -6px 0 -6px; padding: 8px 12px; border-radius: 10px; background: linear-gradient(135deg, rgba(249, 115, 22, .16), rgba(239, 68, 68, .12)); color: #f97316; font-size: 13px; }
.promo b { font-weight: 800; }
.promo span { color: var(--text-primary); }
.promo small { margin-left: auto; color: #f97316; font-weight: 600; }
.promo.ended { background: var(--bg-card-soft); color: var(--text-muted); }
.promo.ended span, .promo.ended small { color: var(--text-muted); text-decoration: line-through; }
.price s { margin-right: 2px; color: var(--text-muted); }
.promo-box { display: grid; gap: 12px; padding: 14px; border: 1px dashed var(--border); border-radius: 12px; }
.promo-box.on { border-color: #f97316; background: rgba(249, 115, 22, .06); }
.promo-box .switch svg { color: #f97316; }
.grid3 { display: grid; grid-template-columns: 110px 1fr 160px; gap: 12px; }
.promo-preview { margin: 0; color: var(--text-secondary); font-size: 13px; }
.promo-preview s { color: var(--text-muted); }
.promo-preview b { color: #f97316; font-size: 15px; }
.promo-preview span { color: var(--text-muted); }
@media (max-width: 560px) { .grid3 { grid-template-columns: 1fr; } }
.plans { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
.plan { display: flex; flex-direction: column; gap: 18px; padding: 20px; transition: transform .2s ease, box-shadow .2s ease; }
.plan:hover { transform: translateY(-3px); box-shadow: 0 16px 36px rgba(16, 24, 40, .1); }
.plan.off { opacity: .7; }
.plan__top { display: flex; align-items: flex-start; gap: 12px; }
.plan__top > div { flex: 1; min-width: 0; }
.plan__top h3 { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 18px; }
.plan__top p { margin: 3px 0 0; color: var(--text-secondary); font-size: 13px; }
.plan__icon { display: grid; flex-shrink: 0; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--primary-soft); color: var(--primary); }
.star { color: var(--orange); fill: var(--orange); }
.plan__nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.plan__nums div { padding: 12px; border: 1px solid var(--border-soft); border-radius: 12px; background: var(--bg-card-soft); }
.plan__nums small { display: block; color: var(--text-muted); font-size: 12px; font-weight: 600; }
.plan__nums b { display: block; font-size: 18px; }
.plan__nums span { color: var(--text-muted); font-size: 12px; }
.plan__mods { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 12px; margin: 0; padding: 0; list-style: none; }
.plan__mods li { display: flex; align-items: center; gap: 6px; color: var(--text-muted); font-size: 13px; text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--text-muted) 50%, transparent); }
.plan__mods li.on { color: var(--text-primary); text-decoration: none; }
.plan__mods li.on svg { color: var(--green); }

.plan-modal { width: min(640px, 100%); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.rw-label { display: inline-flex; align-items: center; gap: 5px; }
.mods { display: flex; flex-wrap: wrap; gap: 8px; }
.mod { display: inline-flex; align-items: center; gap: 5px; padding: 7px 12px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg-card-soft); color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; transition: all .15s ease; }
.mod.on { border-color: var(--primary); background: var(--primary-soft); color: var(--primary); }
.switches { display: flex; flex-wrap: wrap; gap: 18px; }
.switch { display: inline-flex; align-items: center; gap: 10px; font-size: 14px; cursor: pointer; }
.switch input { position: absolute; opacity: 0; }
.switch span { position: relative; width: 40px; height: 22px; border-radius: 999px; background: var(--border); transition: background .2s ease; }
.switch span::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .2s ease; }
.switch input:checked + span { background: var(--primary); }
.switch input:checked + span::after { transform: translateX(18px); }
.switch input:focus-visible + span { outline: 2px solid var(--primary); outline-offset: 2px; }

@media (max-width: 560px) {
  .plans { grid-template-columns: 1fr; }
  .grid2 { grid-template-columns: 1fr; }
}
</style>
