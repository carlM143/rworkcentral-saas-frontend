/**
 * Website inquiries (Contact page) for Super Admin › Inquiries.
 *
 * SAMPLE (frontend only): sample rows + whatever was sent from the Contact page
 * on this browser (localStorage). Later:
 *   - Contact page  → POST /api/saas/inquiries
 *   - Super Admin   → GET /api/super-admin/inquiries, PATCH {id} (status / note)
 */
import { computed, reactive } from 'vue'

export type InquiryTopic = 'demo' | 'pricing' | 'support' | 'other'
export type InquiryStatus = 'new' | 'contacted' | 'closed'

/** Extra fields from the Request a demo form (website). */
export interface DemoDetails {
  address: string
  role: string
  currentSystem: string
  companyEmail: string
  companyPhone: string
  website: string
  planId: string         // '' = not sure yet
  demoDate: string       // YYYY-MM-DD, '' = any
  demoTime: string       // Morning / Afternoon / ''
}

export interface Inquiry {
  id: number
  topic: InquiryTopic
  name: string
  company: string
  email: string
  phone: string
  size: string
  message: string
  status: InquiryStatus
  note: string
  createdAt: string // ISO date-time
  details?: DemoDetails
  tenantId?: number   // set once a tenant account was created from this inquiry
}

export const INQUIRY_TOPIC: Record<InquiryTopic, { label: string, tone: string }> = {
  demo: { label: 'Demo request', tone: 'purple' },
  pricing: { label: 'Pricing and plans', tone: 'blue' },
  support: { label: 'Account help', tone: 'orange' },
  other: { label: 'Something else', tone: 'gray' },
}

export const INQUIRY_STATUS: Record<InquiryStatus, { label: string, tone: string }> = {
  new: { label: 'New', tone: 'red' },
  contacted: { label: 'Contacted', tone: 'blue' },
  closed: { label: 'Closed', tone: 'green' },
}

const KEY = 'rw-inquiries'

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

const SAMPLE: Inquiry[] = [
  { id: 1, topic: 'demo', name: 'Patricia Uy', company: 'Golden Harvest Rice Mill', email: 'patricia@goldenharvest.ph', phone: '0917 812 4410', size: '51–100', message: 'We have 3 branches in Davao del Sur and still do payroll in Excel. Mostly interested in timekeeping and payroll.', status: 'new', note: '', createdAt: hoursAgo(2),
    details: { address: 'Digos City, Davao del Sur', role: 'HR Manager', currentSystem: 'Excel / spreadsheets', companyEmail: 'hr@goldenharvest.ph', companyPhone: '(082) 553 1200', website: 'goldenharvest.ph', planId: 'pro', demoDate: '', demoTime: 'Afternoon (1–5 PM)' } },
  { id: 2, topic: 'pricing', name: 'Kevin Lao', company: 'Lao Hardware Trading', email: 'kevin.lao@gmail.com', phone: '0920 334 1287', size: '11–25', message: 'Is the Starter plan enough if we only need DTR and leave? Do you offer a discount for yearly payment?', status: 'new', note: '', createdAt: hoursAgo(7) },
  { id: 3, topic: 'demo', name: 'Engr. Ramil Bautista', company: 'Southbound Construction', email: 'rbautista@southbound.com.ph', phone: '0918 551 9023', size: '101–300', message: 'We have field workers on different sites. Does your system support time-in from mobile and driver trip tickets? Please schedule a demo next week.', status: 'contacted', note: 'Demo set for Tue 10 AM via Google Meet.', createdAt: hoursAgo(30) },
  { id: 4, topic: 'support', name: 'Mae Villanueva', company: 'Kape Kultura Co.', email: 'owner@kapekultura.ph', phone: '0922 555 0106', size: '1–10', message: 'I signed up but my payment did not go through on the first try. Can I still use the same account?', status: 'contacted', note: 'Told her to use Try again on the payment page.', createdAt: hoursAgo(50) },
  { id: 5, topic: 'other', name: 'Jenny Ocampo', company: 'Mindanao HR Consultants', email: 'jenny@mhrc.ph', phone: '', size: '', message: 'We are an HR consultancy. Do you have a reseller or partner program for our clients?', status: 'new', note: '', createdAt: hoursAgo(75) },
  { id: 6, topic: 'pricing', name: 'Arnel Dizon', company: 'Dizon Poultry Farm', email: 'arnel.dizon@yahoo.com', phone: '0927 118 6650', size: '26–50', message: 'How much for 40 employees? Is SSS / PhilHealth / Pag-IBIG computation included?', status: 'closed', note: 'Subscribed to Pro.', createdAt: hoursAgo(140) },
]

const read = (): Inquiry[] | null => {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) as Inquiry[] : null
  } catch {
    return null
  }
}

const state = reactive<{ items: Inquiry[], loaded: boolean }>({ items: [], loaded: false })

const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state.items)) } catch { /* storage blocked */ }
}

export const useInquiries = () => {
  if (!state.loaded) {
    state.items = read() ?? [...SAMPLE]
    state.loaded = true
  }

  const newCount = computed(() => state.items.filter(i => i.status === 'new').length)

  /** Contact page / Request a demo page: a new inquiry (sample). */
  const add = (data: Pick<Inquiry, 'topic' | 'name' | 'company' | 'email' | 'phone' | 'size' | 'message'> & { details?: DemoDetails }) => {
    // re-read in case Super Admin is open in another tab
    state.items = read() ?? state.items
    const id = Math.max(0, ...state.items.map(i => i.id)) + 1
    state.items.unshift({ ...data, id, status: 'new', note: '', createdAt: new Date().toISOString() })
    save()
  }

  const update = (id: number, patch: Partial<Pick<Inquiry, 'status' | 'note' | 'tenantId'>>) => {
    const item = state.items.find(i => i.id === id)
    if (!item) return
    Object.assign(item, patch)
    save()
  }

  const remove = (id: number) => {
    state.items = state.items.filter(i => i.id !== id)
    save()
  }

  /** Pick up inquiries sent from the website in another tab. */
  const refresh = () => { state.items = read() ?? state.items }

  return { state, newCount, add, update, remove, refresh }
}

/** "2 hours ago", "3 days ago", or the date. */
export const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
