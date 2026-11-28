<template>
  <div class="flex flex-col gap-3" data-testid="penalization-policy-tab">
    <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div>
        <p class="text-xs uppercase tracking-[0.24em] text-white/50 font-semibold">Attendance</p>
        <h2 class="text-xl md:text-2xl font-semibold text-white">Penalization Policy</h2>
        <p class="text-xs text-white/55 mt-1">Configure penalization rules for your organization.</p>
      </div>
      <button type="button" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5b4bb5] text-sm font-semibold text-white hover:brightness-110 transition-colors shadow-[0_4px_14px_rgba(91,75,181,0.45)]" @click="openCreate">
        <Icon name="ion:add-circle" class="w-4 h-4" />
        <span>Add Penalization Policy</span>
      </button>
    </div>



    <div class="border-t border-white/10 my-1"></div>

    <!-- General Tracking Policy -->
    <div class="flex flex-col gap-3">


      <div class="grid grid-cols-1 lg:grid-cols-[22%_minmax(0,1fr)_22%] gap-3 items-start">
        <!-- Column 1: Policy list -->
        <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
          <div class="p-3 border-b border-white/10">
            <FormInput v-model="generalSearch" placeholder="Search policies..." size="sm" color="#fff" prepend-icon="lucide:search" clearable />
          </div>
          <div class="p-2 flex flex-col gap-1">
            <button
              v-for="p in filteredGeneralPolicies"
              :key="'g-'+p.id"
              type="button"
              class="w-full text-left px-3 py-2.5 rounded-lg border-l-2 transition-colors"
              :class="selectedGeneralId===p.id ? 'bg-white/10 border-l-[#7bbcff]' : 'border-l-transparent hover:bg-white/5'"
              @click="selectedGeneralId=p.id"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-white/90 truncate">{{ p.name }}</span>
                <span v-if="p.is_default || p.id===defaultGeneralId" class="shrink-0 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200">DEFAULT</span>
              </div>
              <div class="text-[11px] text-white/45 mt-0.5">{{ p.employeeCount ?? 0 }} employees</div>
            </button>
            <div v-if="!filteredGeneralPolicies.length" class="px-3 py-4 text-xs text-white/45">No policies found.</div>
          </div>
        </div>

        <!-- Column 2: Summary / Employees -->
        <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
          <div class="px-4 pt-4 pb-3 border-b border-white/10">
            <p class="text-xs uppercase tracking-[0.24em] text-white/50 font-semibold">General Tracking Policy</p>
            <h3 class="text-lg font-semibold text-white mt-1">{{ selectedGeneralPolicy?.name || 'General Tracking Policy' }}</h3>
          </div>
          <div class="px-4 pt-3 border-b border-white/10">
            <div class="flex gap-4">
              <button type="button" class="pb-3 text-sm font-medium border-b-2 transition-colors" :class="generalTab==='summary' ? 'text-white border-[#7bbcff]' : 'text-white/55 border-transparent hover:text-white/80'" @click="generalTab='summary'">Summary</button>
              <button type="button" class="pb-3 text-sm font-medium border-b-2 transition-colors" :class="generalTab==='employees' ? 'text-white border-[#7bbcff]' : 'text-white/55 border-transparent hover:text-white/80'" @click="generalTab='employees'">Employees</button>
            </div>
          </div>
          <div class="p-4">
            <template v-if="selectedGeneralPolicy">
              <div v-if="generalTab==='summary'" class="flex flex-col gap-4">
                <div class="flex justify-end gap-2">
                  <button type="button" class="p-2 rounded-lg border border-white/15 text-white/70 hover:bg-white/10 hover:text-white transition-colors" title="View" aria-label="View" @click="viewPolicy"><Icon name="ion:eye-outline" class="w-4 h-4" /></button>
                  <button type="button" class="p-2 rounded-lg border border-white/15 text-white/70 hover:bg-white/10 hover:text-white transition-colors" title="Edit" aria-label="Edit" @click="editPolicy"><Icon name="ion:create-outline" class="w-4 h-4" /></button>
                  <button type="button" class="p-2 rounded-lg border border-red-400/30 text-red-300 hover:bg-red-500/10 transition-colors" title="Delete" aria-label="Delete" @click="deletePolicy"><Icon name="ion:trash-outline" class="w-4 h-4" /></button>
                </div>

                <div class="divide-y divide-white/10 text-sm">
                  <div v-for="id in selectedGeneralPolicy.reasons || []" :key="id" class="py-4 first:pt-0 last:pb-0">
                    <div class="font-semibold text-white/90 mb-1">{{ reasonTitle(id) }}</div>
                    <template v-if="id==='NO_ATTENDANCE'">
                      <div class="text-[11px] uppercase tracking-wider text-white/45 mb-1">Penalization</div>
                      <div class="text-white/75">{{ selectedGeneralPolicy.rules?.NO_ATTENDANCE?.enabled ? `${selectedGeneralPolicy.rules.NO_ATTENDANCE.deductDays ?? 1} day leave for every no attendance day.` : 'No penalization for no attendance' }}</div>
                    </template>
                    <template v-else-if="id==='WORK_HOURS_SHORTAGE'">
                      <div class="text-[11px] uppercase tracking-wider text-white/45 mb-1">Deduction Basis</div>
                      <div class="text-white/75 mb-2">{{ (selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.hoursType||'GROSS')==='EFFECTIVE'?'Effective':'Gross' }} Hours/{{ ({DAY:'Day',WEEK:'Week',MONTH:'Month'})[selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.cycle||'DAY'] }}</div>
                      <div class="text-[11px] uppercase tracking-wider text-white/45 mb-1">Penalization</div>
                      <div v-if="selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.enabled !== false" class="space-y-1">
                        <div v-for="(s,i) in (selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.slabs||[])" :key="i" class="text-white/75">{{ s.deductDays }} day leave if average {{ (selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.hoursType||'GROSS')==='EFFECTIVE'?'Effective':'Gross' }} hours is less than {{ s.lessThanPercent }} % per {{ ({DAY:'Day',WEEK:'Week',MONTH:'Month'})[selectedGeneralPolicy.rules?.WORK_HOURS_SHORTAGE?.cycle||'DAY'] }}</div>
                      </div>
                      <div v-else class="text-white/75">No penalization for work hours shortage</div>
                    </template>
                    <template v-else>
                      <div class="text-white/75">{{ selectedGeneralPolicy.rules?.[id]?.enabled ? 'Penalization configured' : `No penalization for ${reasonTitle(id).toLowerCase()}` }}</div>
                    </template>
                  </div>
                </div>
              </div>
              <div v-else class="flex flex-col gap-3">
                <div class="max-w-xs">
                  <FormInput v-model="employeeSearch" placeholder="Search employees..." size="sm" color="#fff" prepend-icon="lucide:search" clearable />
                </div>
                <div class="rounded-lg border border-white/10 overflow-hidden">
                  <div class="overflow-x-auto">
                    <table class="w-full text-sm min-w-[860px]">
                      <thead>
                        <tr class="bg-white/5 border-b border-white/10 text-[11px] uppercase tracking-wider text-white/55">
                          <th class="px-3 py-2.5 text-left font-medium">Employee Name</th>
                          <th class="px-3 py-2.5 text-left font-medium">Employee Number</th>
                          <th class="px-3 py-2.5 text-left font-medium">Job Title</th>
                          <th class="px-3 py-2.5 text-left font-medium">Reporting To</th>
                          <th class="px-3 py-2.5 text-left font-medium">Department</th>
                          <th class="px-3 py-2.5 text-left font-medium">Location</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="emp in filteredPolicyEmployees" :key="emp.id" class="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td class="px-3 py-2.5 text-white/85">{{ emp.name }}</td>
                          <td class="px-3 py-2.5 text-white/70">{{ emp.employeeNumber || '—' }}</td>
                          <td class="px-3 py-2.5 text-white/70">{{ emp.jobTitle || '—' }}</td>
                          <td class="px-3 py-2.5 text-white/70">{{ emp.reportingTo || '—' }}</td>
                          <td class="px-3 py-2.5 text-white/70">{{ emp.department || '—' }}</td>
                          <td class="px-3 py-2.5 text-white/70">{{ emp.location || '—' }}</td>
                        </tr>
                        <tr v-if="loadingEmployees">
                          <td colspan="6" class="px-3 py-8 text-center text-white/50">Loading employees...</td>
                        </tr>
                        <tr v-else-if="!filteredPolicyEmployees.length">
                          <td colspan="6" class="px-3 py-8 text-center text-white/50">No employees found.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </template>
            <div v-else class="text-sm text-white/50 py-8 text-center">Select a policy to view details.</div>
          </div>
        </div>

        <!-- Column 3: Info -->
        <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl p-4">
          <div class="text-sm font-medium text-white/85 mb-2">Policy Allocation</div>
          <p class="text-xs text-white/55 leading-relaxed">Assign this policy to employees or groups from the allocation settings.</p>
        </div>
      </div>
    </div>

    <PenalizationReasonModal
      v-model="showReasonModal"
      :initial-selected="draft.reasons"
      :disabled-ids="disabledReasonIds"
      @continue="onReasonsContinue"
    />

    <PenalizationPolicyView v-model="showPolicyView" :policy-id="viewPolicyId" :policy="selectedGeneralPolicy" :start-in-edit="viewStartEdit" @saved="onPolicySaved" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { PENALIZATION_REASONS } from '~/constants/penalization'
import PenalizationReasonModal from './PenalizationReasonModal.vue'
import PenalizationPolicyView from './PenalizationPolicyView.vue'
import { useEmployeesStore } from '~/stores/organization/employee.store'
import { useAuthStore } from '~/stores/shared/auth.store'

const showReasonModal = ref(false)
const policies = ref([])
const draft = ref({ id: null, name: 'Penalization Policy', reasons: [], rules: {}, effectiveFrom: new Date().toISOString().slice(0,10), deductionMode:'LOSS_OF_PAY', bufferDays:3, status:'Active' })
const selectedGeneralId = ref(null)
const generalTab = ref('summary')
const generalSearch = ref('')
const employeeSearch = ref('')
const showPolicyView = ref(false)
const viewPolicyId = ref('')
const viewStartEdit = ref(false)
const employeesStore = useEmployeesStore()
const auth = useAuthStore()
const loadingEmployees = ref(false)

const reasonTitle = (id) => PENALIZATION_REASONS.find(r => r.id === id)?.title || id
const defaultNA = () => ({ enabled:true, deductDays:1, workingLessThan:{enabled:false,value:0,hoursType:'EFFECTIVE'}, adjoiningHoliday:{enabled:false,condition:'SANDWICHED',exceedDays:0}, adjoiningWeekOff:{enabled:false,condition:'SANDWICHED',exceedDays:0} })
const defaultWH = () => ({ enabled:true, hoursType:'GROSS', cycle:'DAY', slabs:[{lessThanPercent:98,deductDays:0.5},{lessThanPercent:55.5,deductDays:1}], additional:{ignoreOutsideShift:false,penaliseMissingLogs:true} })
const defaultRulesFor = (reasons=[]) => {
  const rules = {}
  reasons.forEach(id => {
    if (id==='NO_ATTENDANCE') rules.NO_ATTENDANCE = defaultNA()
    else if (id==='WORK_HOURS_SHORTAGE') rules.WORK_HOURS_SHORTAGE = defaultWH()
    else rules[id] = { enabled:true }
  })
  return rules
}
const disabledReasonIds = computed(() => [])
const generalPolicies = computed(() => {
  const seed = {
    id:'default-general-tracking', name:'General Tracking Policy', status:'Active', is_default:true, employeeCount:0,
    effectiveFrom:'2025-11-12', deductionMode:'LOSS_OF_PAY', bufferDays:3,
    reasons:['NO_ATTENDANCE','LATE_ARRIVAL','EARLY_LEAVING','WORK_HOURS_SHORTAGE','MISSING_ATTENDANCE_LOGS'],
    rules: {
      NO_ATTENDANCE: defaultNA(),
      LATE_ARRIVAL: { enabled:false },
      EARLY_LEAVING: { enabled:false },
      WORK_HOURS_SHORTAGE: defaultWH(),
      MISSING_ATTENDANCE_LOGS: { enabled:false },
    },
    employees:[]
  }
  const list = policies.value.length ? policies.value : [seed]
  return list.map((p, i) => ({ ...seed, ...p, is_default: p.is_default ?? i === 0, employeeCount: p.employeeCount ?? p.employees?.length ?? 0, reasons: p.reasons?.length ? p.reasons : seed.reasons, rules: { ...seed.rules, ...(p.rules||{}) } }))
})
const defaultGeneralId = computed(() => generalPolicies.value.find(p => p.is_default)?.id || generalPolicies.value[0]?.id)
const filteredGeneralPolicies = computed(() => {
  const q = generalSearch.value.trim().toLowerCase()
  if (!q) return generalPolicies.value
  return generalPolicies.value.filter(p => (p.name || '').toLowerCase().includes(q))
})
const selectedGeneralPolicy = computed(() => generalPolicies.value.find(p => p.id === selectedGeneralId.value) || generalPolicies.value[0] || null)
const normalizeEmployee = (e) => {
  const name = [e.first_name, e.last_name].filter(Boolean).join(' ').trim() || e.display_name || e.name || '—'
  const dept = e.employee_department?.[0]?.department?.name || e.department?.name || e.department_name || e.department || '—'
  const reporting = e.employee_department?.[0]?.reporting_to ? [e.employee_department[0].reporting_to.first_name, e.employee_department[0].reporting_to.last_name].filter(Boolean).join(' ').trim() : (e.reporting_to_name || e.reportingTo || '—')
  const location = e.location?.name || e.location_name || e.location || e.branch?.name || e.branch_name || '—'
  return {
    id: e.id || e._id || e.employee_id,
    name,
    employeeNumber: e.employee_code || e.employeeNumber || e.code || '—',
    jobTitle: e.employee_designation?.name || e.designation?.name || e.job_title || e.jobTitle || '—',
    reportingTo: reporting || '—',
    department: dept || '—',
    location: location || '—',
  }
}
const policyEmployees = computed(() => {
  const assigned = selectedGeneralPolicy.value?.employees
  if (Array.isArray(assigned) && assigned.length) return assigned.map(normalizeEmployee)
  // default: show all org employees until explicit assignment backend exists
  if (selectedGeneralPolicy.value?.is_default) return (employeesStore.employees || []).map(normalizeEmployee)
  return []
})
const filteredPolicyEmployees = computed(() => {
  const q = employeeSearch.value.trim().toLowerCase()
  if (!q) return policyEmployees.value
  return policyEmployees.value.filter(e => [e.name, e.employeeNumber, e.jobTitle, e.reportingTo, e.department, e.location].filter(Boolean).join(' ').toLowerCase().includes(q))
})

function openCreate() {
  draft.value = { id:null, name:'New Penalization Policy', reasons:[], rules:{}, effectiveFrom:new Date().toISOString().slice(0,10), deductionMode:'LOSS_OF_PAY', bufferDays:3, status:'Active', employees:[], employeeCount:0 }
  showReasonModal.value = true
}
function onReasonsContinue(selectedIds) {
  draft.value.reasons = selectedIds
  draft.value.rules = { ...defaultRulesFor(selectedIds), ...(draft.value.rules||{}) }
  const p = { ...draft.value }
  policies.value.unshift(p)
  selectedGeneralId.value = p.id || (p.id = `pp_${Date.now()}`)
  selectedGeneralId.value = p.id
  viewPolicyId.value = p.id
  viewStartEdit.value = true
  showReasonModal.value = false
  showPolicyView.value = true
}
function viewPolicy() {
  const p = selectedGeneralPolicy.value; if (!p) return
  viewPolicyId.value = p.id; viewStartEdit.value = false; showPolicyView.value = true
}
function editPolicy() {
  const p = selectedGeneralPolicy.value; if (!p) return
  viewPolicyId.value = p.id; viewStartEdit.value = true; showPolicyView.value = true
}
function onPolicySaved(saved) {
  const i = policies.value.findIndex(p => p.id === saved.id)
  const normalized = { ...saved, employeeCount: saved.employeeCount ?? saved.employees?.length ?? 0 }
  if (i === -1) policies.value.unshift(normalized)
  else policies.value[i] = { ...policies.value[i], ...normalized }
  selectedGeneralId.value = normalized.id
}
function deletePolicy() {
  const p = selectedGeneralPolicy.value
  if (!p || p.is_default || p.id === defaultGeneralId.value) return
  if (!window.confirm(`Delete "${p.name}"?`)) return
  policies.value = policies.value.filter(x => x.id !== p.id)
  selectedGeneralId.value = policies.value[0]?.id || null
}
// save handled in PenalizationPolicyView edit mode
async function loadEmployees() {
  if (!auth.organization) return
  loadingEmployees.value = true
  try {
    employeesStore.organization_id = auth.organization
    employeesStore.page = 1
    employeesStore.limit = 100
    await employeesStore.fetchEmployees()
  } finally { loadingEmployees.value = false }
}
onMounted(loadEmployees)
watch(() => auth.organization, (v) => { if (v) loadEmployees() })
watch(policyEmployees, (list) => {
  const p = selectedGeneralPolicy.value
  if (p && p.is_default) p.employeeCount = list.length
}, { immediate: true })
</script>
