<template>
  <div class="leave-summary">
 <div class="ls-header">
      <h2 class="ls-title">Pending leave requests</h2>
      <div class="ls-year-wrap">
        <button type="button" class="ls-year-btn" @click="yearOpen=!yearOpen" aria-haspopup="listbox" :aria-expanded="yearOpen">
          <span>{{ selectedYear.label }}</span>
          <span class="ls-caret">▾</span>
        </button>
        <div v-if="yearOpen" class="ls-year-menu">
          <button v-for="y in yearOptions" :key="y.value" type="button" class="ls-year-item" :class="{active:y.value===selectedYear.value}" @click="selectYear(y)">{{ y.label }}</button>
        </div>
      </div>
    </div>

    <div v-if="loading"><div style="display:flex;flex-direction:column;gap:24px">
      <div class="ls-two-col">
        <div class="ls-card ls-skel" style="height:102px"></div>
        <div class="ls-card ls-skel" style="height:192px"></div>
      </div>
      <div class="ls-skel" style="height:20px;width:140px;border-radius:4px"></div>
      <div class="ls-stats-grid">
        <div class="ls-card ls-skel" style="height:157px"></div>
        <div class="ls-card ls-skel" style="height:157px"></div>
        <div class="ls-card ls-skel" style="height:157px"></div>
      </div></div>
    </div>
    <template v-else>
      <div v-if="loadError" class="ls-card" style="padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;color:#fecaca;border-color:rgba(239,68,68,.35)">
        <span style="font-size:13px">{{ loadError }}</span>
        <button type="button" class="ls-link-sm" @click="loadAll">Retry</button>
      </div>
      <div class="ls-two-col">
        <!-- LEFT: pending cards -->
        <div class="ls-stack">
          <div v-if="!pendingCards.length" class="ls-card ls-empty">
            <div class="ls-empty-icon"><Icon name="lucide:party-popper" style="width:22px;height:22px" /></div>
            <div>
              <p class="ls-empty-title">Hurray! No pending leave requests</p>
              <p class="ls-empty-sub">Request leave on the right!</p>
            </div>
          </div>
          <article v-for="r in pendingCards" :key="r.id" class="ls-card ls-pending-card">
            <div class="ls-pending-top">
              <div class="ls-plane"><Icon name="lucide:plane" class="w-4 h-4" /></div>
              <div class="ls-col">
                <div class="ls-label">{{ r.timingLabel }}</div>
                <div class="ls-value">{{ r.dateRange }} <span class="ls-muted">({{ r.daysLabel }})</span></div>
              </div>
              <div class="ls-col">
                <div class="ls-label">LEAVE TYPE</div>
                <div class="ls-value">{{ r.leaveType }} <button v-if="r.attachments?.length" type="button" class="ls-attach" @click="toggleAttach(r.id)"><Icon name="lucide:paperclip" class="w-3.5 h-3.5" />{{ r.attachments.length }}</button></div>
                <div v-if="openAttachId===r.id" class="ls-popover">
                  <a v-for="(a,i) in r.attachments" :key="i" :href="a.url||'#'" target="_blank" class="ls-pop-item">{{ a.name || `Attachment ${i+1}` }}</a>
                </div>
              </div>
              <div class="ls-col">
                <div class="ls-label">REQUESTED ON</div>
                <div class="ls-value">{{ fmtDate(r.requestedOn) }}</div>
              </div>
              <div class="ls-col">
                <div class="ls-label">STATUS</div>
                <div class="ls-status" :class="'st-'+String(r.status||'').toLowerCase()">{{ r.status || 'Pending' }}</div>
                <button type="button" class="ls-link-sm" @click="toggleApprovers(r.id)">View Approvers</button>
                <div v-if="openApproverId===r.id" class="ls-popover">
                  <div v-for="(ap,i) in (r.approvers?.length?r.approvers:[{name:'Approver',status:r.status||'Pending'}])" :key="i" class="ls-approver">
                    <span class="ls-av-sm">{{ initials(ap.name) }}</span>
                    <div><div class="ls-ap-name">{{ ap.name }}</div><div class="ls-muted">{{ ap.designation || '' }}</div></div>
                    <div class="ls-ap-status">{{ ap.status || 'Pending' }}</div>
                  </div>
                </div>
              </div>
              <div class="ls-menu-wrap">
                <button type="button" class="ls-dots" @click="toggleMenu(r.id)" aria-label="Actions">⋯</button>
                <div v-if="openMenuId===r.id" class="ls-popover ls-popover-right">
                  <button type="button" class="ls-pop-item" @click="viewDetails(r)">View details</button>
                  <button v-if="isPending(r)" type="button" class="ls-pop-item" @click="withdraw(r)">Withdraw</button>
                </div>
              </div>
            </div>
            <div v-if="r.note" class="ls-note"><span class="ls-muted">Leave Note:</span> <span>{{ r.note }}</span></div>
          </article>
        </div>

        <!-- RIGHT: quick actions -->
        <div class="ls-card ls-actions">
          <button type="button" class="ls-primary-btn" @click="$emit('request-leave')">Request Leave</button>
          <div class="ls-links">
            <button v-for="link in enabledLinks" :key="link.key" type="button" class="ls-link" @click="link.action()">{{ link.label }}</button>
          </div>
        </div>
      </div>

      <!-- My Leave Stats -->
      <h3 class="ls-section-title">My Leave Stats</h3>
      <div class="ls-stats-grid">
        <div class="ls-card ls-stat-card">
          <div class="ls-stat-head"><span>Weekly Pattern</span><span class="ls-info" title="Days of week you usually take leave">i</span></div>
          <div class="ls-bars" role="img" aria-label="Weekly pattern chart">
            <div v-for="(d,i) in weekDays" :key="d" class="ls-bar-col"><div class="ls-bar-area"><div class="ls-bar" :style="barStyle(summary.weeklyPattern[i], maxWeekly)"></div></div><span class="ls-bar-label">{{ d }}</span></div>
          </div>
        </div>
        <div class="ls-card ls-stat-card">
          <div class="ls-stat-head"><span>Consumed Leave Types</span><span class="ls-info" title="Leave days used by type">i</span></div>
          <div class="ls-donut-wrap">
            <div class="ls-donut" role="img" aria-label="Consumed leave types chart">
              <svg viewBox="0 0 42 42" class="w-full h-full -rotate-90">
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--ls-donut-track)" stroke-width="6.4"></circle>
                <circle v-for="(seg,idx) in donutSegments" :key="idx" cx="21" cy="21" r="15.915" fill="transparent" :stroke="seg.color" stroke-width="6.4" :stroke-dasharray="`${seg.pct} ${100-seg.pct}`" :stroke-dashoffset="-seg.offset"><title>{{ seg.label }}: {{ seg.value }} days</title></circle>
              </svg>
              <div class="ls-donut-center"><span>Leave<br/>Types</span></div>
            </div>
          </div>
        </div>
        <div class="ls-card ls-stat-card">
          <div class="ls-stat-head"><span>Monthly Stats</span><span class="ls-info" title="Leave days taken in each month">i</span></div>
          <div class="ls-bars ls-bars-month" role="img" aria-label="Monthly stats chart">
            <div v-for="(m,i) in months" :key="m" class="ls-bar-col"><div class="ls-bar-area"><div class="ls-bar" :style="barStyle(summary.monthlyStats[i], maxMonthly)" :title="`${m}: ${summary.monthlyStats[i]} days`"></div></div><span class="ls-bar-label">{{ m }}</span></div>
          </div>
        </div>
      </div>

      <!-- Leave Balances -->
      <h3 class="ls-section-title ls-section-title-lg">Leave Balances</h3>
      <div class="ls-balance-grid-new">
        <div v-if="balanceLoading" v-for="i in 3" :key="'bsk'+i" class="ls-card ls-skel" style="height:363px"></div>
        <div v-else-if="!balanceCards.length" class="ls-card ls-muted" style="padding:16px">No leave balances available.</div>
        <article v-for="b in balanceCards"  :key="b?.typeId || b?.name" class="ls-card ls-balance-card-new">
          <div class="ls-balance-top">
            <div class="ls-balance-title">{{ b.name }}</div>
            <button type="button" class="ls-link-sm ls-view-details" @click="openDetails(b)">View details</button>
            <div v-if="b.noData" class="ls-no-data">No data to display.</div>
            <div v-else class="ls-balance-donut" :aria-label="`${b.name}: ${fmtDaysText(b.available)} available of ${fmtDaysText(b.accrued)}`">
              <svg viewBox="0 0 42 42" class="ls-donut-svg">
                <circle cx="21" cy="21" r="15.915" fill="transparent" :stroke="b.colors.light" stroke-width="5.6"></circle>
                <circle cx="21" cy="21" r="15.915" fill="transparent" :stroke="b.colors.strong" stroke-width="5.6" stroke-linecap="butt" :stroke-dasharray="`${b.availablePct} ${100-b.availablePct}`" stroke-dashoffset="25"></circle>
                <title>Available {{ fmtDaysText(b.available) }} / Consumed {{ fmtDaysText(b.consumed) }}</title>
              </svg>
              <div class="ls-balance-donut-center">
                <div class="ls-balance-days">{{ fmtNum(b.available) }} {{ dayWord(b.available) }}</div>
                <div class="ls-balance-avail-label">Available</div>
              </div>
            </div>
          </div>
          <div class="ls-balance-stats" :class="{'ls-balance-stats-3': b.stats.length===3}">
            <div v-for="(st,i) in b.stats"  :key="st?.label || i" class="ls-balance-stat" :class="{'ls-balance-stat-empty': !st}">
              <template v-if="st">
                <div class="ls-balance-stat-label">{{ st.label }}</div>
                <div class="ls-balance-stat-value">{{ st.value }}</div>
              </template>
            </div>
          </div>
        </article>
      </div>

      <!-- Other Leave Types Available -->
      <div v-if="otherLeaveTypes.length" class="ls-card ls-other-types">
        <span class="ls-other-label">Other Leave Types Available :</span>
        <span class="ls-other-list">{{ otherLeaveTypes.join(', ') }}</span>
      </div>

      <!-- Leave History -->
      <h3 class="ls-section-title ls-section-title-lg">Leave History</h3>
      <div class="ls-card ls-history-card">
        <div class="ls-history-filters">
          <label class="ls-filter-cell">
            <span class="ls-filter-label">Leave Type</span>
            <select v-model="historyFilters.leaveType" class="ls-filter-select" @change="onHistoryFilter">
              <option value="">All</option>
              <option v-for="opt in historyLeaveTypeOptions" :key="opt" :value="opt">{{ opt }}</option>
            </select>
            <Icon name="lucide:chevron-down" class="ls-filter-chev" />
          </label>
          <label class="ls-filter-cell">
            <span class="ls-filter-label">Status</span>
            <select v-model="historyFilters.status" class="ls-filter-select" @change="onHistoryFilter">
              <option value="">All</option>
              <option v-for="opt in ['Pending','Approved','Rejected','Cancelled','Withdrawn']" :key="opt" :value="opt">{{ opt }}</option>
            </select>
            <Icon name="lucide:chevron-down" class="ls-filter-chev" />
          </label>
          <div class="ls-filter-search">
            <Icon name="lucide:search" class="ls-filter-search-icon" />
            <input v-model="historyFilters.search" class="ls-filter-search-input" placeholder="Search" @input="onHistorySearch" />
          </div>
        </div>
        <div class="ls-history-total">Total: {{ historyTotal }}</div>
        <div class="ls-history-table-wrap">
          <table class="ls-history-table">
            <thead><tr>
              <th>Leave Dates</th><th>Leave Type</th><th>Status</th><th>Requested By</th><th>Action Taken On</th><th>Leave Note</th><th>Reject/Cancellation Reason</th><th>Actions</th>
            </tr></thead>
            <tbody>
              <tr v-if="historyLoading" v-for="i in 5" :key="'hsk'+i"><td colspan="8"><div class="ls-skel" style="height:28px;border-radius:3px"></div></td></tr>
              <tr v-else-if="!historyRows.length"><td colspan="8" class="ls-muted" style="padding:24px 15px">No leave history found.</td></tr>
              <tr v-else v-for="row in historyRows" :key="row.id" class="ls-history-row">
                <td>
                  <div class="ls-h-main">{{ row.dateLabel }} <span v-if="row.retro" class="ls-retro" title="Applied after the leave date">↺</span></div>
                  <div class="ls-h-sub">{{ row.dayLabel }}</div>
                </td>
                <td><div class="ls-h-main">{{ row.leaveType }}</div><div class="ls-h-sub">Requested on {{ row.requestedOn }}</div></td>
                <td><div class="ls-h-main">{{ row.status }}</div><div class="ls-h-sub" v-if="row.statusBy">by {{ row.statusBy }}</div></td>
                <td><div class="ls-h-main">{{ row.requestedBy }}</div></td>
                <td><div class="ls-h-main">{{ row.actionOn }}</div></td>
                <td><div class="ls-h-note" :title="row.note">{{ row.note }}</div></td>
                <td><div class="ls-h-note" :title="row.rejectReason">{{ row.rejectReason }}</div></td>
                <td>
                  <div class="ls-menu-wrap">
                    <button type="button" class="ls-dots" @click.stop="historyMenuId = historyMenuId===row.id?null:row.id" aria-label="Actions">···</button>
                    <div v-if="historyMenuId===row.id" class="ls-popover ls-popover-right">
                      <button type="button" class="ls-pop-item" @click="viewHistoryDetails(row)">View details</button>
                      <button v-if="canWithdrawHistory(row)" type="button" class="ls-pop-item" @click="withdrawHistory(row)">Withdraw/Cancel</button>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ls-history-footer">
          <span class="ls-history-range">{{ historyRangeStart }} to {{ historyRangeEnd }} of {{ historyTotal }}</span>
          <div class="ls-history-pager">
            <button type="button" class="ap-page-btn" :disabled="historyPage<=1" @click="setHistoryPage(1)"><Icon name="lucide:chevrons-left" class="w-4 h-4" /></button>
            <button type="button" class="ap-page-btn" :disabled="historyPage<=1" @click="setHistoryPage(historyPage-1)"><Icon name="lucide:chevron-left" class="w-4 h-4" /></button>
            <span class="ap-page-current">Page {{ historyPage }} of {{ historyTotalPages }}</span>
            <button type="button" class="ap-page-btn" :disabled="historyPage>=historyTotalPages" @click="setHistoryPage(historyPage+1)"><Icon name="lucide:chevron-right" class="w-4 h-4" /></button>
            <button type="button" class="ap-page-btn" :disabled="historyPage>=historyTotalPages" @click="setHistoryPage(historyTotalPages)"><Icon name="lucide:chevrons-right" class="w-4 h-4" /></button>
            <select class="ap-page-size" :value="historyPageSize" @change="setHistoryPageSize(Number($event.target.value))">
              <option v-for="s in [5,10,25]" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
        </div>
      </div>

    </template>

    <!-- Leave Details Overlay -->
    <div v-if="detailsOpen" class="ld-overlay" role="dialog" aria-modal="true" aria-label="Leave details" @keydown.esc="closeDetails">
      <div class="ld-header">
        <h2 class="ld-title">Leave details</h2>
        <button ref="detailsCloseRef" type="button" class="ld-close" aria-label="Close" @click="closeDetails"><Icon name="lucide:x" style="width:22px;height:22px" /></button>
      </div>
      <div class="ld-body">
        <div class="ld-left" role="tablist" aria-orientation="vertical" aria-label="Leave types">
          <button v-for="(t,idx) in detailsTypes" :key="t" type="button" role="tab" :aria-selected="detailsType===t" :tabindex="detailsType===t?0:-1" class="ld-type-item" :class="{active:detailsType===t}" @click="selectDetailsType(t)" @keydown.down.prevent="focusDetailType(idx+1)" @keydown.up.prevent="focusDetailType(idx-1)">
            {{ t }}
          </button>
        </div>
        <div class="ld-right">
          <div class="ld-tabs" role="tablist">
            <button type="button" role="tab" :aria-selected="detailsTab==='history'" class="ld-tab" :class="{active:detailsTab==='history'}" @click="detailsTab='history'">Balance history</button>
            <button type="button" role="tab" :aria-selected="detailsTab==='policy'" class="ld-tab" :class="{active:detailsTab==='policy'}" @click="detailsTab='policy'">Policy</button>
          </div>

          <div v-if="detailsTab==='history'" class="ld-history-card">
            <div v-if="detailsLoading" class="ld-spinner-wrap"><div class="ld-spinner" aria-label="Loading"></div></div>
            <template v-else>
              <div class="ld-table-head">
                <div class="ld-col-date">Transaction date</div><div class="ld-col-change">Change</div><div class="ld-col-balance">Balance</div><div class="ld-col-reason">Reason</div>
              </div>
              <div class="ld-table-body">
                <div v-if="!detailsHistory.length" class="ld-empty">No balance history available.</div>
                <div v-for="h in detailsHistory" :key="h.id || h.date+h.reason" class="ld-row">
                  <div class="ld-col-date">{{ h.date }}</div>
                  <div class="ld-col-change"><span class="ld-pill" :class="changePillClass(h.change)">{{ fmtChange(h.change) }}</span></div>
                  <div class="ld-col-balance">{{ fmtNum(h.balance) }}</div>
                  <div class="ld-col-reason">{{ h.reason }} <button v-if="h.viewMore" type="button" class="ld-view-more" @click="onHistoryViewMore(h)">View More</button></div>
                </div>
              </div>
            </template>
          </div>

          <div v-else class="ld-policy-card">
            <div v-if="detailsLoading" class="ld-spinner-wrap"><div class="ld-spinner" aria-label="Loading"></div></div>
            <div v-else class="ld-policy-body">
              <h3 class="ld-policy-title">{{ detailsType }}</h3>
              <dl class="ld-policy-dl">
                <div><dt>Accrual rule</dt><dd>{{ detailsPolicy.accrualRule || '—' }}</dd></div>
                <div><dt>Carry forward</dt><dd>{{ detailsPolicy.carryForward || '—' }}</dd></div>
                <div><dt>Maximum consecutive days</dt><dd>{{ detailsPolicy.maxConsecutiveDays ?? '—' }}</dd></div>
                <div><dt>Notice period</dt><dd>{{ detailsPolicy.noticePeriod || '—' }}</dd></div>
                <div v-if="detailsPolicy.documentUrl"><dt>Document</dt><dd><a :href="detailsPolicy.documentUrl" target="_blank" class="ld-view-more">View document</a></dd></div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showPolicyModal" class="ls-modal-backdrop" @click.self="showPolicyModal=false">
      <div class="ls-modal" role="dialog" aria-modal="true" aria-label="Leave Policy Explanation">
        <div class="ls-modal-head">
          <h3>Leave Policy Explanation</h3>
          <button type="button" class="ls-modal-close" @click="showPolicyModal=false" aria-label="Close"><Icon name="lucide:x" class="w-4 h-4" /></button>
        </div>
        <div class="ls-modal-body">
          <p class="ls-muted" style="font-size:14px;line-height:1.6;white-space:pre-line">{{ leavePolicyText }}</p>
        </div>
        <div class="ls-modal-foot">
          <button type="button" class="ls-primary-btn" @click="showPolicyModal=false">Close</button>
        </div>
      </div>
    </div>

    <LeaveEncashmentModal v-model="showEncashment" :employee-id="employeeId" :organization-id="organizationId" @submitted="loadAll" />
    <CompOffCreditModal v-model="showCompOffCredit" :employee-id="employeeId" :organization-id="organizationId" @submitted="loadAll" />
    <CompOffHistoryOverlay v-model="showCompOffHistory" :employee-id="employeeId" :organization-id="organizationId" :employee-name="employeeName" @changed="loadAll" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/shared/auth.store'
import LeaveEncashmentModal from './LeaveEncashmentModal.vue'
import CompOffCreditModal from './CompOffCreditModal.vue'
import CompOffHistoryOverlay from './CompOffHistoryOverlay.vue'

const props = defineProps({ organizationId: { type: String, default: '' }, employeeId: { type: String, default: '' }, theme: { type: String, default: 'dark' } })
const emit = defineEmits(['request-leave'])
const nuxt = useNuxtApp()
const $api = nuxt.$api
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const showEncashment = ref(false)
const showCompOffCredit = ref(false)
const showCompOffHistory = ref(false)
const employeeName = computed(() => authStore.user?.full_name || authStore.user?.name || 'Employee')

const openedHistoryByPush = ref(false)
watch(() => route.query.view, (v) => {
  const open = v === 'compoff-history'
  showCompOffHistory.value = open
  if (!open) openedHistoryByPush.value = false
}, { immediate: true })
watch(showCompOffHistory, (v) => {
  const has = route.query.view === 'compoff-history'
  if (v && !has) { openedHistoryByPush.value = true; router.push({ query: { ...route.query, view: 'compoff-history' } }) }
  else if (!v && has) {
    if (openedHistoryByPush.value) router.back()
    else { const q = { ...route.query }; delete q.view; router.replace({ query: q }) }
    openedHistoryByPush.value = false
  }
})

const yearOpen = ref(false)
const loading = ref(false)
const openMenuId = ref(null)
const openApproverId = ref(null)
const openAttachId = ref(null)
const yearOptions = [
  { label: 'Jan 2026 - Dec 2026', value: '2026', from: '2026-01-01', to: '2026-12-31' },
  { label: 'Jan 2025 - Dec 2025', value: '2025', from: '2025-01-01', to: '2025-12-31' },
]
const selectedYear = ref(yearOptions[0])
const weekDays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const defaultSummary = () => ({ pendingRequests: [], weeklyPattern: [1,1,0,0,0,0.5,0], consumedByType: [{ label: 'Casual Leave', value: 35 }, { label: 'Sick Leave', value: 65 }], monthlyStats: [0,0,0,0,2,0,2,2,2,0,2,0] })
const summary = ref(defaultSummary())
const leaveRequests = ref([])
const leaveRequestsLoading = ref(false)
const balances = ref([])
const balanceLoading = ref(false)
const otherLeaveTypes = ref([])
const loadError = ref('')

/* Leave History */
const historyRows = ref([])
const historyTotal = ref(0)
const historyPage = ref(1)
const historyPageSize = ref(5)
const historyLoading = ref(false)
const historyMenuId = ref(null)
const historyFilters = reactive({ leaveType: '', status: '', search: '' })
let historySearchTimer

/* Leave Details Overlay */
const detailsOpen = ref(false)
const detailsType = ref('')
const detailsTab = ref('history')
const detailsLoading = ref(false)
const detailsHistory = ref([])
const detailsPolicy = ref({})
const detailsCloseRef = ref(null)
let detailsReturnFocus = null


const maxWeekly = computed(() => Math.max(1, ...summary.value.weeklyPattern))
const maxMonthly = computed(() => Math.max(1, ...summary.value.monthlyStats))
const donutSegments = computed(() => {
  const total = summary.value.consumedByType.reduce((s, x) => s + (Number(x.value)||0), 0) || 1
  const colors = ['var(--ls-chart-blue)','var(--ls-salmon)','#9b8cc4','#4aff7a']
  let offset = 0
  return summary.value.consumedByType.map((x, i) => { const pct = (Number(x.value)||0)/total*100; const seg = { ...x, pct, offset, color: colors[i%colors.length] }; offset += pct; return seg })
})

const pendingCards = computed(() => {
  const src = summary.value.pendingRequests?.length ? summary.value.pendingRequests : leaveRequests.value.filter(r => isPending(r))
  return src.map(normalizePending)
})

const showPolicyModal = ref(false)
const leavePolicyText = ref('Leave policy details are not configured yet.')
const quickLinksConfig = ref([
  { key:'fetch_comp_off', label:'Fetch pending comp-off credits', enabled: true },
  { key:'encashment', label:'Request Leave Encashment', enabled: true },
  { key:'comp_off_credit', label:'Request Credit for Compensatory Off', enabled: true },
  { key:'comp_off_history', label:'Compensatory Off Requests History', enabled: true },
  { key:'leave_policy', label:'Leave Policy Explanation', enabled: true },
])
const enabledLinks = computed(() => quickLinksConfig.value.filter(l=>l.enabled).map(l => ({
  ...l,
  action: l.key==='encashment' ? () => { showEncashment.value = true }
    : l.key==='comp_off_credit' ? () => { showCompOffCredit.value = true }
    : l.key==='leave_policy' ? () => { showPolicyModal.value = true }
    : l.key==='fetch_comp_off' ? () => loadAll()
    : l.key==='comp_off_history' ? () => { showCompOffHistory.value = true }
    : () => alert('Coming soon')
})))

function initials(name='') { return name.split(' ').filter(Boolean).map(p=>p[0]).slice(0,2).join('').toUpperCase() || 'A' }
function isPending(r) { return String(r.status||'').toUpperCase() === 'PENDING' }
function fmtDate(v) { if (!v) return '—'; const d=new Date(v); return Number.isNaN(d.getTime())?String(v):d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).replace('Sep','Sept') }
function fmtRange(s,e) {
  const sd=new Date(s), ed=new Date(e); if(Number.isNaN(sd)||Number.isNaN(ed)) return `${fmtDate(s)} - ${fmtDate(e)}`
  const same = sd.toDateString()===ed.toDateString()
  const d1 = sd.toLocaleDateString('en-GB',{day:'numeric',month:'short'}).replace('Sep','Sept')
  const d2 = ed.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).replace('Sep','Sept')
  return same ? fmtDate(s) : `${d1} - ${d2}`
}
function daysLabel(days) { const n=Number(days||0); return `${n} ${n===1?'day':'days'}` }
function timingLabel(start,end) {
  const today = new Date(); today.setHours(0,0,0,0)
  const s=new Date(start); s.setHours(0,0,0,0); const e=new Date(end); e.setHours(0,0,0,0)
  if (Number.isNaN(s)||Number.isNaN(e)) return 'UPCOMING LEAVE'
  if (today >= s && today <= e) return 'ONGOING LEAVE'
  if (today < s) return 'UPCOMING LEAVE'
  return 'PAST LEAVE'
}
function normalizePending(r) {
  const start = r.startDate || r.start_date || r.from || r.date
  const end = r.endDate || r.end_date || r.to || r.date || start
  const days = r.days ?? r.total_days ?? r.totalDays ?? 1
  return {
    id: r.id,
    startDate: start, endDate: end,
    dateRange: r.dateRange || fmtRange(start,end),
    daysLabel: daysLabel(days),
    timingLabel: r.timingLabel || timingLabel(start,end),
    leaveType: r.leaveType || r.leave_type_name || r.leave_type?.name || 'Leave',
    attachments: r.attachments || [],
    requestedOn: r.requestedOn || r.requested_on || r.created_at || r.applied_on,
    status: r.status || 'Pending',
    approvers: r.approvers || [],
    note: r.note || r.reason || '',
  }
}

function barStyle(val,max){ const n=Number(val||0); if(n<=0) return {height:'2px', opacity:.55}; const isWeekly = max === maxWeekly.value; const cap = isWeekly ? 29 : 40; return {height: Math.max(2, (n/max)*cap)+'px'} }
function selectYear(y){ selectedYear.value=y; yearOpen.value=false; loadAll() }
function toggleMenu(id){ openMenuId.value=openMenuId.value===id?null:id; openApproverId.value=null; openAttachId.value=null }
function toggleApprovers(id){ openApproverId.value=openApproverId.value===id?null:id; openMenuId.value=null; openAttachId.value=null }
function toggleAttach(id){ openAttachId.value=openAttachId.value===id?null:id; openMenuId.value=null; openApproverId.value=null }
function viewDetails(r){ openMenuId.value=null; console.info('view', r.id) }
async function withdraw(r){
  openMenuId.value=null
  if(!confirm('Withdraw this leave request?')) return
  try { await $api.post(`/leave/requests/${r.id}/withdraw`).catch(async()=>{ await $api.post('/leave/cancel', { request_id: r.id, employee_id: props.employeeId }) }) ; await loadAll() } catch(e){ alert(e?.response?.data?.error || e?.message || 'Withdraw failed') }
}

function buildSummaryFromData() {
  const pending = leaveRequests.value.filter(isPending).map(normalizePending)
  const monthly = Array(12).fill(0)
  const weekly = [0,0,0,0,0,0,0]
  const byType = {}
  for (const r of leaveRequests.value) {
    const status = String(r.status || '').toUpperCase()
    if (status !== 'APPROVED') continue
    const days = Number(r.days || 0)
    const dt = new Date(r.startDate || r.createdAt)
    if (!Number.isNaN(dt.getTime())) {
      monthly[dt.getMonth()] += days
      const wd = dt.getDay(); // 0 Sun
      const idx = wd === 0 ? 6 : wd - 1
      weekly[idx] += days
    }
    const type = r.leaveType || 'Leave'
    byType[type] = (byType[type] || 0) + days
  }
  const consumedByType = Object.entries(byType).map(([label, value]) => ({ label, value }))
  summary.value = {
    pendingRequests: pending,
    weeklyPattern: weekly.some(v=>v>0) ? weekly : defaultSummary().weeklyPattern,
    consumedByType: consumedByType.length ? consumedByType : defaultSummary().consumedByType,
    monthlyStats: monthly.some(v=>v>0) ? monthly : defaultSummary().monthlyStats,
  }
}

async function loadSummary() {
  try {
    const params = { from: selectedYear.value.from, to: selectedYear.value.to, employee_id: props.employeeId || undefined, organization_id: props.organizationId || undefined }
    const { data } = await $api.get('/leave/summary', { params })
    const d = data || {}
    if (d && (d.pendingRequests || d.pending_requests || d.weeklyPattern || d.weekly_pattern || d.monthlyStats || d.monthly_stats)) {
      summary.value = {
        pendingRequests: (d.pendingRequests || d.pending_requests || []).map(normalizePending),
        weeklyPattern: Array.isArray(d.weeklyPattern) ? d.weeklyPattern : (Array.isArray(d.weekly_pattern) ? d.weekly_pattern : defaultSummary().weeklyPattern),
        consumedByType: (d.consumedByType || d.consumed_by_type || defaultSummary().consumedByType),
        monthlyStats: Array.isArray(d.monthlyStats) ? d.monthlyStats : (Array.isArray(d.monthly_stats) ? d.monthly_stats : defaultSummary().monthlyStats),
      }
      return
    }
  } catch (e) {
    console.warn('[LeaveSummaryTab] summary endpoint unavailable', e?.response?.status || e?.message)
  }
  buildSummaryFromData()
}

async function loadLeaveRequests() {
  if (!props.employeeId) { leaveRequests.value = []; return }
  leaveRequestsLoading.value = true
  try {
    const [leaveRes, compRes] = await Promise.all([
      $api.get('/leave', { params: { employee_id: props.employeeId, organization_id: props.organizationId || undefined } }).catch(() => ({ data: {} })),
      $api.get('/comp-off/requests', { params: { employee_id: props.employeeId, organization_id: props.organizationId || undefined } }).catch(() => ({ data: {} })),
    ])
    const leaves = (leaveRes.data?.leave_requests || leaveRes.data?.leaveRequests || leaveRes.data?.data || []).map(r => ({
      id: r.id, kind:'LEAVE',
      leaveType: r.leave_type_name || r.leaveTypeName || r.leave_type?.name || r.leave_type_id || 'Leave',
      dates: `${fmtDate(r.start_date || r.startDate)} - ${fmtDate(r.end_date || r.endDate)}`,
      days: r.total_days ?? r.days ?? 1, status: r.status || 'PENDING', reason: r.reason || '',
      createdAt: r.created_at || r.start_date, startDate: r.start_date, endDate: r.end_date, requestedOn: r.created_at, approvers: r.approvers || [], attachments: r.attachments || []
    }))
    const compOffs = (compRes.data?.compOffs || compRes.data?.comp_offs || compRes.data?.data || []).map(r => ({
      id: r.id, kind:'COMP_OFF', leaveType:'Comp Off',
      dates: `Worked: ${fmtDate(r.worked_date || r.workedDate)}${r.requested_date || r.requestedDate ? ` | Avail: ${fmtDate(r.requested_date || r.requestedDate)}` : ''}`,
      days: r.days ?? 1, status: r.status || 'PENDING', reason: r.reason || '',
      createdAt: r.created_at || r.worked_date, startDate: r.worked_date, endDate: r.worked_date, requestedOn: r.created_at, approvers: [], attachments: []
    }))
    leaveRequests.value = [...leaves, ...compOffs].sort((a,b)=> new Date(b.createdAt||0)-new Date(a.createdAt||0))
  } catch (e) { console.warn('[LeaveSummaryTab] requests failed', e?.message) }
  finally { leaveRequestsLoading.value = false }
}

const BALANCE_COLORS = {
  casual: { strong:'#e87c7c', light:'#f7c9c9' },
  earned: { strong:'#55b9c4', light:'#55b9c4' },
  menstrual: { strong:'#f0c230', light:'#f0c230' },
  sick: { strong:'#5b9bd5', light:'#b9d3ee' },
  comp: { strong:'#4aff7a', light:'#2a3b50' },
  default: { strong:'#4aff7a', light:'#1d2a3d' },
}
function colorForBalance(name='') {
  const n = name.toLowerCase()
  if (n.includes('casual')) return BALANCE_COLORS.casual
  if (n.includes('earned') || n.includes('privilege')) return BALANCE_COLORS.earned
  if (n.includes('menstrual')) return BALANCE_COLORS.menstrual
  if (n.includes('sick')) return BALANCE_COLORS.sick
  if (n.includes('comp')) return BALANCE_COLORS.comp
  return BALANCE_COLORS.default
}
function fmtNum(v){ const n=Number(v||0); return Number.isInteger(n)?String(n):String(Number(n.toFixed(2))) }
function dayWord(v){ return Number(v)===1 ? 'Day' : 'Days' }
function dayWordLower(v){ return (Number(v)===0 || Number(v)===1) ? 'day' : 'days' }
function fmtDaysText(v){ return `${fmtNum(v)} ${dayWordLower(v)}` }
function fmtChange(v){ const n=Number(v||0); const s = n>0?'+ ':'- '; return `${s}${fmtNum(Math.abs(n))}` }
function changePillClass(v){ const n=Number(v||0); return n>0?'ld-pill-pos':n<0?'ld-pill-neg':'ld-pill-zero' }

const balanceCards = computed(() => {
  const cards = balances.value.map(b => {
    const available = Number(b.available ?? b.balance ?? 0)
    const consumed = Number(b.consumed ?? b.used ?? 0)
    const accrued = Number(b.accrued ?? b.accruedSoFar ?? (available + consumed))
    const annual = Number(b.annualQuota ?? b.total ?? b.allocated ?? accrued)
    const carryover = b.carryover ?? b.carry_over
    const noData = b.noData || (available===0 && consumed===0 && accrued===0 && annual===0 && carryover==null)
    const base = accrued > 0 ? accrued : (available + consumed)
    const availablePct = base>0 ? Math.max(0, Math.min(100, (available/base)*100)) : 0
    const stats = [
      { label:'AVAILABLE', value: fmtDaysText(available) },
      { label:'CONSUMED', value: fmtDaysText(consumed) },
      (carryover!=null ? { label:'CARRYOVER', value: fmtDaysText(carryover) } : (accrued ? { label:'ACCRUED SO FAR', value: fmtDaysText(accrued) } : null)),
      { label:'ANNUAL QUOTA', value: fmtDaysText(annual) },
    ].filter(Boolean)
    while (stats.length < 4) stats.push(null)
    return { typeId: b.id || b.typeId || b.leaveType, name: b.leaveType || b.name || 'Leave', available, consumed, accrued, annual, carryover, noData, availablePct, colors: colorForBalance(b.leaveType||b.name), stats }
  })
  return cards
})

const detailsTypes = computed(() => {
  const names = [...balanceCards.value.map(b=>b.name), ...otherLeaveTypes.value]
  return [...new Set(names)].sort((a,b)=>a.localeCompare(b))
})
const historyLeaveTypeOptions = computed(() => detailsTypes.value.length ? detailsTypes.value : [...new Set(leaveRequests.value.map(r=>r.leaveType).filter(Boolean))])

async function loadBalances() {
  balanceLoading.value = true
  try {
    const params = { from: selectedYear.value.from, to: selectedYear.value.to, employee_id: props.employeeId || undefined, organization_id: props.organizationId || undefined }
    let data = null
    try {
      const res = await $api.get('/api/leave/balances', { params })
      data = res.data
    } catch {
      const res = await $api.get('/leave/balance', { params: { employee_id: props.employeeId, organization_id: props.organizationId || undefined, year: selectedYear.value.value } }).catch(()=>({data:{}}))
      data = res.data
    }
    const list = data?.balances || data?.leave_balances || data?.data || []
    balances.value = list.map(b => ({
      id: b.id || b.typeId, leaveType: b.leave_type_name || b.leaveType || b.name || 'Leave',
      available: b.available ?? b.balance ?? 0, consumed: b.consumed ?? b.used ?? 0,
      accrued: b.accrued ?? b.accruedSoFar ?? ((b.available ?? b.balance ?? 0) + (b.consumed ?? b.used ?? 0)),
      annualQuota: b.annualQuota ?? b.total ?? b.allocated ?? 0,
      carryover: b.carryover ?? b.carry_over,
      noData: !!b.noData,
    }))
    otherLeaveTypes.value = data?.otherTypes || data?.other_types || []
    if (!otherLeaveTypes.value.length) {
      otherLeaveTypes.value = ['Bereavement Leave', 'Maternity Leave', 'Restricted Holiday'].filter(n => !balances.value.some(b => (b.leaveType||'').toLowerCase() === n.toLowerCase()))
    }
    if (!balances.value.length) {
      balances.value = [
        { id:'casual', leaveType:'Casual Leave', available:1.44, consumed:3, accrued:4.44, annualQuota:3.94 },
        { id:'comp', leaveType:'Comp Offs', available:0, consumed:0, accrued:0, annualQuota:0, noData:true },
        { id:'earned', leaveType:'Earned Leave', available:14, consumed:0, accrued:14, annualQuota:15, carryover:2 },
        { id:'menstrual', leaveType:'Menstrual Leave', available:1, consumed:0, accrued:10, annualQuota:12 },
        { id:'sick', leaveType:'Sick Leave', available:8, consumed:2, accrued:10, annualQuota:12 },
      ]
    }
  } catch (e) { console.warn('[LeaveSummaryTab] balances failed', e?.message) }
  finally { balanceLoading.value = false }
}

function historyDateLabel(s,e){
  const sd=new Date(s), ed=new Date(e||s); if(Number.isNaN(sd)||Number.isNaN(ed)) return fmtDate(s)
  return sd.toDateString()===ed.toDateString() ? fmtDate(s) : fmtRange(s,e)
}
function normalizeHistoryRow(r){
  const start = r.startDate || r.start_date || r.from
  const end = r.endDate || r.end_date || r.to || start
  const created = r.requestedOn || r.requested_on || r.created_at
  const retro = !!r.retro || (start && created && new Date(created).setHours(0,0,0,0) > new Date(start).setHours(0,0,0,0))
  return {
    id: r.id,
    dateLabel: r.dateLabel || historyDateLabel(start,end),
    dayLabel: r.dayLabel || daysLabel(r.days ?? r.total_days ?? 1),
    leaveType: r.leaveType || r.leave_type_name || r.leave_type?.name || 'Leave',
    requestedOn: r.requestedOnLabel || fmtDate(created),
    status: r.status || 'Pending',
    statusBy: r.statusBy || r.action_by || r.approver_name || '',
    requestedBy: r.requestedBy || r.requested_by || r.employee_name || employeeName.value,
    actionOn: r.actionOn || fmtDate(r.action_taken_on || r.updated_at || created),
    note: r.note || r.reason || '',
    rejectReason: r.rejectReason || r.rejection_reason || r.cancel_reason || '',
    retro,
    raw: r,
  }
}

function sampleHistoryRows(){
  return [
    { id:'h1', dateLabel:'10 Nov 2026', dayLabel:'1 Day', leaveType:'Casual Leave', requestedOnLabel:'28 Oct 2026', status:'Approved', statusBy:'Santhosh BS', requestedBy:'Tanuja Naik', actionOn:'02 Nov 2026', note:"Have to attend festival kindly approve ma'am/sir my request" },
    { id:'h2', dateLabel:'15 Sept 2026', dayLabel:'1 Day', leaveType:'Casual Leave', requestedOnLabel:'01 Sep 2026', status:'Approved', statusBy:'Santhosh BS', requestedBy:'Tanuja Naik', actionOn:'17 Sep 2026', note:"Hi sir/ma'am In our home we will celebrate…" },
    { id:'h3', dateLabel:'17 Aug 2026', dayLabel:'1 Day', leaveType:'Casual Leave', requestedOnLabel:'05 Aug 2026', status:'Approved', statusBy:'', requestedBy:'Tanuja Naik', actionOn:'05 Aug 2026', note:'Requesting leave on Monday, August 17th…' },
    { id:'h4', dateLabel:'13 Jul 2026', dayLabel:'1 Day', leaveType:'Sick Leave', requestedOnLabel:'14 Jul 2026', status:'Approved', statusBy:'Santhosh BS', requestedBy:'Tanuja Naik', actionOn:'04 Aug 2026', note:"Due to severe stomach pain ma'am, i cant com…", retro:true },
    { id:'h5', dateLabel:'19 Jun 2026', dayLabel:'1 Day', leaveType:'Unpaid Leave', requestedOnLabel:'23 Jun 2026', status:'Approved', statusBy:'Attendance Penalisation Policy', requestedBy:'Penalisation Policy', actionOn:'23 Jun 2026', note:'Leave deducted as no attendance logged for…' },
  ].map(normalizeHistoryRow)
}

async function loadHistory(){
  historyLoading.value = true
  try {
    const params = { leaveType: historyFilters.leaveType, status: historyFilters.status, search: historyFilters.search, page: historyPage.value, pageSize: historyPageSize.value, employee_id: props.employeeId || undefined, organization_id: props.organizationId || undefined, from: selectedYear.value.from, to: selectedYear.value.to }
    let rows = null; let total = null
    try {
      const res = await $api.get('/api/leave/history', { params })
      const d = res.data || {}
      rows = d.rows || d.items || d.data
      total = d.total ?? d.count
    } catch {}
    if (!Array.isArray(rows)) {
      let all = leaveRequests.value.map(normalizeHistoryRow)
      if (!all.length) all = sampleHistoryRows()
      all = all.filter(r => {
        if (historyFilters.leaveType && r.leaveType !== historyFilters.leaveType) return false
        if (historyFilters.status && String(r.status).toLowerCase() !== historyFilters.status.toLowerCase()) return false
        if (historyFilters.search) {
          const q = historyFilters.search.toLowerCase()
          if (!`${r.leaveType} ${r.status} ${r.note} ${r.requestedBy}`.toLowerCase().includes(q)) return false
        }
        return true
      })
      total = all.length
      const start = (historyPage.value-1)*historyPageSize.value
      rows = all.slice(start, start+historyPageSize.value)
    } else {
      rows = rows.map(normalizeHistoryRow)
    }
    historyRows.value = rows
    historyTotal.value = Number(total ?? rows.length)
  } catch (e) { console.warn('[LeaveSummaryTab] history failed', e?.message) }
  finally { historyLoading.value = false }
}
function onHistoryFilter(){ historyPage.value = 1; loadHistory() }
function onHistorySearch(){ clearTimeout(historySearchTimer); historySearchTimer = setTimeout(()=>{ historyPage.value=1; loadHistory() }, 300) }
function setHistoryPage(p){ historyPage.value = Math.min(Math.max(1,p), historyTotalPages.value); loadHistory() }
function setHistoryPageSize(s){ historyPageSize.value = s; historyPage.value = 1; loadHistory() }
const historyTotalPages = computed(()=>Math.max(1, Math.ceil((historyTotal.value||0)/historyPageSize.value)))
const historyRangeStart = computed(()=> historyTotal.value ? (historyPage.value-1)*historyPageSize.value+1 : 0)
const historyRangeEnd = computed(()=> Math.min(historyPage.value*historyPageSize.value, historyTotal.value))
function canWithdrawHistory(row){ return String(row.status||'').toUpperCase()==='PENDING' }
function viewHistoryDetails(row){ historyMenuId.value=null; alert(`Leave details for ${row.leaveType} (${row.dateLabel})`) }
async function withdrawHistory(row){ historyMenuId.value=null; await withdraw({id: row.id}); await loadHistory() }

function mockDetailsHistory(type){
  const map = {
    'Casual Leave': [
      { date:'28 Oct 2026', change:-1, balance:1.44, reason:'Leave applied for Tuesday, 10 November 2026', viewMore:true },
      { date:'31 Aug 2026', change:-1, balance:2.44, reason:'Leave applied for Tuesday, 15 September 2026', viewMore:true },
      { date:'04 Aug 2026', change:-1, balance:3.44, reason:'Leave applied for Monday, 17 August 2026', viewMore:true },
      { date:'01 Aug 2026', change:0.5, balance:4.44, reason:'Yearly Accrual' },
      { date:'05 May 2026', change:3.94, balance:3.94, reason:'Yearly Accrual' },
    ],
    'Comp Offs': [
      { date:'18 Apr 2026', change:-1, balance:0, reason:'1 out of 1 day credited on 07 February 2026 expired' },
      { date:'04 Mar 2026', change:1, balance:1, reason:'Comp off credited for Saturday, 07 February 2026 (expires after Friday, 17 April 2026)', viewMore:true },
      { date:'01 Jan 2026', change:0, balance:0, reason:'Leave Accrual allocated at the start of year.' },
    ],
    'Restricted Holiday': [
      { date:'01 Jan 2026', change:2, balance:2, reason:'Leave Accrual allocated at the start of year.' },
    ],
    'Sick Leave': [
      { date:'31 Oct 2026', change:1, balance:8, reason:'Monthly Accrual' },
      { date:'30 Sept 2026', change:1, balance:7, reason:'Monthly Accrual' },
      { date:'31 Aug 2026', change:1, balance:6, reason:'Monthly Accrual' },
      { date:'31 Jul 2026', change:1, balance:5, reason:'Monthly Accrual' },
      { date:'14 Jul 2026', change:-1, balance:4, reason:'Leave applied for Monday, 13 July 2026', viewMore:true },
    ],
  }
  return map[type] || [{ date:'01 Jan 2026', change:0, balance:0, reason:'No balance history available.' }]
}

async function loadDetails(type){
  detailsLoading.value = true
  detailsHistory.value = []
  detailsPolicy.value = {}
  const card = balanceCards.value.find(b=>b.name===type)
  const typeId = card?.typeId || type
  try {
    const [hRes, pRes] = await Promise.all([
      $api.get(`/api/leave/balances/${encodeURIComponent(typeId)}/history`).catch(()=>null),
      $api.get(`/api/leave/balances/${encodeURIComponent(typeId)}/policy`).catch(()=>null),
    ])
    const h = hRes?.data?.rows || hRes?.data?.history || hRes?.data?.data
    detailsHistory.value = Array.isArray(h) && h.length ? h : mockDetailsHistory(type)
    const p = pRes?.data?.policy || pRes?.data || {}
    detailsPolicy.value = { accrualRule: p.accrualRule || p.accrual_rule || 'Accrued as per organization policy.', carryForward: p.carryForward || p.carry_forward || 'As per policy', maxConsecutiveDays: p.maxConsecutiveDays ?? p.max_consecutive_days ?? '—', noticePeriod: p.noticePeriod || p.notice_period || '—', documentUrl: p.documentUrl || p.document_url || '' }
  } catch {
    detailsHistory.value = mockDetailsHistory(type)
    detailsPolicy.value = { accrualRule:'Accrued as per organization policy.', carryForward:'As per policy', maxConsecutiveDays:'—', noticePeriod:'—' }
  } finally { detailsLoading.value = false }
}
function openDetails(b){
  detailsReturnFocus = document.activeElement
  detailsType.value = b.name
  detailsTab.value = 'history'
  detailsOpen.value = true
  loadDetails(b.name)
  nextTick(()=>detailsCloseRef.value?.focus?.())
}
function closeDetails(){ detailsOpen.value=false; nextTick(()=>detailsReturnFocus?.focus?.()) }
watch(detailsOpen, (v)=>{ document.body.style.overflow = v ? 'hidden' : '' })
function selectDetailsType(t){ if(detailsType.value===t) return; detailsType.value=t; loadDetails(t) }
function focusDetailType(idx){ const list = detailsTypes.value; if(!list.length) return; const i=(idx+list.length)%list.length; selectDetailsType(list[i]); nextTick(()=>{ const btns=document.querySelectorAll('.ld-type-item'); btns[i]?.focus?.() }) }
function onHistoryViewMore(h){ alert(h.reason) }


async function loadAll() {
  loadError.value = ''
  loading.value = true
  try {
    await Promise.all([loadLeaveRequests(), loadBalances()])
    await loadSummary()
    await loadHistory()
  } catch (e) {
    console.error('[LeaveSummaryTab] loadAll failed', e)
    loadError.value = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to load leave data'
  } finally {
    loading.value = false
  }
}
async function refresh() { await loadAll() }
defineExpose({ refresh })

function onDoc(e){ if(!e.target.closest('.ls-year-wrap')) yearOpen.value=false; if(!e.target.closest('.ls-menu-wrap') && !e.target.closest('.ls-popover-right')) { openMenuId.value=null; historyMenuId.value=null } if(!e.target.closest('.ls-link-sm') && !e.target.closest('.ls-popover')) { openApproverId.value=null; openAttachId.value=null } }
onMounted(() => { document.addEventListener('click', onDoc); loadAll() })
onBeforeUnmount(() => { document.removeEventListener('click', onDoc); clearTimeout(historySearchTimer) })
</script>

<style scoped>
.leave-summary{--ls-bg:rgba(255,255,255,0.04);--ls-nav:#0f1d2c;--ls-card:rgba(255,255,255,0.08);--ls-border:rgba(255,255,255,0.15);--ls-text:#e8eef6;--ls-muted:rgba(255,255,255,0.55);--ls-label:rgba(255,255,255,0.55);--ls-link:#4aff7a;--ls-accent:#3ad967;--ls-primary:#4aff7a;--ls-primary-text:#0d151c;--ls-bar:#8e7fc0;--ls-salmon:#e08a85;--ls-chart-blue:#6b9bd0;--ls-donut-track:rgba(255,255,255,0.12);--ls-icon-bg:rgba(255,255,255,0.1);color:var(--ls-text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;padding:8px;min-height:100%;}
.leave-summary[data-theme="light"]{--ls-bg:#f6f7fb;--ls-card:#ffffff;--ls-border:#e6e8ef;--ls-text:#1f2430;--ls-muted:#6b7280;--ls-label:#8a90a0;--ls-primary:#4aff7a;--ls-primary-text:#0d151c;--ls-bar:#9b8cc4;--ls-donut-a:#c4bd9f;--ls-chart-blue:#9b8cc4;--ls-donut-track:#eceef4;}
.ls-header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px;}
.ls-title,.ls-section-title{font-size:17px;font-weight:400;margin:0;color:var(--ls-text);}
.ls-section-title{margin:24px 0 16px;}
.ls-year-wrap{position:relative;}
.ls-year-btn{height:38px;width:176px;padding:0 12px;border:1px solid rgba(255,255,255,0.2);color:#fff;background:rgba(255,255,255,0.06);border-radius:8px;display:flex;align-items:center;justify-content:space-between;font-size:14px;}
.ls-year-menu{position:absolute;right:0;top:calc(100% + 4px);background:var(--ls-card);border:1px solid var(--ls-border);border-radius:4px;min-width:100%;z-index:20;overflow:hidden;}
.ls-year-item{display:block;width:100%;text-align:left;padding:8px 12px;font-size:14px;color:var(--ls-text);}
.ls-year-item:hover,.ls-year-item.active{background:rgba(127,147,168,.12);color:var(--ls-primary);}
.ls-two-col{display:grid;grid-template-columns:1fr 292px;gap:20px;align-items:start;}
.ls-stack{display:flex;flex-direction:column;gap:12px;}
.ls-card{background:var(--ls-card);border:1px solid var(--ls-border);border-radius:12px;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);}
.ls-skel{animation:pulse 1.5s ease-in-out infinite;} @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
.ls-empty{padding:16px;display:flex;align-items:center;gap:16px;min-height:102px;}
.ls-empty-icon{width:47px;height:47px;border-radius:999px;background:var(--ls-icon-bg);color:var(--ls-link);display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.ls-empty-title{font-size:14px;color:var(--ls-text);margin:0;font-weight:500;}
.ls-empty-sub{font-size:12px;color:var(--ls-muted);margin:6px 0 0;}
.ls-pending-card{padding:16px 20px;}
.ls-pending-top{display:grid;grid-template-columns:32px 1.3fr 1fr 1fr 1fr 24px;gap:12px;align-items:start;}
.ls-plane{width:32px;height:32px;border-radius:999px;border:1px solid var(--ls-primary);color:var(--ls-primary);display:flex;align-items:center;justify-content:center;margin-top:10px;}
.ls-label{font-size:11px;letter-spacing:.4px;text-transform:uppercase;color:var(--ls-label);margin-bottom:4px;}
.ls-value{font-size:14px;color:var(--ls-text);line-height:1.35;}
.ls-muted{color:var(--ls-muted);}
.ls-status{font-size:14px;color:var(--ls-text);} .ls-status.st-pending{color:var(--ls-text);} .ls-status.st-approved{color:#16a34a;} .ls-status.st-rejected{color:#dc2626;} .ls-status.st-withdrawn,.ls-status.st-cancelled{color:var(--ls-muted);}
.ls-link-sm,.ls-link{background:none;border:0;padding:0;color:var(--ls-link);cursor:pointer;font:inherit;}
.ls-link-sm{font-size:12px;margin-top:2px;text-decoration:none;} .ls-link-sm:hover,.ls-link:hover{text-decoration:underline;}
.ls-link:focus-visible,.ls-primary-btn:focus-visible,.ls-year-btn:focus-visible,.ls-dots:focus-visible,.ls-link-sm:focus-visible{outline:2px solid var(--ls-link);outline-offset:2px;}
.ls-menu-wrap{position:relative;}
.ls-dots{width:24px;height:24px;border:0;background:none;color:var(--ls-muted);font-size:20px;line-height:1;cursor:pointer;}
.ls-popover{position:absolute;top:calc(100% + 4px);left:0;z-index:30;background:var(--ls-card);border:1px solid var(--ls-border);border-radius:4px;min-width:180px;padding:4px;box-shadow:0 10px 24px rgba(0,0,0,.18);}
.ls-popover-right{left:auto;right:0;}
.ls-pop-item{display:block;width:100%;text-align:left;padding:8px 10px;font-size:13px;color:var(--ls-text);background:none;border:0;text-decoration:none;border-radius:3px;}
.ls-pop-item:hover{background:rgba(127,147,168,.12);}
.ls-approver{display:flex;gap:8px;align-items:center;padding:8px 10px;font-size:12px;}
.ls-av-sm{width:24px;height:24px;border-radius:999px;background:rgba(127,147,168,.2);display:inline-flex;align-items:center;justify-content:center;font-size:10px;}
.ls-ap-name{font-size:13px;color:var(--ls-text);} .ls-ap-status{margin-left:auto;color:var(--ls-muted);font-size:11px;}
.ls-note{margin-top:12px;font-size:13px;color:var(--ls-text);}
.ls-attach{background:none;border:0;color:var(--ls-muted);font:inherit;display:inline-flex;align-items:center;gap:2px;cursor:pointer;vertical-align:middle;}
.ls-actions{padding:16px;min-height:192px;display:flex;flex-direction:column;gap:12px;align-items:stretch;}
.ls-primary-btn{background:var(--ls-primary);color:var(--ls-primary-text);border:0;border-radius:8px;width:100%;height:40px;padding:0 16px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(74,255,122,.30);}
.ls-links{display:flex;flex-direction:column;gap:0;margin-top:6px;}
.ls-link{font-size:12px;text-align:left;width:fit-content;line-height:23px;color:var(--ls-link);}
.ls-stats-grid{display:grid;grid-template-columns:1fr 1fr 2fr;gap:20px;margin-top:16px;}
.ls-stat-card{padding:16px;min-height:157px;}
.ls-stat-head{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:var(--ls-text);margin-bottom:12px;}
.ls-info{width:16px;height:16px;border-radius:999px;border:1px solid var(--ls-muted);color:var(--ls-muted);font-size:10px;display:inline-flex;align-items:center;justify-content:center;cursor:help;}
.ls-bars{height:110px;display:flex;align-items:end;justify-content:space-between;gap:6px;}
.ls-bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;}
.ls-bar-area{height:90px;display:flex;align-items:end;justify-content:center;width:100%;border-top:1px solid var(--ls-border);}
.ls-bar{width:100%;max-width:26px;background:var(--ls-bar);border-radius:0;min-height:2px;}
.ls-bars-month .ls-bar{max-width:38px;}
.ls-bar-label{font-size:12px;color:var(--ls-muted);}
.ls-donut-wrap{height:110px;display:flex;align-items:center;justify-content:center;}
.ls-donut{width:98px;height:98px;position:relative;}
.ls-donut-center{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;color:var(--ls-text);line-height:1.2;}

.ls-section-title-lg{font-size:20px;margin-top:24px;}
.ls-balance-grid-new{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;}
.ls-balance-card-new{background:var(--ls-card);border:1px solid var(--ls-border);border-radius:3px;overflow:hidden;min-height:363px;display:flex;flex-direction:column;}
.ls-balance-top{position:relative;height:257px;padding:29px 20px 0;display:flex;flex-direction:column;align-items:center;}
.ls-balance-title{font-size:14px;font-weight:500;color:#fff;text-align:center;}
.ls-view-details{position:absolute;top:29px;right:20px;font-size:13px;color:var(--ls-link);line-height:1;}
.ls-no-data{flex:1;display:flex;align-items:center;justify-content:center;color:var(--ls-muted);font-size:13px;}
.ls-balance-donut{position:relative;width:150px;height:150px;margin-top:18px;}
.ls-donut-svg{width:150px;height:150px;display:block;}
.ls-balance-donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;}
.ls-balance-days{font-size:13px;color:#fff;line-height:1.2;}
.ls-balance-avail-label{font-size:13px;color:#fff;margin-top:2px;}
.ls-balance-stats{margin-top:auto;border-top:1px solid var(--ls-border);display:grid;grid-template-columns:1fr 1fr;}
.ls-balance-stat{min-height:53px;padding:12px 16px;border-right:1px solid var(--ls-border);border-bottom:1px solid var(--ls-border);}
.ls-balance-stat:nth-child(2n){border-right:0;}
.ls-balance-stat:nth-last-child(-n+2){border-bottom:0;}
.ls-balance-stats-3 .ls-balance-stat:nth-child(3){border-bottom:0;}
.ls-balance-stat-empty{border-bottom:0 !important;}
.ls-balance-stat-label{font-size:11px;letter-spacing:.4px;text-transform:uppercase;color:var(--ls-muted);margin-bottom:4px;}
.ls-balance-stat-value{font-size:15px;color:#fff;line-height:1.2;}
.ls-other-types{margin-top:24px;min-height:82px;padding:0 16px;display:flex;align-items:center;gap:20px;border-radius:3px;}
.ls-other-label{font-size:14px;font-weight:500;color:#fff;white-space:nowrap;}
.ls-other-list{font-size:14px;color:#fff;}

.ls-history-card{margin-top:12px;overflow:hidden;border-radius:3px;}
.ls-history-filters{display:flex;height:49px;border-bottom:1px solid var(--ls-border);}
.ls-filter-cell{position:relative;width:200px;border-right:1px solid var(--ls-border);display:flex;align-items:center;padding:0 16px;gap:8px;}
.ls-filter-label{font-size:14px;color:var(--ls-muted);white-space:nowrap;}
.ls-filter-select{appearance:none;background:transparent;border:0;color:#fff;font-size:14px;min-width:0;flex:1;outline:none;padding-right:18px;cursor:pointer;}
.ls-filter-select option{background:rgba(255,255,255,0.08);color:#fff;}
.ls-filter-chev{position:absolute;right:12px;width:16px;height:16px;color:var(--ls-muted);pointer-events:none;}
.ls-filter-search{flex:1;display:flex;align-items:center;gap:10px;padding:0 16px;}
.ls-filter-search-icon{width:16px;height:16px;color:var(--ls-muted);}
.ls-filter-search-input{flex:1;background:transparent;border:0;outline:none;color:#fff;font-size:14px;}
.ls-filter-search-input::placeholder{color:var(--ls-muted);}
.ls-history-total{height:50px;display:flex;align-items:center;justify-content:flex-end;padding-right:20px;font-size:12px;color:var(--ls-muted);border-bottom:1px solid var(--ls-border);}
.ls-history-table-wrap{overflow-x:auto;}
.ls-history-table{width:100%;min-width:1280px;border-collapse:separate;border-spacing:0;table-layout:fixed;}
.ls-history-table th{height:32px;padding:0 15px;background:#14283f;border-bottom:1px solid var(--ls-border);border-right:1px solid var(--ls-border);text-align:left;font-size:11px;letter-spacing:.5px;color:rgba(232,238,246,.85);font-weight:500;text-transform:uppercase;white-space:nowrap;overflow:hidden;}
.ls-history-table td{height:64px;padding:8px 15px;border-bottom:1px solid var(--ls-border);border-right:1px solid var(--ls-border);vertical-align:middle;background:var(--ls-card);font-size:13px;color:var(--ls-text);overflow:hidden;}
.ls-history-table th:last-child,.ls-history-table td:last-child{border-right:0;}
.ls-history-row:hover td{background:#12253a;}
.ls-h-main{font-size:14px;color:#fff;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ls-h-sub{font-size:13px;color:var(--ls-muted);line-height:1.3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ls-h-note{font-size:13px;color:var(--ls-muted);line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;}
.ls-retro{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:var(--ls-muted);font-size:14px;margin-left:4px;vertical-align:middle;cursor:help;}
.ls-history-footer{height:54px;padding:0 20px;border-top:1px solid var(--ls-border);display:flex;align-items:center;justify-content:flex-end;gap:16px;}
.ls-history-range{font-size:13px;color:#fff;}
.ls-history-pager{display:flex;align-items:center;gap:8px;}
.ap-page-btn{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border:0;background:none;color:var(--ls-muted);cursor:pointer;border-radius:4px;}
.ap-page-btn:hover:not(:disabled){background:#12253a;}
.ap-page-btn:disabled{color:#3a4c63;cursor:default;}
.ap-page-current{font-size:13px;color:#fff;margin:0 4px;}
.ap-page-size{height:28px;border:1px solid var(--ls-border);border-radius:4px;background:var(--ls-card);color:#fff;font-size:12px;padding:0 4px;}

/* Leave details overlay */
.ld-overlay{position:fixed;inset:0;z-index:500;background:rgba(255,255,255,0.04);color:#e8eef6;font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;}
.ld-header{height:48px;padding:0 20px;border-bottom:1px solid #1e3550;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}
.ld-title{font-size:17px;font-weight:400;margin:0;color:#fff;}
.ld-close{width:32px;height:32px;border:0;background:none;color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border-radius:4px;}
.ld-close:hover{background:#12253a;}
.ld-body{flex:1;min-height:0;display:flex;}
.ld-left{width:200px;padding:20px 0 20px 20px;display:flex;flex-direction:column;gap:6px;overflow-y:auto;flex-shrink:0;}
.ld-type-item{height:43px;padding:0 12px;border:0;border-radius:3px;background:none;color:#9fb0c3;font-size:13px;text-align:left;cursor:pointer;white-space:nowrap;}
.ld-type-item:hover{background:#16283f;color:#fff;}
.ld-type-item.active{background:#12253a;color:#fff;}
.ld-right{flex:1;min-width:0;padding:20px;margin-left:24px;display:flex;flex-direction:column;}
.ld-tabs{display:inline-flex;gap:0;background:#12253a;border-radius:4px;padding:4px;width:max-content;}
.ld-tab{height:34px;padding:0 14px;border:1px solid transparent;border-radius:3px;background:transparent;color:rgba(255,255,255,.85);font-size:13px;cursor:pointer;}
.ld-tab.active{background:rgba(255,255,255,0.04);border-color:#2d4363;color:#fff;}
.ld-history-card,.ld-policy-card{margin-top:20px;border:1px solid #1e3550;border-radius:3px;background:#0c1a28;flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;}
.ld-spinner-wrap{flex:1;display:flex;align-items:center;justify-content:center;min-height:200px;}
.ld-spinner{width:40px;height:40px;border:3px solid rgba(45,107,201,.2);border-top-color:#3ad967;border-radius:999px;animation:ldspin .8s linear infinite;}
@keyframes ldspin{to{transform:rotate(360deg)}}
.ld-table-head{display:grid;grid-template-columns:175px 150px 150px 1fr;height:40px;background:#14283f;border-bottom:1px solid #1e3550;font-size:13px;color:#e8eef6;align-items:center;padding:0 24px;flex-shrink:0;}
.ld-table-body{overflow-y:auto;flex:1;min-height:0;}
.ld-row{display:grid;grid-template-columns:175px 150px 150px 1fr;min-height:60px;border-bottom:1px solid #1e3550;padding:0 24px;align-items:center;font-size:14px;color:#fff;}
.ld-row:hover{background:#12253a;}
.ld-col-reason{color:#fff;line-height:1.4;padding:10px 0;}
.ld-pill{display:inline-flex;padding:2px 8px;border-radius:4px;font-size:12px;line-height:1.4;}
.ld-pill-neg{color:#e5534b;background:rgba(229,83,75,.15);}
.ld-pill-pos{color:#6fbf73;background:rgba(111,191,115,.15);}
.ld-pill-zero{color:#9fb0c3;background:rgba(159,176,195,.12);}
.ld-view-more{border:0;background:none;color:#4aff7a;font:inherit;cursor:pointer;padding:0;}
.ld-view-more:hover{text-decoration:underline;}
.ld-empty{padding:24px;color:#9fb0c3;font-size:14px;}
.ld-policy-body{padding:24px;overflow:auto;}
.ld-policy-title{margin:0 0 16px;font-size:18px;font-weight:400;color:#fff;}
.ld-policy-dl{display:grid;gap:12px;margin:0;}
.ld-policy-dl dt{font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:#9fb0c3;margin-bottom:4px;}
.ld-policy-dl dd{margin:0;font-size:14px;color:#fff;}
@media (max-width:1100px){.ls-balance-grid-new{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media (max-width:900px){.ls-history-filters{flex-wrap:wrap;height:auto;} .ls-filter-cell,.ls-filter-search{width:100%;min-height:49px;border-right:0;border-bottom:1px solid var(--ls-border);} .ld-body{flex-direction:column;} .ld-left{width:100%;padding:12px 20px;flex-direction:row;overflow-x:auto;overflow-y:hidden;} .ld-type-item{flex:0 0 auto;} .ld-right{margin-left:0;padding-top:0;}}
@media (max-width:700px){.ls-balance-grid-new{grid-template-columns:1fr;} .ls-other-types{flex-direction:column;align-items:flex-start;justify-content:center;padding:16px;gap:8px;} .ls-history-footer{height:auto;padding:12px 16px;flex-direction:column;align-items:flex-end;}}

.ls-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px;}
.ls-modal{width:min(560px,100%);background:var(--ls-card);border:1px solid var(--ls-border);border-radius:8px;color:var(--ls-text);box-shadow:0 20px 40px rgba(0,0,0,.25);}
.ls-modal-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--ls-border);}
.ls-modal-head h3{margin:0;font-size:18px;font-weight:500;}
.ls-modal-close{border:0;background:none;color:var(--ls-muted);cursor:pointer;padding:4px;border-radius:4px;}
.ls-modal-body{padding:20px;max-height:60vh;overflow:auto;}
.ls-modal-foot{padding:16px 20px;border-top:1px solid var(--ls-border);display:flex;justify-content:flex-end;}
@media (max-width:1024px){.ls-two-col,.ls-stats-grid{grid-template-columns:1fr;}.ls-stats-grid > :last-child{grid-column:auto;}}
@media (max-width:900px){.ls-pending-top{grid-template-columns:32px 1fr 1fr;}.ls-menu-wrap{grid-column:3;grid-row:1;justify-self:end;}}
</style>
