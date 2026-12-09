<template>
  <div class="flex flex-col gap-3" data-testid="penalization-policy-tab">
    <div class="flex items-center justify-between gap-3">
      <p class="text-xs text-white/50">Configure penalization rules for your organization.</p>
      <UiButton color="#4aff7a" text="Add Penalization Policy" prepend-icon="ion:add-circle" size="sm" @click="openCreate" />
    </div>

    <!-- Policy list -->
    <div class="flex flex-col gap-3">
      <div class="grid grid-cols-1 lg:grid-cols-[22%_minmax(0,1fr)_22%] gap-3 items-start">
        <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl overflow-hidden">
          <div class="p-3 border-b border-white/10">
            <FormInput v-model="generalSearch" placeholder="Search policies..." size="sm" color="#fff" prepend-icon="lucide:search" clearable />
          </div>
          <div class="p-2 flex flex-col gap-1">
            <button
              v-for="p in filteredGeneralPolicies"
              :key="p.id"
              type="button"
              class="w-full text-left px-3 py-2.5 rounded-lg border-l-2 transition-colors"
              :class="selectedGeneralId===p.id ? 'bg-white/10 border-l-emerald-400' : 'border-l-transparent hover:bg-white/5'"
              @click="selectedGeneralId=p.id"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-white/90 truncate">{{ p.name }}</span>
                <span v-if="p.is_default" class="shrink-0 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200">DEFAULT</span>
              </div>
              <div class="text-[11px] text-white/45 mt-0.5">{{ p.employeeCount ?? 0 }} employees</div>
            </button>
            <div v-if="!filteredGeneralPolicies.length" class="px-3 py-4 text-xs text-white/45">No policies found. Create a penalization policy.</div>
          </div>
        </div>

        <!-- Column 2: Summary / Employees -->
        <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl overflow-hidden">
          <div class="px-4 pt-4 pb-3 border-b border-white/10">
            <p class="text-xs uppercase tracking-[0.24em] text-white/50 font-semibold">Penalization Policy</p>
            <h3 class="text-lg font-semibold text-white mt-1">{{ selectedGeneralPolicy?.name || 'Select a policy' }}</h3>
          </div>
          <div class="px-4 pt-3 border-b border-white/10">
            <div class="flex gap-4">
              <button type="button" class="pb-3 text-sm font-medium border-b-2 transition-colors" :class="generalTab==='summary' ? 'text-white border-emerald-400' : 'text-white/55 border-transparent hover:text-white/80'" @click="generalTab='summary'">Summary</button>
              <button type="button" class="pb-3 text-sm font-medium border-b-2 transition-colors" :class="generalTab==='employees' ? 'text-white border-emerald-400' : 'text-white/55 border-transparent hover:text-white/80'" @click="generalTab='employees'">Employees</button>
            </div>
          </div>
          <div class="p-4">
            <template v-if="selectedGeneralPolicy">
              <div v-if="generalTab==='summary'" class="flex flex-col gap-4">
                <div class="flex justify-end">
                  <div class="relative" @click.stop>
                    <button type="button"
                      class="p-1.5 rounded-lg transition-colors"
                      :class="actionMenuOpen ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'"
                      title="Actions" aria-label="Actions"
                      @click="actionMenuOpen = !actionMenuOpen">
                      <Icon name="ion:ellipsis-vertical" class="w-4 h-4" />
                    </button>
                    <div v-if="actionMenuOpen"
                      class="absolute right-0 top-full mt-1 w-40 rounded-lg bg-[#1a1d27] border border-white/15 shadow-xl z-50 py-1">
                      <button type="button"
                        class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                        @click="viewPolicy">
                        <Icon name="ion:eye-outline" class="w-3.5 h-3.5" />
                        View
                      </button>
                      <button type="button"
                        class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                        @click="editPolicy">
                        <Icon name="ion:create-outline" class="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button type="button"
                        class="w-full text-left px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-2"
                        @click="deletePolicy">
                        <Icon name="ion:trash" class="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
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
        <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl p-4">
          <div class="text-sm font-medium text-white/85 mb-2">Policy Allocation</div>
          <p class="text-xs text-white/55 leading-relaxed">Assign this policy to employees or groups from the allocation settings.</p>
        </div>
      </div>
    </div>

    <PenalizationReasonModal
      v-model="showReasonModal"
      v-model:policy-name="draft.name"
      :initial-selected="draft.reasons"
      :disabled-ids="disabledReasonIds"
      :submitting="creatingPolicy"
      @continue="onReasonsContinue"
    />

    <PenalizationPolicyView v-model="showPolicyView" :policy-id="viewPolicyId" :policy="viewPolicyOverride || selectedGeneralPolicy" :start-in-edit="viewStartEdit" @saved="onPolicySaved" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { PENALIZATION_REASONS } from '~/constants/penalization'
import PenalizationReasonModal from './PenalizationReasonModal.vue'
import PenalizationPolicyView from './PenalizationPolicyView.vue'
import { useEmployeesStore } from '~/stores/organization/employee.store'
import { useAuthStore } from '~/stores/shared/auth.store'
import { usePenalizationPolicyStore } from '~/stores/organization/penalizationPolicy.store'

const showReasonModal = ref(false)
const actionMenuOpen = ref(false)
const draft = ref({ id: null, name: 'Penalization Policy', reasons: [], rules: {}, effectiveFrom: new Date().toISOString().slice(0,10), deductionMode:'LOSS_OF_PAY', bufferDays:3, status:'Active' })
const selectedGeneralId = ref(null)
const generalTab = ref('summary')
const generalSearch = ref('')
const employeeSearch = ref('')
const showPolicyView = ref(false)
const viewPolicyId = ref('')
const viewPolicyOverride = ref(null)
const viewStartEdit = ref(false)
const employeesStore = useEmployeesStore()
const policyStore = usePenalizationPolicyStore()
const auth = useAuthStore()
const toast = useToast()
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
  const seen = new Set()
  return (policyStore.policies || [])
    .filter(p => p && p.id && !seen.has(p.id) && seen.add(p.id))
    .map((p) => ({
      ...p,
      status: p.status || 'ACTIVE',
      is_default: !!p.is_default,
      employeeCount: p.employeeCount ?? p.employees?.length ?? 0,
      reasons: Array.isArray(p.reasons) ? p.reasons : [],
      rules: p.rules && typeof p.rules === 'object' ? p.rules : {},
    }))
})
const defaultGeneralId = computed(() => generalPolicies.value.find(p => p.is_default)?.id || generalPolicies.value[0]?.id)
const filteredGeneralPolicies = computed(() => {
  const q = generalSearch.value.trim().toLowerCase()
  if (!q) return generalPolicies.value
  return generalPolicies.value.filter(p => (p.name || '').toLowerCase().includes(q))
})
const selectedGeneralPolicy = computed(() => generalPolicies.value.find(p => p.id === selectedGeneralId.value) || generalPolicies.value[0] || null)
const normalizeEmployee = (e) => {
  const name = [e.first_name, e.last_name].filter(Boolean).join(' ').trim() || e.display_name || e.full_name || e.name || '—'
  const dept = e.department_name || e.departments?.[0]?.department?.name || e.employee_department?.[0]?.department?.name || e.department?.name || '—'
  const reporting = e.reporting_manager?.full_name
    || (e.employee_department?.[0]?.reporting_to ? [e.employee_department[0].reporting_to.first_name, e.employee_department[0].reporting_to.last_name].filter(Boolean).join(' ').trim() : '')
    || e.reporting_to_name || e.reportingTo || '—'
  const location = e.location?.name || e.location_name || e.location || e.branch?.name || e.branch_name || '—'
  return {
    id: e.id || e._id || e.employee_id,
    name,
    employeeNumber: e.employee_code || e.employeeNumber || e.code || '—',
    jobTitle: e.employee_designation?.name || e.designation?.name || (typeof e.designation === 'string' ? e.designation : '') || e.job_title || e.jobTitle || '—',
    reportingTo: reporting || '—',
    department: dept || '—',
    location: location || '—',
  }
}
const policyEmployeesData = ref([])
const policyEmployees = computed(() => policyEmployeesData.value)
const filteredPolicyEmployees = computed(() => {
  const q = employeeSearch.value.trim().toLowerCase()
  if (!q) return policyEmployees.value
  return policyEmployees.value.filter(e => [e.name, e.employeeNumber, e.jobTitle, e.reportingTo, e.department, e.location].filter(Boolean).join(' ').toLowerCase().includes(q))
})

async function loadPolicyEmployees() {
  const p = selectedGeneralPolicy.value
  if (!p?.id) { policyEmployeesData.value = []; return }
  loadingEmployees.value = true
  try {
    const { $api } = useNuxtApp()
    const params = { page: 1, limit: 200 }
    if (!p.is_default) params.policy_id = p.id
    const { data } = await $api.get('/penalization-policies/assignments', { params })
    let rows = data?.rows || []
    if (p.is_default) rows = rows.filter(r => !r.policy_id) // default applies to employees without explicit assignment
    policyEmployeesData.value = rows.map(r => normalizeEmployee({
      id: r.employee_id, employee_id: r.employee_id, first_name: r.employee_name, display_name: r.employee_name, full_name: r.employee_name,
      employee_code: r.employee_number, designation: { name: r.designation || r.job_title || '' }, job_title: r.job_title || r.designation, reporting_to_name: r.reporting_to, department_name: r.department, location_name: r.location,
    }))
    if (p) p.employeeCount = Number(p.is_default ? policyEmployeesData.value.length : (data?.total ?? policyEmployeesData.value.length))
  } catch (e) {
    console.error('[penalization-policy] loadPolicyEmployees', e)
    policyEmployeesData.value = []
  } finally { loadingEmployees.value = false }
}

function openCreate() {
  draft.value = { id:null, name:'', reasons:[], rules:{}, effectiveFrom:new Date().toISOString().slice(0,10), deductionMode:'LOSS_OF_PAY', bufferDays:3, status:'DRAFT', employees:[], employeeCount:0 }
  showReasonModal.value = true
}
const creatingPolicy = ref(false)
const pendingCreatedId = ref('')
async function onReasonsContinue(selectedIds) {
  if (creatingPolicy.value) return
  creatingPolicy.value = true
  try {
    const payload = {
      name: draft.value.name || 'New Penalization Policy',
      description: draft.value.description || '',
      status: 'ACTIVE',
      is_default: false,
      effective_from: draft.value.effectiveFrom || '',
      deduction_mode: draft.value.deductionMode || 'LOSS_OF_PAY',
      buffer_days: Number(draft.value.bufferDays || 0),
      reasons: selectedIds,
      rules: { ...defaultRulesFor(selectedIds), ...(draft.value.rules||{}) },
      is_active: true,
    }
    const created = await policyStore.savePolicy(payload)
    if (!created?.id) {
      toast?.error?.({ title:'Error', message:'The policy was not created. Please try again.', timeout:3000 })
      return
    }
    await loadPolicies()
    selectedGeneralId.value = created.id
    viewPolicyId.value = created.id
    viewPolicyOverride.value = created
    viewStartEdit.value = true
    pendingCreatedId.value = created.id
    showReasonModal.value = false
    showPolicyView.value = true
    toast?.success?.({ title:'Penalization policy created', timeout:3000 })
  } catch (e) {
    toast?.error?.({ title:'Error', message: e?.response?.data?.error || e?.message || 'Failed to create policy', timeout:3000 })
  } finally { creatingPolicy.value = false }
}
function viewPolicy() {
  actionMenuOpen.value = false
  const p = selectedGeneralPolicy.value; if (!p) return
  viewPolicyOverride.value = null
  viewPolicyId.value = p.id; viewStartEdit.value = false; showPolicyView.value = true
}
function editPolicy() {
  actionMenuOpen.value = false
  const p = selectedGeneralPolicy.value; if (!p) return
  viewPolicyOverride.value = null
  viewPolicyId.value = p.id; viewStartEdit.value = true; showPolicyView.value = true
}
async function onPolicySaved(saved) {
  if (saved?.id && pendingCreatedId.value === saved.id) pendingCreatedId.value = ''
  viewPolicyOverride.value = null
  await loadPolicies()
  if (saved?.id) selectedGeneralId.value = saved.id
}
watch(showPolicyView, async (open) => {
  if (open) return
  viewPolicyOverride.value = null
  if (!pendingCreatedId.value) return
  const id = pendingCreatedId.value
  pendingCreatedId.value = ''
  try {
    await policyStore.archivePolicy(id)
    await loadPolicies()
    selectedGeneralId.value = generalPolicies.value[0]?.id || null
  } catch (e) {
    console.error('[penalization-policy] cleanup unsaved draft', e)
  }
})
async function deletePolicy() {
  actionMenuOpen.value = false
  const p = selectedGeneralPolicy.value
  if (!p || p.is_default || p.id === defaultGeneralId.value) return
  if (!window.confirm(`Delete "${p.name}"?`)) return
  try {
    await policyStore.archivePolicy(p.id)
    await loadPolicies()
    selectedGeneralId.value = generalPolicies.value[0]?.id || null
    toast?.success?.({ title:'Policy archived', timeout:3000 })
  } catch (e) {
    toast?.error?.({ title:'Error', message: e?.response?.data?.error || e?.message || 'Failed to archive policy', timeout:3000 })
  }
}
// save handled in PenalizationPolicyView edit mode
async function loadPolicies() {
  try { await policyStore.fetchPolicies() }
  catch (e) { console.error('[penalization-policy] loadPolicies', e) }
}
const closeActionMenu = () => { actionMenuOpen.value = false }
onMounted(async () => {
  document.addEventListener('click', closeActionMenu)
  await loadPolicies()
  if (!selectedGeneralId.value) selectedGeneralId.value = generalPolicies.value[0]?.id || null
  await loadPolicyEmployees()
})
onBeforeUnmount(() => document.removeEventListener('click', closeActionMenu))
watch(() => auth.organization, async (v) => { if (v) { await loadPolicies(); await loadPolicyEmployees() } })
watch(generalPolicies, (list) => {
  if (!list.length) { selectedGeneralId.value = null; return }
  if (!list.some(p => p.id === selectedGeneralId.value)) selectedGeneralId.value = list[0].id
}, { immediate: true })
watch(selectedGeneralId, () => { loadPolicyEmployees() })
watch(generalTab, (t) => { if (t === 'employees') loadPolicyEmployees() })
</script>
