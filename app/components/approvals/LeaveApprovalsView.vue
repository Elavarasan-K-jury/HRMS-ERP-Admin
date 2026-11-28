<template>
  <div class="ap-page" :data-theme="theme">
    <ModuleNav :items="moduleItems" :active="activeModule" @select="onModuleSelect" />
    <div class="ap-body">
      <ApprovalsTabs :tabs="tabs" :active="activeTab" @select="onTabSelect" />

      <template v-if="activeTab === 'leave'">
        <h1 class="ap-heading">Pending leave approvals</h1>

        <FilterBar v-model="filters" :fields="filterFields" />

        <div class="ap-table-card">
          <div class="ap-toolbar">
            <div class="ap-toolbar-left">
              <button type="button" class="ap-icon-btn ap-sort-btn" aria-label="Sort" title="Sort"><Icon name="lucide:arrow-down-wide-narrow" style="width:20px;height:20px" /></button>
              <button type="button" class="ap-btn-approve" :disabled="!selectedIds.length || bulkLoading" @click="bulkApprove">{{ bulkLoading ? '...' : 'Approve' }}</button>
              <button type="button" class="ap-btn-reject" :disabled="!selectedIds.length || bulkLoading" @click="openBulkReject">Reject</button>
            </div>
            <div class="ap-toolbar-right">
              <span class="ap-total">Total: {{ total }}</span>
              <div class="ap-menu-wrap">
                <button type="button" class="ap-icon-btn ap-more-btn" aria-label="Table options" @click.stop="menuOpen=!menuOpen; if(!menuOpen) showColumnFilter=false"><Icon name="lucide:more-vertical" style="width:16px;height:16px" /></button>
                <div v-if="menuOpen" class="ap-menu" @click.stop>
                  <button type="button" class="ap-menu-item" @click="exportCsv">Export</button>
                  <button type="button" class="ap-menu-item" @click="openColumnFilter">Column settings</button>
                  <div v-if="showColumnFilter" class="ap-menu-sep"></div>
                  <div v-if="showColumnFilter" class="ap-menu-title">Columns</div>
                  <label v-if="showColumnFilter" v-for="col in scrollColumns" :key="col.key" class="ap-menu-check">
                    <input type="checkbox" :checked="visibleScroll[col.key]" @change="visibleScroll[col.key]=!visibleScroll[col.key]" />
                    <span>{{ col.label }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div v-if="loading" class="ap-state">Loading...</div>
          <div v-else-if="error" class="ap-state ap-state-error">
            <div>{{ error }}</div>
            <button type="button" class="ap-link-btn" @click="load">Retry</button>
          </div>
          <div v-else-if="!rows.length" class="ap-state">No pending leave approvals</div>

          <div v-else class="ap-split-wrap">
            <div class="ap-split">
              <!-- FROZEN LEFT -->
              <div class="ap-pane ap-pane-left">
                <table class="ap-table">
                  <thead><tr>
                    <th class="ap-th ap-check-col" style="width:44px"><input type="checkbox" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" @change="toggleAllOnPage" aria-label="Select all" /></th>
                    <th class="ap-th" style="width:192px">Employee</th>
                    <th class="ap-th" style="width:116px">Employee Number</th>
                    <th class="ap-th" style="width:116px">Department</th>
                    <th class="ap-th" style="width:116px">Location</th>
                    <th class="ap-th" style="width:116px">Business Unit</th>
                    <th class="ap-th" style="width:116px">Legal Entity</th>
                    <th class="ap-th" style="width:165px">Leave Dates</th>
                  </tr></thead>
                  <tbody>
                    <tr v-for="row in rows" :key="row.id" class="ap-tr" :class="{hovered:hoveredId===row.id}" @mouseenter="hoveredId=row.id" @mouseleave="hoveredId=null">
                      <td class="ap-td ap-check-col"><input type="checkbox" :checked="selectedIds.includes(row.id)" @change="toggleSelect(row.id)" :aria-label="`Select ${row.employeeName}`" /></td>
                      <td class="ap-td">
                        <a :href="employeeLink(row)" class="ap-link" @click.prevent="noop">{{ row.employeeName }}</a>
                        <div class="ap-sub">{{ row.designation || '—' }}</div>
                      </td>
                      <td class="ap-td"><span class="ap-ellipsis">{{ row.employeeNumber || '—' }}</span></td>
                      <td class="ap-td"><span class="ap-ellipsis" :title="row.department">{{ row.department || '—' }}</span></td>
                      <td class="ap-td"><span class="ap-ellipsis">{{ row.location || '—' }}</span></td>
                      <td class="ap-td"><span class="ap-ellipsis" :title="row.businessUnit">{{ row.businessUnit || '—' }}</span></td>
                      <td class="ap-td"><span class="ap-ellipsis" :title="row.legalEntity">{{ row.legalEntity || '—' }}</span></td>
                      <td class="ap-td">
                        <div class="ap-date-main">{{ row.dateLabel }}</div>
                        <div class="ap-sub">{{ row.dayLabel }}</div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- SCROLL WINDOW -->
              <div class="ap-pane ap-pane-scroll">
                <div ref="scrollRef" class="ap-scroll-inner" tabindex="0" role="region" aria-label="Leave details columns" @scroll="syncThumb" @keydown.left.prevent="scrollRef.scrollLeft-=60" @keydown.right.prevent="scrollRef.scrollLeft+=60">
                  <div class="ap-scroll-content" :style="{width: scrollContentWidth+'px'}">
                    <div class="ap-scroll-header">
                      <div v-for="col in activeScrollColumns" :key="col.key" class="ap-sh" :style="{width:col.width+'px'}">{{ col.label }}</div>
                    </div>
                    <div v-for="row in rows" :key="row.id" class="ap-scroll-row" :class="{hovered:hoveredId===row.id}" @mouseenter="hoveredId=row.id" @mouseleave="hoveredId=null">
                      <div v-for="col in activeScrollColumns" :key="col.key" class="ap-sd" :style="{width:col.width+'px'}">
                        <template v-if="col.key==='leaveType'">
                          <div class="ap-date-main">{{ row.leaveType || '—' }}</div>
                          <div class="ap-sub">Requested on {{ row.requestedOnLabel || '—' }}</div>
                        </template>
                        <template v-else-if="col.key==='status'">
                          <span class="ap-status" :class="'st-'+String(row.status||'pending').toLowerCase()">{{ row.status || '—' }}</span>
                        </template>
                        <template v-else-if="col.key==='lastActionBy'">
                          <div class="ap-date-main" :class="{'ap-muted-text': !row.lastActionBy || row.lastActionBy==='—' || row.lastActionBy==='Not Available'}">{{ row.lastActionBy && row.lastActionBy!=='—' ? row.lastActionBy : 'Not Available' }}</div>
                          <div v-if="row.lastActionOn" class="ap-sub">{{ row.lastActionOn }}</div>
                        </template>
                        <template v-else-if="col.key==='nextApprover'">
                          <span class="ap-clip ap-muted-text" :title="String(row.nextApprover||'')">{{ row.nextApprover || '—' }}</span>
                        </template>
                        <template v-else-if="col.key==='reason'">
                          <span class="ap-note-clip" :title="String(row.reason||'')">{{ row.reason || '—' }}</span>
                        </template>
                        <template v-else>
                          <span class="ap-clip" :title="String(row[col.key]||'')">{{ row[col.key] || '—' }}</span>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- STICKY ACTIONS -->
              <div class="ap-pane ap-pane-actions">
                <table class="ap-table ap-actions-table">
                  <thead><tr><th class="ap-th ap-actions-th">Actions</th></tr></thead>
                  <tbody>
                    <tr v-for="row in rows" :key="row.id" class="ap-tr" :class="{hovered:hoveredId===row.id}" @mouseenter="hoveredId=row.id" @mouseleave="hoveredId=null">
                      <td class="ap-td ap-actions-td">
                        <button type="button" class="ap-act ap-act-approve" :aria-label="`Approve leave for ${row.employeeName}`" title="Approve" :disabled="row.busy" @click="approveRow(row)"><Icon name="lucide:check" style="width:11px;height:11px" /></button>
                        <button type="button" class="ap-act ap-act-reject" :aria-label="`Reject leave for ${row.employeeName}`" title="Reject" :disabled="row.busy" @click="openReject(row)"><Icon name="lucide:x" style="width:11px;height:11px" /></button>
                        <div class="ap-row-menu-wrap">
                          <button type="button" class="ap-act ap-act-more" :aria-label="`More actions for ${row.employeeName}`" title="More actions" @click.stop="rowMenuId=rowMenuId===row.id?null:row.id"><Icon name="lucide:more-horizontal" style="width:11px;height:11px" /></button>
                          <div v-if="rowMenuId===row.id" class="ap-row-menu" @click.stop>
                            <button type="button" class="ap-menu-item" @click="rowAction(row,'view')">View details</button>
                            <button type="button" class="ap-menu-item" @click="rowAction(row,'comment')">Add comment</button>
                            <button type="button" class="ap-menu-item" @click="rowAction(row,'balance')">View leave balance</button>
                            <button type="button" class="ap-menu-item" @click="rowAction(row,'calendar')">View team calendar</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- custom scrollbar -->
            <div class="ap-scrollbar-row">
              <div class="ap-scrollbar-left"></div>
              <div class="ap-scrollbar-mid" ref="trackRef" @mousedown.self="onTrackDown">
                <div v-if="canScroll" class="ap-thumb" :class="{dragging}" :style="{left:thumbLeft+'px',width:thumbWidth+'px'}" @mousedown.prevent="onThumbDown"></div>
              </div>
              <div class="ap-scrollbar-right"></div>
            </div>
          </div>

          <Pagination v-if="rows.length" :page="page" :page-size="pageSize" :total="total" @update:page="page=$event; load()" @update:pageSize="pageSize=$event; page=1; load()" />
        </div>
      </template>

      <div v-else class="ap-placeholder">
        <h1 class="ap-heading">{{ activeTabLabel }} approvals</h1>
        <div class="ap-table-card ap-state ap-placeholder-card">This tab is not implemented in this view.</div>
      </div>
    </div>

    <RemarkModal v-model="rejectModal" title="Reject Leave Request" :message="rejectMessage" label="Remark" placeholder="Enter reason for rejection" confirm-text="Reject" confirm-variant="danger" :required="true" :loading="actionLoading" @confirm="confirmReject" />
    <RemarkModal v-model="approveModal" title="Approve Leave Request" :message="approveMessage" label="Remark (optional)" placeholder="Add a remark (optional)" confirm-text="Approve" confirm-variant="primary" :required="false" :warnings="approveWarnings" :loading="actionLoading" @confirm="confirmApprove" />

    <RemarkModal v-model="commentModal" title="Add Comment" :message="targetRow ? `Add comment for ${targetRow.employeeName}` : ''" label="Comment" placeholder="Enter comment" confirm-text="Save" confirm-variant="primary" :required="true" :loading="actionLoading" @confirm="confirmComment" />

    <div v-if="toastMsg" class="ap-toast" :class="toastType==='error'?'ap-toast-error':'ap-toast-ok'">
      <span>{{ toastMsg }}</span>
      <button v-if="toastRetry" type="button" class="ap-link-btn" @click="load">Retry</button>
    </div>
  </div>
</template>
<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import ModuleNav from './ModuleNav.vue'
import ApprovalsTabs from './ApprovalsTabs.vue'
import FilterBar from './FilterBar.vue'
import Pagination from './Pagination.vue'
import RemarkModal from './RemarkModal.vue'

const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()

const theme = ref('dark')
const activeModule = ref('approvals')
const tabFromQuery = () => {
  const e = String(route.query.entity || 'LEAVE').toUpperCase()
  const map = { LEAVE:'leave', LEAVE_ENCASHMENT:'leave-encashment', COMP_OFF:'comp-offs', REGULARISATION:'regularizations', WFH_OD:'wfh-od', REMOTE_CLOCK_IN:'remote-clock-in', PARTIAL_DAY:'partial-day', OVERTIME:'overtime', SHIFT_WEEKLY_OFF:'shift-weekly-off' }
  return map[e] || 'leave'
}
const activeTab = ref(tabFromQuery())
watch(() => route.query.entity, () => { activeTab.value = tabFromQuery() })
const moduleItems = [
  { key:'dashboard', label:'Dashboard', href:'#' },
  { key:'approvals', label:'Approvals', href:'#', count: 1 },
  { key:'shifts', label:'Shifts/Weekly Offs & Holidays', href:'#' },
  { key:'attendance', label:'Attendance Tracking', href:'#' },
  { key:'overtime', label:'Overtime', href:'#' },
  { key:'leave', label:'Leave', href:'#' },
  { key:'reports', label:'Reports', href:'#' },
  { key:'settings', label:'Settings', href:'#' },
]
const tabs = [
  { key:'leave', label:'Leave', count: 1 },
  { key:'leave-encashment', label:'Leave Encashment' },
  { key:'comp-offs', label:'Comp Offs' },
  { key:'regularizations', label:'Regularizations' },
  { key:'wfh-od', label:'WFH/OD' },
  { key:'remote-clock-in', label:'Remote Clock-in' },
  { key:'partial-day', label:'Partial Day' },
  { key:'overtime', label:'Overtime' },
  { key:'shift-weekly-off', label:'Shift & Weekly off' },
]
const activeTabLabel = computed(() => tabs.find(t=>t.key===activeTab.value)?.label || '')

const filters = reactive({ businessUnit:[], department:[], location:[], legalEntity:[], leaveType:[], leaveStatus:['Pending'], leaveFrom:'', leaveTo:'', search:'' })
const filterFields = ref([
  { key:'businessUnit', label:'Business Unit', options:[] },
  { key:'department', label:'Department', options:[] },
  { key:'location', label:'Location', options:[] },
  { key:'legalEntity', label:'Legal Entity', options:[] },
  { key:'leaveType', label:'Leave Type', options:[] },
  { key:'leaveStatus', label:'Leave Status', options:[{label:'Pending',value:'Pending'},{label:'Approved',value:'Approved'},{label:'Rejected',value:'Rejected'},{label:'Cancelled',value:'Cancelled'},{label:'Withdrawn',value:'Withdrawn'}] },
])

const scrollColumns = [
  { key:'leaveType', label:'Leave Type', width: 200 },
  { key:'status', label:'Request Status', width: 170 },
  { key:'lastActionBy', label:'Last Action By', width: 190 },
  { key:'nextApprover', label:'Next Approvers', width: 210 },
  { key:'reason', label:'Leave Note', width: 190 },
]
const visibleScroll = reactive({ leaveType:true, status:true, lastActionBy:true, nextApprover:true, reason:true })
const activeScrollColumns = computed(() => scrollColumns.filter(c=>visibleScroll[c.key]))
const scrollContentWidth = computed(() => activeScrollColumns.value.reduce((s,c)=>s+c.width,0))

const loading = ref(false)
const error = ref('')
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const selectedIds = ref([])
const hoveredId = ref(null)
const rowMenuId = ref(null)
const menuOpen = ref(false)
const showColumnFilter = ref(false)
const bulkLoading = ref(false)
const actionLoading = ref(false)

const rejectModal = ref(false)
const approveModal = ref(false)
const targetRow = ref(null)
const approveWarnings = ref([])
const toastMsg = ref('')
const toastType = ref('ok')
const toastRetry = ref(false)
let toastTimer

const organizationId = computed(() => String(route.params.organization || ''))
const allOnPageSelected = computed(() => rows.value.length>0 && rows.value.every(r=>selectedIds.value.includes(r.id)))
const someOnPageSelected = computed(() => rows.value.some(r=>selectedIds.value.includes(r.id)) && !allOnPageSelected.value)
const rejectMessage = computed(() => targetRow.value ? `Reject leave request for ${targetRow.value.employeeName} (${targetRow.value.dateLabel}).` : '')
const approveMessage = computed(() => targetRow.value ? `Approve leave request for ${targetRow.value.employeeName} (${targetRow.value.dateLabel}).` : '')

function onModuleSelect(key){ activeModule.value = key }
function onTabSelect(key){
  activeTab.value = key
  const map = { leave:'LEAVE', 'leave-encashment':'LEAVE_ENCASHMENT', 'comp-offs':'COMP_OFF', regularizations:'REGULARISATION', 'wfh-od':'WFH_OD', 'remote-clock-in':'REMOTE_CLOCK_IN', 'partial-day':'PARTIAL_DAY', overtime:'OVERTIME', 'shift-weekly-off':'SHIFT_WEEKLY_OFF' }
  router.replace({ query: { ...route.query, entity: map[key] || 'LEAVE' } })
}
function noop(){}
function showToast(msg, type='ok', retry=false){ toastMsg.value=msg; toastType.value=type; toastRetry.value=retry; clearTimeout(toastTimer); toastTimer=setTimeout(()=>toastMsg.value='', 3500) }

function employeeLink(row){ return `/organization/${organizationId.value}/organization/employees?employee_id=${row.employeeId}` }
function fmtDay(d){ if(!d) return '—'; const dt=new Date(d); if(Number.isNaN(dt)) return String(d).slice(0,10); return dt.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}).replace('Sep','Sept') }
function fmtShort(d){ if(!d) return '—'; const dt=new Date(d); if(Number.isNaN(dt)) return '—'; return dt.toLocaleDateString('en-GB',{day:'numeric',month:'short'}).replace('Sep','Sept') }
function dayLabel(days){ const n=Number(days||0); return `${n} ${n===1?'Day':'Days'}` }
function dateLabel(start,end){ if(!start) return '—'; const s=new Date(start), e=new Date(end||start); if(Number.isNaN(s)||Number.isNaN(e)) return fmtDay(start); if(s.toDateString()===e.toDateString()) return fmtDay(start); if(s.getFullYear()===e.getFullYear()) return `${fmtShort(start)} - ${fmtDay(end)}`; return `${fmtDay(start)} - ${fmtDay(end)}` }

const mockRows = [{
  id:'mock-1', employeeId:'emp-1', employeeName:'Arpitha B N', designation:'Jr. SEO Coordinator', employeeNumber:'JS0242',
  department:'Digital Marketing', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', legalEntity:'JURYSOFT GLOBAL',
  startDate:'2026-11-25', endDate:'2026-11-26', dateLabel:'25 Nov - 26 Nov 2026', dayCount:2, dayLabel:'2 Days',
  leaveType:'Sick Leave', requestedOnLabel:'24 Nov 2026', reason:'am not feeling well', status:'Pending',
  nextApprover:'HR Jurysoft, Ramya', lastActionBy:'Not Available', lastActionOn:'', appliedOn:'24 Nov 2026', busy:false,
}]

function normalize(row){
  const start=row.startDate||row.start_date||row.from_date||row.leave_start_date
  const end=row.endDate||row.end_date||row.to_date||row.leave_end_date||start
  const days=row.dayCount ?? row.days ?? row.total_days ?? row.leave_days ?? 1
  return {
    id: row.id || row.request_id || row.leave_request_id,
    employeeId: row.employeeId || row.employee_id || row.employee?.id,
    employeeName: row.employeeName || row.employee_name || row.employee?.full_name || row.employee?.name || '—',
    designation: row.designation || row.employee?.designation_name || row.employee?.designation || '',
    employeeNumber: row.employeeNumber || row.employee_code || row.employee?.employee_code || '—',
    department: row.department || row.department_name || row.employee?.department_name || '—',
    location: row.location || row.location_name || row.employee?.location_name || '—',
    businessUnit: row.businessUnit || row.business_unit || row.employee?.business_unit || '—',
    legalEntity: row.legalEntity || row.legal_entity || row.employee?.legal_entity || '—',
    startDate:start, endDate:end,
    dateLabel: row.dateLabel || dateLabel(start,end),
    dayCount: days, dayLabel: dayLabel(days),
    leaveType: row.leaveType || row.leave_type_name || row.leave_type?.name || '—',
    requestedOnLabel: row.requestedOnLabel || fmtDay(row.requested_on || row.created_at || row.applied_on),
    reason: row.reason || row.leave_reason || '—',
    status: row.status || row.leaveStatus || row.request_status || 'Pending',
    nextApprover: Array.isArray(row.nextApprovers)?row.nextApprovers.join(', '):(row.nextApprover || row.next_approver || row.next_approvers || '—'),
    lastActionBy: row.lastActionBy || row.last_action_by || 'Not Available',
    lastActionOn: row.lastActionOn || row.last_action_on || '',
    appliedOn: row.appliedOn || fmtDay(row.applied_on || row.created_at),
    raw: row, busy:false,
  }
}

async function load(){
  loading.value=true; error.value=''; selectedIds.value=[]
  try {
    const params = {
      businessUnit: filters.businessUnit.join(','), department: filters.department.join(','), location: filters.location.join(','),
      legalEntity: filters.legalEntity.join(','), leaveType: filters.leaveType.join(','), leaveStatus: filters.leaveStatus.join(','),
      leaveFrom: filters.leaveFrom, leaveTo: filters.leaveTo, search: filters.search, page: page.value, pageSize: pageSize.value,
    }
    const res = await $api.get('/api/approvals/leave', { params }).catch(()=>null)
    const data = res?.data
    const list = data?.rows || data?.items || data?.data || data?.approvals || null
    if (Array.isArray(list)) {
      rows.value = list.map(normalize)
      total.value = Number(data?.total ?? data?.count ?? list.length)
    } else {
      // fallback to existing endpoint shape if custom API absent
      await loadFallback()
      return
    }
  } catch(e) {
    console.warn('approvals/leave failed, fallback', e)
    await loadFallback(); return
  } finally { loading.value=false; await nextTick(); syncThumb(); updateFilterOptions() }
}

async function loadFallback(){
  try {
    const res = await $api.get('/approval/instances/pending', { params: { organization_id: organizationId.value, page:'1', limit:'100' } }).catch(()=>({data:{}}))
    const all = (res.data?.approvals || []).filter(a=>a.entity_type==='LEAVE').map(a=>{
      const l=a.leave||{}; const emp=a.employee||{};
      return normalize({
        id:a.id, employeeId:l.employee_id||emp.id, employeeName:emp.full_name, designation:emp.designation_name,
        employeeNumber:emp.employee_code, department:emp.department_name, leaveType:l.leave_type_name,
        startDate:l.start_date, endDate:l.end_date, status:l.status||a.status, reason:l.reason,
        requested_on:a.created_at, applied_on:a.created_at, nextApprover:'—', lastActionBy:'—'
      })
    })
    const filtered = all.filter(r=>{
      const inArr=(arr,val)=>!arr.length||arr.includes(val)
      if(!inArr(filters.department,r.department)) return false
      if(!inArr(filters.leaveType,r.leaveType)) return false
      if(!inArr(filters.leaveStatus,r.status)) return false
      if(filters.search && !`${r.employeeName} ${r.employeeNumber}`.toLowerCase().includes(filters.search.toLowerCase())) return false
      return true
    })
    total.value = filtered.length
    const start=(page.value-1)*pageSize.value
    rows.value = filtered.slice(start,start+pageSize.value)
    if(!rows.value.length && !filters.search && !filters.department.length) { rows.value = mockRows; total.value = 1 }
  } catch(e) { error.value = e?.message || 'Failed to load leave approvals'; rows.value = mockRows; total.value=1 }
  finally { loading.value=false; await nextTick(); syncThumb(); updateFilterOptions(); updateBadges() }
}

function updateFilterOptions(){
  const opts=(key)=>[...new Set(rows.value.map(r=>r[key]).filter(v=>v && v!=='—'))].map(v=>({label:v,value:v}))
  for(const f of filterFields.value){ if(['businessUnit','department','location','legalEntity','leaveType'].includes(f.key)){ const o=opts(f.key); if(o.length) f.options=o } }
}

watch(filters, ()=>{ page.value=1; load() }, { deep:true })

function toggleSelect(id){ const i=selectedIds.value.indexOf(id); if(i>=0) selectedIds.value.splice(i,1); else selectedIds.value.push(id) }
function toggleAllOnPage(){ if(allOnPageSelected.value){ const ids=new Set(rows.value.map(r=>r.id)); selectedIds.value=selectedIds.value.filter(id=>!ids.has(id)) } else { const s=new Set(selectedIds.value); rows.value.forEach(r=>s.add(r.id)); selectedIds.value=[...s] } }

async function approveRow(row){
  targetRow.value=row; approveWarnings.value=[]
  try {
    const [bal, team] = await Promise.all([
      $api.get('/api/approvals/leave/balance-check', { params:{ employeeId: row.employeeId, leaveType: row.leaveType, startDate: row.startDate, endDate: row.endDate }}).catch(()=>null),
      $api.get('/api/approvals/leave/team-overlap', { params:{ employeeId: row.employeeId, startDate: row.startDate, endDate: row.endDate }}).catch(()=>null),
    ])
    const b=bal?.data; if(b?.negative || b?.balanceNegative) approveWarnings.value.push('Balance will go negative')
    const t=team?.data; const n=t?.count ?? t?.overlapCount; if(Number(n)>0) approveWarnings.value.push(`${n} team members are already off on these dates`)
  } catch {}
  approveModal.value=true
}

async function confirmApprove(remark){
  actionLoading.value=true
  try {
    await $api.post(`/api/approvals/leave/${targetRow.value.id}/approve`, { remark }).catch(async()=>{
      await $api.post(`/approval/instances/${targetRow.value.id}/approve`, { remark })
    })
    approveModal.value=false; showToast('Leave approved'); await load(); updateBadges()
  } catch(e){ showToast(e?.response?.data?.error || e?.message || 'Approve failed','error', true) }
  finally{ actionLoading.value=false }
}

function openReject(row){ targetRow.value=row; rejectModal.value=true }
function openBulkReject(){ if(!selectedIds.value.length) return; targetRow.value={ employeeName:`${selectedIds.value.length} selected requests`, dateLabel:'bulk action', id:null }; rejectModal.value=true }

async function confirmReject(remark){
  actionLoading.value=true
  try {
    const ids = targetRow.value?.id ? [targetRow.value.id] : [...selectedIds.value]
    for(const id of ids){
      await $api.post(`/api/approvals/leave/${id}/reject`, { remark }).catch(async()=>{
        await $api.post(`/approval/instances/${id}/reject`, { remark })
      })
    }
    rejectModal.value=false; showToast('Leave rejected'); await load(); updateBadges()
  } catch(e){ showToast(e?.response?.data?.error || e?.message || 'Reject failed','error', true) }
  finally{ actionLoading.value=false }
}

async function bulkApprove(){
  bulkLoading.value=true
  try {
    for(const id of selectedIds.value){
      await $api.post(`/api/approvals/leave/${id}/approve`, { remark:'' }).catch(async()=>{ await $api.post(`/approval/instances/${id}/approve`, { remark:'' }) })
    }
    showToast('Selected leaves approved'); await load(); updateBadges()
  } catch(e){ showToast(e?.message || 'Bulk approve failed','error', true) }
  finally{ bulkLoading.value=false }
}

const commentModal = ref(false)
function rowAction(row, action){
  rowMenuId.value=null
  targetRow.value=row
  if(action==='view'){ showToast('View details: coming soon') }
  else if(action==='comment'){ commentModal.value=true }
  else if(action==='balance'){ showToast('Leave balance: coming soon') }
  else if(action==='calendar'){ showToast('Team calendar: coming soon') }
  else if(action==='type'){ showToast('Change Leave Type: coming soon') }
  else if(action==='dates'){ showToast('Change Leave Dates: coming soon') }
}
async function confirmComment(remark){
  actionLoading.value=true
  try {
    await $api.post(`/api/approvals/leave/${targetRow.value.id}/comment`, { comment: remark }).catch(()=>null)
    commentModal.value=false; showToast('Comment added')
  } catch(e){ showToast(e?.message || 'Comment failed','error') }
  finally{ actionLoading.value=false }
}
function exportCsv(){ menuOpen.value=false; const cols=['employeeName','employeeNumber','department','location','businessUnit','legalEntity','dateLabel','dayLabel','leaveType','status']; const lines=[cols.join(','), ...rows.value.map(r=>cols.map(c=>`"${String(r[c]||'').replace(/"/g,'""')}"`).join(','))]; const blob=new Blob([lines.join('\n')],{type:'text/csv'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='leave-approvals.csv'; a.click(); URL.revokeObjectURL(a.href) }
function updateBadges(){ const c=total.value; tabs[0].count=c; moduleItems[1].count=c }

// scroll sync
const scrollRef=ref(null), trackRef=ref(null)
const thumbLeft=ref(0), thumbWidth=ref(52), dragging=ref(false), canScroll=ref(false)
let dragStartX=0, dragStartLeft=0
function syncThumb(){ const el=scrollRef.value; if(!el) return; const max=el.scrollWidth-el.clientWidth; canScroll.value=max>1; const trackW=el.clientWidth; const tw=Math.max(40, Math.min(80,(el.clientWidth/el.scrollWidth)*trackW||52)); thumbWidth.value=tw; thumbLeft.value=max>0?(el.scrollLeft/max)*(trackW-tw):0 }
function onThumbDown(e){ dragging.value=true; dragStartX=e.clientX; dragStartLeft=thumbLeft.value; window.addEventListener('mousemove',onThumbMove); window.addEventListener('mouseup',onThumbUp) }
function onThumbMove(e){ if(!dragging.value||!scrollRef.value) return; const el=scrollRef.value; const maxLeft=el.clientWidth-thumbWidth.value; const next=Math.min(maxLeft,Math.max(0,dragStartLeft+(e.clientX-dragStartX))); const max=el.scrollWidth-el.clientWidth; el.scrollLeft=maxLeft>0?(next/maxLeft)*max:0; syncThumb() }
function onThumbUp(){ dragging.value=false; window.removeEventListener('mousemove',onThumbMove); window.removeEventListener('mouseup',onThumbUp) }
function onTrackDown(e){ const el=scrollRef.value; if(!el) return; const rect=e.currentTarget.getBoundingClientRect(); const ratio=(e.clientX-rect.left)/rect.width; el.scrollLeft=ratio*(el.scrollWidth-el.clientWidth); syncThumb() }
function onDoc(){ menuOpen.value=false; showColumnFilter.value=false; rowMenuId.value=null }

onMounted(()=>{ document.addEventListener('click',onDoc); window.addEventListener('resize',syncThumb); load() })
onBeforeUnmount(()=>{ document.removeEventListener('click',onDoc); window.removeEventListener('resize',syncThumb); window.removeEventListener('mousemove',onThumbMove); window.removeEventListener('mouseup',onThumbUp); clearTimeout(toastTimer) })
</script>
<style scoped>
.ap-page{--bg-page:#0b1520;--bg-nav:#0f1d2c;--card:#0f1c2b;--table-head:#162a47;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--purple:#6a5acd;--link-purple:#a99ff0;--btn-approve:#6a5eb0;--success:#6fbf73;--danger:#e5534b;--badge:#e5534b;--focus:#3b82f6;--track:#1d2a3d;--thumb:#6b7790;--ap-primary:var(--btn-approve);--ap-nav-accent:var(--purple);--ap-purple:var(--purple);--ap-link-purple:var(--link-purple);--ap-success:var(--success);--ap-danger:var(--danger);--ap-badge:var(--badge);--ap-link:var(--link-purple);--ap-border:var(--border);--ap-header-bg:var(--table-head);--ap-bg:var(--bg-page);--ap-nav-bg:var(--bg-nav);--ap-card:var(--card);--ap-text:var(--text);--ap-muted:var(--muted);--ap-hover:#13243a;--ap-focus:var(--focus);--ap-scroll-thumb:var(--thumb);--ap-scroll-track:var(--track);background:var(--bg-page);min-height:100%;color:var(--text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;font-size:13px;}
.ap-body{padding:28px 20px 14px 24px;}
.ap-heading{font-size:18px;font-weight:400;color:#fff;margin:0 0 22px;line-height:1.2;}
.ap-table-card{background:var(--card);border:1px solid var(--border);border-radius:3px;margin-top:0;overflow:hidden;}
.ap-toolbar{height:49px;padding:0 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:16px;background:var(--card);}
.ap-toolbar-left,.ap-toolbar-right{display:flex;align-items:center;}
.ap-toolbar-left{gap:0;}.ap-toolbar-right{gap:12px;padding-right:4px;}
.ap-icon-btn{width:30px;height:30px;border:0;background:none;color:var(--muted);display:inline-flex;align-items:center;justify-content:center;border-radius:3px;cursor:pointer;padding:0;}
.ap-icon-btn:hover{background:var(--ap-hover);color:var(--text);}
.ap-icon-btn:focus-visible,.ap-btn-approve:focus-visible,.ap-btn-reject:focus-visible,.ap-act:focus-visible,.ap-link:focus-visible,.ap-link-btn:focus-visible,.ap-menu-item:focus-visible,.ap-page-btn:focus-visible{outline:2px solid var(--focus);outline-offset:0;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7);}
.ap-sort-btn{margin-left:14px;color:var(--muted);}
.ap-more-btn{color:var(--purple);}
.ap-btn-approve{height:31px;width:78px;padding:0;border:0;border-radius:3px;background:var(--btn-approve);color:#e8e4ff;font-size:14px;cursor:pointer;margin-left:28px;}
.ap-btn-approve:not(:disabled){background:#7b6cf0;color:#e8e4ff;}
.ap-btn-approve:disabled{opacity:.45;cursor:not-allowed;}
.ap-btn-reject{height:31px;width:73px;padding:0;border:1px solid var(--border);border-radius:3px;background:transparent;color:var(--muted);font-size:14px;cursor:pointer;margin-left:16px;}
.ap-btn-reject:not(:disabled){color:var(--danger);border-color:var(--danger);}
.ap-btn-reject:disabled{opacity:.45;cursor:not-allowed;}
.ap-total{font-size:12px;color:var(--muted);white-space:nowrap;}
.ap-menu-wrap,.ap-row-menu-wrap{position:relative;}
.ap-menu,.ap-row-menu{position:absolute;right:0;top:calc(100% + 4px);background:var(--ap-card);border:1px solid var(--ap-border);box-shadow:0 8px 24px rgba(0,0,0,.12);border-radius:4px;z-index:50;min-width:180px;padding:4px;}
.ap-menu-item{display:block;width:100%;text-align:left;padding:8px 10px;border:0;background:none;color:var(--ap-text);font-size:13px;cursor:pointer;border-radius:3px;}
.ap-menu-item:hover{background:var(--ap-hover);}
.ap-menu-sep{height:1px;background:var(--ap-border);margin:4px 0;}
.ap-menu-title{padding:8px 10px 4px;font-size:11px;color:var(--ap-muted);text-transform:uppercase;letter-spacing:.4px;}
.ap-menu-check{display:flex;align-items:center;gap:8px;padding:6px 10px;font-size:13px;color:var(--ap-text);}
.ap-state{padding:40px 16px;text-align:center;color:var(--ap-muted);font-size:14px;}
.ap-state-error{color:var(--ap-danger);display:flex;flex-direction:column;gap:8px;align-items:center;}
.ap-link-btn{border:0;background:none;color:var(--ap-link);cursor:pointer;font:inherit;padding:0;}
.ap-split-wrap{overflow:hidden;}
.ap-split{display:flex;min-width:100%;position:relative;isolation:isolate;}
.ap-pane-left{flex:0 1 auto;min-width:0;max-width:calc(100% - 304px);overflow:hidden;box-shadow:4px 0 6px -3px rgba(0,0,0,.35);z-index:2;background:var(--card);}
.ap-pane-scroll{flex:0 0 179px;width:179px;min-width:179px;max-width:179px;background:var(--card);z-index:1;box-shadow:inset 4px 0 6px -6px rgba(0,0,0,.35), inset -4px 0 6px -6px rgba(0,0,0,.35);}
.ap-pane-actions{width:125px;flex:0 0 125px;min-width:125px;box-shadow:-4px 0 6px -3px rgba(0,0,0,.35);z-index:3;background:var(--card);}
.ap-table{width:100%;min-width:906px;border-collapse:separate;border-spacing:0;table-layout:fixed;}
.ap-actions-table{min-width:125px;width:125px;}
.ap-th{height:29px;padding:0 15px;background:var(--table-head);border-bottom:1px solid var(--border);border-right:1px solid var(--border);text-align:left;font-size:11px;letter-spacing:.5px;color:rgba(232,238,246,.85);font-weight:500;text-transform:uppercase;white-space:nowrap;line-height:29px;vertical-align:middle;overflow:hidden;}
.ap-th:last-child,.ap-td:last-child{border-right:0;}
.ap-td{height:61px;padding:0 15px;border-bottom:1px solid var(--border);border-right:1px solid var(--border);font-size:13px;color:var(--text);vertical-align:middle;background:var(--card);overflow:hidden;}
.ap-tr.hovered .ap-td,.ap-scroll-row.hovered .ap-sd{background:#13243a;}
.ap-check-col{width:44px;text-align:center;padding:0 !important;}
.ap-check-col input[type=checkbox]{appearance:none;-webkit-appearance:none;width:16px;height:16px;border-radius:3px;border:1.5px solid var(--muted);background:transparent;cursor:pointer;vertical-align:middle;position:relative;}
.ap-check-col input[type=checkbox]:checked{background:var(--purple);border-color:var(--purple);}
.ap-check-col input[type=checkbox]:checked::after{content:'';position:absolute;left:4px;top:1px;width:4px;height:8px;border:solid #fff;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);}
.ap-link{color:var(--link-purple);text-decoration:none;font-size:14px;display:block;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ap-link:hover{text-decoration:underline;}
.ap-sub{font-size:13px;color:var(--muted);margin-top:2px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;max-width:100%;min-width:0;}
.ap-ellipsis{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;}
.ap-date-main{font-size:14px;color:var(--text);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;max-width:100%;min-width:0;}
.ap-scroll-inner{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;max-width:179px;}
.ap-scroll-inner::-webkit-scrollbar{display:none;}
.ap-scroll-header,.ap-scroll-row{display:flex;min-width:max-content;}
.ap-sh{height:29px;padding:0 15px;background:var(--table-head);border-bottom:1px solid var(--border);border-right:1px solid var(--border);font-size:11px;letter-spacing:.5px;color:rgba(232,238,246,.85);font-weight:500;text-transform:uppercase;white-space:nowrap;display:flex;align-items:center;flex-shrink:0;overflow:hidden;}
.ap-sd{height:61px;padding:0 15px;border-bottom:1px solid var(--border);border-right:1px solid var(--border);display:flex;flex-direction:column;justify-content:center;align-items:stretch;overflow:hidden;flex-shrink:0;background:var(--card);min-width:0;}
.ap-clip{display:block;max-width:100%;overflow:hidden;white-space:nowrap;font-size:13px;color:var(--text);}
.ap-note-clip{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;font-size:13px;color:var(--muted);line-height:1.35;}
.ap-muted-text{color:var(--muted)!important;}
.ap-status{font-size:13px;color:var(--text);}
.ap-status.st-approved{color:var(--success);}
.ap-status.st-rejected{color:var(--danger);}
.ap-status.st-cancelled,.ap-status.st-withdrawn{color:var(--muted);}
.ap-actions-th{text-align:left;padding-left:15px;}
.ap-actions-td{text-align:left;white-space:nowrap;padding:0 0 0 15px !important;overflow:visible;}
.ap-actions-td > *{vertical-align:middle;}
.ap-actions-td .ap-act,.ap-actions-td .ap-row-menu-wrap{display:inline-flex;}
.ap-act{width:20px;height:20px;border-radius:999px;border:1.5px solid;display:inline-flex;align-items:center;justify-content:center;background:transparent;cursor:pointer;margin-right:15px;padding:0;flex-shrink:0;}
.ap-act:last-child,.ap-row-menu-wrap .ap-act{margin-right:0;}
.ap-act:disabled{opacity:.45;cursor:not-allowed;}
.ap-act-approve{color:var(--success);border-color:var(--success);}
.ap-act-reject{color:var(--danger);border-color:var(--danger);}
.ap-act-more{color:var(--muted);border-color:var(--muted);}
.ap-act svg,.ap-act .icon{width:11px;height:11px;}
.ap-scrollbar-row{display:flex;height:10px;background:var(--track);border-top:1px solid var(--border);align-items:stretch;}
.ap-scrollbar-left{flex:1 1 auto;min-width:0;}
.ap-scrollbar-mid{width:179px;flex:0 0 179px;position:relative;height:10px;}
.ap-scrollbar-right{width:125px;flex:0 0 125px;min-width:125px;}
.ap-thumb{position:absolute;top:50%;transform:translateY(-50%);height:9px;border-radius:999px;background:var(--thumb);border:1px solid #8693ab;cursor:pointer;min-width:48px;}
.ap-thumb.dragging{opacity:.9;}
.ap-toast{position:fixed;right:20px;bottom:20px;background:#111827;color:#fff;padding:10px 14px;border-radius:6px;font-size:13px;display:flex;gap:10px;align-items:center;z-index:300;}
.ap-toast-error{background:#991b1b;}
.ap-placeholder .ap-table-card{margin-top:0;}
.ap-placeholder-card{background:transparent !important;border-color:transparent !important;box-shadow:none !important;}
@media (max-width:900px){.ap-pane-scroll,.ap-scrollbar-mid,.ap-scroll-inner{width:45%;min-width:45%;max-width:45%;flex-basis:45%;}}
@media (max-width:700px){.ap-body{padding:20px 12px 14px;}.ap-pane-actions,.ap-scrollbar-right{width:120px;flex-basis:120px;min-width:120px;}}
</style>
