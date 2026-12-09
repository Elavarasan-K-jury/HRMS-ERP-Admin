<template>
  <div class="flex flex-col gap-3" data-testid="penalization-allocation-root">
    <div>
      <p class="text-xs text-white/50">Assign penalization policies to employees across the organization.</p>
    </div>

    <!-- Filter + toolbar card -->
    <div class="rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl overflow-hidden">
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 border-b border-white/10">
        <div class="min-w-0 min-h-[49px] border-b md:border-b-0 md:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.businessUnit" :options="businessUnitOptions" placeholder="Business Unit" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-w-0 min-h-[49px] border-b md:border-b-0 xl:border-r border-white/10 px-3 flex items-center relative" ref="deptFilterRef">
          <button type="button" class="w-full h-9 px-3 rounded-lg border border-white/15 bg-white/10 text-sm text-white/85 flex items-center justify-between" @click="deptOpen=!deptOpen">
            <span class="truncate">{{ selectedDepartmentCount ? `${selectedDepartmentCount} selected` : 'Department' }}</span>
            <Icon :name="deptOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4 text-white/60" />
          </button>
          <div v-if="deptOpen" class="absolute left-0 top-full mt-1 w-[320px] max-h-[320px] overflow-y-auto rounded-lg border border-white/15 bg-[rgba(20,20,30,0.95)] backdrop-blur-xl shadow-xl z-40 p-2">
            <div v-for="dept in departmentTree" :key="dept.name" class="mb-1">
              <div class="flex items-center gap-2 px-2 py-2 rounded hover:bg-white/5">
                <input type="checkbox" class="h-4 w-4 accent-[#4aff7a]" :checked="isDeptSelected(dept.name, dept.subs)" @change="toggleDeptSelect(dept.name, dept.subs)" />
                <button type="button" class="flex-1 text-left text-sm text-white/85" @click="dept.subs.length ? toggleDept(dept.name) : toggleDeptSelect(dept.name, [])">{{ dept.name }}</button>
                <button v-if="dept.subs.length" type="button" class="text-white/55" @click="toggleDept(dept.name)"><Icon :name="expandedDepts.includes(dept.name) ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4" /></button>
              </div>
              <div v-if="dept.subs.length && expandedDepts.includes(dept.name)" class="pl-8 pr-2 pb-1 space-y-1">
                <label v-for="sub in dept.subs" :key="dept.name+'-'+sub" class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm text-white/75 cursor-pointer">
                  <input type="checkbox" class="h-4 w-4 accent-[#4aff7a]" :checked="filters.department.includes(`${dept.name} / ${sub}`)" @change="toggleSubDept(dept.name, sub)" />
                  <span>{{ sub }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
        <div class="min-w-0 min-h-[49px] border-b xl:border-b-0 md:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.location" :options="locationOptions" placeholder="Location" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-w-0 min-h-[49px] border-b xl:border-b-0 xl:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.policyId" :options="policyFilterOptions" placeholder="Penalisation Policy" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-w-0 min-h-[49px] px-3 flex items-center">
          <FormInput v-model="search" placeholder="Search" size="sm" color="#fff" prepend-icon="lucide:search" clearable />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div class="flex items-center gap-2">
          <button type="button" class="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10" aria-label="Sort" @click="toggleSortMenu">
            <Icon name="lucide:arrow-down-up" class="w-5 h-5" />
          </button>
          <button type="button"
            class="h-[34px] px-4 rounded border text-sm transition-colors"
            :class="selectedIds.length ? 'border-emerald-400/60 text-emerald-300 hover:bg-white/5' : 'border-white/20 text-white/40 cursor-not-allowed'"
            :disabled="!selectedIds.length"
            :aria-disabled="!selectedIds.length"
            @click="openBulkUpdate">
            Update Penalization Policy
          </button>
          <div v-if="showSortMenu" class="absolute z-30 mt-24 w-56 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.9)] backdrop-blur-xl p-2 shadow-xl">
            <button v-for="opt in sortOptions" :key="opt.key" type="button" class="w-full text-left px-3 py-2 rounded text-sm text-white/80 hover:bg-white/10" @click="setSort(opt.key)">{{ opt.label }}</button>
          </div>
        </div>
        <div class="text-xs text-white/55">Total: {{ filteredRows.length }}</div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[1100px] text-sm border-separate border-spacing-0">
          <thead>
            <tr class="bg-white/5 text-[11px] uppercase tracking-wider text-white/70">
              <th class="px-4 py-2.5 text-left w-12 border-b border-white/10">
                <input type="checkbox" class="h-4 w-4 accent-[#4aff7a]" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" aria-label="Select all employees on this page" @change="toggleAllOnPage" />
              </th>
              <th v-for="col in columns" :key="col.key" class="px-4 py-2.5 text-left font-medium border-b border-white/10">{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pagedRows" :key="row.employeeId" class="hover:bg-white/5 transition-colors">
              <td class="px-4 py-3 border-b border-white/10">
                <input type="checkbox" class="h-4 w-4 accent-[#4aff7a]" :checked="selectedIds.includes(row.employeeId)" :aria-label="`Select ${row.name}`" @change="toggleRow(row.employeeId)" />
              </td>
              <td class="px-4 py-3 border-b border-white/10 min-w-[220px]">
                <button type="button" class="text-left max-w-full" @click="openEmployee(row)">
                  <div class="text-emerald-300 truncate" :title="row.name">{{ row.name }}</div>
                  <div class="text-[13px] text-white/50 truncate" :title="row.designation">{{ row.designation || '—' }}</div>
                </button>
              </td>
              <td class="px-4 py-3 border-b border-white/10 text-white/85">{{ row.employeeNumber || '—' }}</td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80"><div class="truncate max-w-[160px]" :title="row.department">{{ row.department || '—' }}</div></td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80"><div class="truncate max-w-[160px]" :title="row.location">{{ row.location || '—' }}</div></td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80"><div class="truncate max-w-[160px]" :title="row.businessUnit">{{ row.businessUnit || '—' }}</div></td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80">{{ row.reportingManager || '—' }}</td>
              <td class="px-4 py-3 border-b border-white/10">
                <button type="button" class="text-emerald-300 hover:underline truncate max-w-[170px] text-left" :title="row.policyName" @click="openPolicy(row)">{{ row.policyName || '—' }}</button>
              </td>
              <td class="px-4 py-3 border-b border-white/10">
                <button type="button" class="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10" :aria-label="`Change penalization policy for ${row.name}`" @click="openSingleUpdate(row)">
                  <Icon name="lucide:pencil" class="w-4 h-4" />
                </button>
              </td>
            </tr>
            <tr v-if="!loading && !pagedRows.length">
              <td colspan="9" class="px-4 py-10 text-center text-white/50">No employees found for the selected filters.</td>
            </tr>
            <tr v-if="loading">
              <td colspan="9" class="px-4 py-10 text-center text-white/50">Loading...</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3 px-4 py-3 text-xs text-white/60">
        <span>{{ rangeStart }} to {{ rangeEnd }} of {{ filteredRows.length }}</span>
        <div class="flex items-center gap-1">
          <button class="px-2 py-1 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page===1" @click="page=1">«</button>
          <button class="px-2 py-1 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page===1" @click="page--">‹</button>
          <span class="px-2">Page {{ page }} of {{ totalPages }}</span>
          <button class="px-2 py-1 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page===totalPages" @click="page++">›</button>
          <button class="px-2 py-1 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page===totalPages" @click="page=totalPages">»</button>
        </div>
        <select v-model.number="pageSize" class="rounded border border-white/15 bg-white/10 px-2 py-1 text-white/80 [color-scheme:dark]">
          <option :value="10">10</option><option :value="25">25</option><option :value="50">50</option>
        </select>
      </div>
    </div>

    <UiModal v-model="showUpdateModal" title="Update penalization policy" size="sm">
      <div class="space-y-4">
        <div>
          <label class="block text-xs text-white/60 mb-1">Penalization policy *</label>
          <FormSelect v-model="updateForm.policyId" :options="policyOptions" placeholder="Select policy" color="#fff" size="sm" />
        </div>
        <div>
          <label class="block text-xs text-white/60 mb-1">Effective from</label>
          <input v-model="updateForm.effectiveFrom" type="date" class="w-full h-10 rounded-lg border border-white/15 bg-white/10 px-3 text-sm text-white [color-scheme:dark]" />
        </div>
        <div>
          <label class="block text-xs text-white/60 mb-1">Effective upto</label>
          <input v-model="updateForm.effectiveUpto" type="date" :disabled="updateForm.noEndDate" class="w-full h-10 rounded-lg border border-white/15 bg-white/10 px-3 text-sm text-white [color-scheme:dark] disabled:opacity-50" />
        </div>
        <label class="flex items-center gap-2 text-sm text-white/75 cursor-pointer">
          <input v-model="updateForm.noEndDate" type="checkbox" class="h-4 w-4 accent-[#4aff7a]" @change="onNoEndDateChange" />
          <span>No end date yet</span>
        </label>
        <p v-if="updateError" class="text-xs text-red-400">{{ updateError }}</p>
      </div>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="showUpdateModal=false" />
        <UiButton color="#4aff7a" text="Update" size="sm" :loading="updating" @click="submitUpdate" />
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useEmployeesStore } from '~/stores/organization/employee.store'
import { useDepartmentStore } from '~/stores/organization/department.store'
import { useAuthStore } from '~/stores/shared/auth.store'
import { usePenalizationPolicyStore } from '~/stores/organization/penalizationPolicy.store'
import { useLocationStore } from '~/stores/organization/location.store'

const auth = useAuthStore()
const route = useRoute()
const employeesStore = useEmployeesStore()
const departmentStore = useDepartmentStore()
const policyStore = usePenalizationPolicyStore()
const locationStore = useLocationStore()
const toast = useToast()

const organizationId = computed(() => auth.organization || route.params.organization || '')
const loading = ref(false)
const rows = ref([])
const search = ref('')
const debouncedSearch = ref('')
const page = ref(1)
const pageSize = ref(10)
const selectedIds = ref([])
const showSortMenu = ref(false)
const sortKey = ref('name')
const sortDir = ref('asc')
const filters = ref({ businessUnit: [], department: [], location: [], policyId: [] })
const showUpdateModal = ref(false)
const updating = ref(false)
const updateError = ref('')
const updateTargetIds = ref([])
const updateForm = ref({ policyId: '', effectiveFrom: new Date().toISOString().slice(0,10), effectiveUpto: '', noEndDate: true })
const deptOpen = ref(false)
const expandedDepts = ref([])
const deptFilterRef = ref(null)
const totalFromApi = ref(0)

const columns = [
  { key:'employee', label:'Employee' }, { key:'employeeNumber', label:'Employee Number' }, { key:'department', label:'Department' },
  { key:'location', label:'Location' }, { key:'businessUnit', label:'Business Unit' }, { key:'reportingManager', label:'Reporting Manager' },
  { key:'policy', label:'Penalization Policy' }, { key:'actions', label:'Actions' },
]
const sortOptions = [
  { key:'name', label:'Employee name' }, { key:'employeeNumber', label:'Employee number' }, { key:'department', label:'Department' },
  { key:'location', label:'Location' }, { key:'reportingManager', label:'Reporting manager' }, { key:'policyName', label:'Policy' },
]

const policyOptions = computed(() => policyStore.policies
  .filter((p) => !p.status || String(p.status).toUpperCase() === 'ACTIVE')
  .map((p) => ({ value: p.id, label: p.name })))
const policyFilterOptions = computed(() => policyOptions.value)

const normalize = (e, i) => ({
  employeeId: e.employee_id || e.id || e._id || `emp-${i+1}`,
  name: e.employee_name || e.name || [e.first_name, e.last_name].filter(Boolean).join(' ').trim() || '—',
  designation: (typeof e.designation === 'string' ? e.designation : e.designation?.name) || e.employee_designation?.name || e.job_title || '—',
  employeeNumber: e.employee_number || e.employee_code || e.employeeNumber || '—',
  department: e.department || e.department_name || '—',
  location: e.location || e.location_name || '—',
  businessUnit: e.business_unit || e.organization?.name || '—',
  reportingManager: e.reporting_to || e.reporting_manager?.full_name || e.reportingManager || '—',
  policyId: e.policy_id || e.policyId || '',
  policyName: e.policy_name || e.policyName || '—',
})


async function load() {
  if (!organizationId.value) return
  loading.value = true
  try {
    departmentStore.organization_id = organizationId.value
    locationStore.organization_id = organizationId.value
    await Promise.all([departmentStore.fetchAllDepartments(), locationStore.fetchLocations(), policyStore.fetchPolicies(), loadAssignments()])
  } catch (e) { console.error('[penalization-allocation] load', e); rows.value = [] }
  finally { loading.value = false }
}

async function loadAssignments() {
  const data = await policyStore.fetchAssignments({
    page: page.value, limit: pageSize.value, search: debouncedSearch.value || undefined,
  })
  const src = data?.rows || policyStore.assignments || []
  rows.value = src.map((e, i) => ({
    employeeId: e.employee_id || e.employeeId || `emp-${i+1}`,
    name: e.employee_name || e.name || '—',
    designation: (typeof e.designation === 'string' ? e.designation : e.designation?.name) || e.job_title || '—',
    employeeNumber: e.employee_number || e.employeeNumber || '—',
    department: e.department || '—',
    location: e.location || '—',
    businessUnit: e.business_unit || '—',
    reportingManager: e.reporting_to || e.reportingManager || '—',
    policyId: e.policy_id || e.policyId || '',
    policyName: e.policy_name || e.policyName || '—',
  }))
  if (data?.total != null) totalFromApi.value = Number(data.total)
}

watch(organizationId, (v, old) => { if (v && v !== old) load().catch(()=>{}) })
let t; watch(search, (v) => { clearTimeout(t); t = setTimeout(() => { debouncedSearch.value = v; page.value = 1; loadAssignments().catch(()=>{}) }, 300) })
watch([filters, sortKey, sortDir, pageSize], () => { page.value = 1 }, { deep: true })
watch(page, () => { loadAssignments().catch(()=>{}) })

const optionize = (arr, key) => [...new Set(arr.map(r => r[key]).filter(Boolean))].map(v => ({ value:v, label:v }))
const businessUnitOptions = computed(() => optionize(rows.value,'businessUnit'))
const departmentTree = computed(() => {
  const depts = departmentStore.department_select || []
  if (depts.length) {
    const byId = new Map(depts.map(d => [d.value, d]))
    const roots = new Map()
    depts.forEach(d => {
      if (d.parent_id) {
        const parent = byId.get(d.parent_id)
        const rootName = parent?.label?.replace(/\s*\([^)]*\)\s*$/, '') || d.label?.split(' >> ')[0] || d.label
        if (!roots.has(rootName)) roots.set(rootName, new Set())
        const subName = d.label?.includes(' >> ') ? d.label.split(' >> ').slice(1).join(' >> ').replace(/\s*\([^)]*\)\s*$/, '') : d.label?.replace(/\s*\([^)]*\)\s*$/, '')
        if (subName) roots.get(rootName).add(subName)
      } else {
        const name = d.label?.replace(/\s*\([^)]*\)\s*$/, '') || d.name
        if (!roots.has(name)) roots.set(name, new Set())
      }
    })
    return [...roots.entries()].map(([name, subs]) => ({ name, subs: [...subs] })).sort((a,b)=>a.name.localeCompare(b.name))
  }
  const map = new Map()
  rows.value.forEach(r => {
    const raw = r.department || '—'
    const [main, sub] = raw.split(' / ').map(s => s?.trim()).filter(Boolean)
    if (!main || main === '—') return
    if (!map.has(main)) map.set(main, new Set())
    if (sub) map.get(main).add(sub)
  })
  return [...map.entries()].map(([name, subs]) => ({ name, subs: [...subs] })).sort((a,b)=>a.name.localeCompare(b.name))
})
const selectedDepartmentCount = computed(() => filters.value.department.length)
function toggleDept(name) { expandedDepts.value = expandedDepts.value.includes(name) ? expandedDepts.value.filter(d=>d!==name) : [...expandedDepts.value, name] }
function isDeptSelected(name, subs=[]) {
  const vals = subs.length ? subs.map(s=>`${name} / ${s}`) : [name]
  return vals.every(v => filters.value.department.includes(v))
}
function toggleDeptSelect(name, subs=[]) {
  const vals = subs.length ? subs.map(s=>`${name} / ${s}`) : [name]
  const all = vals.every(v => filters.value.department.includes(v))
  if (all) filters.value.department = filters.value.department.filter(v => !vals.includes(v))
  else vals.forEach(v => { if (!filters.value.department.includes(v)) filters.value.department.push(v) })
}
function toggleSubDept(main, sub) {
  const v = `${main} / ${sub}`
  const i = filters.value.department.indexOf(v)
  if (i === -1) filters.value.department.push(v); else filters.value.department.splice(i,1)
}
const locationLabel = (loc) => {
  if (!loc) return ''
  const name = String(loc.name || '').trim()
  const city = String(loc.city || '').trim()
  if (name && city && name.toLowerCase() !== city.toLowerCase()) return `${name}, ${city}`
  return name || city || (loc.isHeadquarters || loc.is_headquarters ? 'Headquarters' : '')
}
const locationOptions = computed(() => {
  const seen = new Set()
  const out = []
  const push = (label) => {
    const value = String(label || '').trim()
    const key = value.toLowerCase()
    if (!key || seen.has(key)) return
    seen.add(key)
    out.push({ value, label: value })
  }
  ;(locationStore.locations || []).forEach(loc => push(locationLabel(loc)))
  optionize(rows.value, 'location').forEach(o => push(o.label))
  return out.sort((a, b) => a.label.localeCompare(b.label))
})

const filteredRows = computed(() => {
  let list = rows.value.filter(r => {
    if (filters.value.businessUnit.length && !filters.value.businessUnit.includes(r.businessUnit)) return false
    if (filters.value.department.length) {
      const raw = r.department || ''
      const match = filters.value.department.some(v => raw === v || raw.startsWith(v + ' / ') || v.startsWith(raw + ' / '))
      if (!match) return false
    }
    if (filters.value.location.length && !filters.value.location.includes(r.location)) return false
    if (filters.value.policyId.length && !filters.value.policyId.includes(r.policyId)) return false
    return true
  })
  list.sort((a,b) => {
    const av = (a[sortKey.value]||'').toString().toLowerCase(); const bv = (b[sortKey.value]||'').toString().toLowerCase()
    if (av===bv) return 0; const res = av>bv ? 1 : -1; return sortDir.value==='asc'?res:-res
  })
  return list
})
const totalPages = computed(() => Math.max(1, Math.ceil((totalFromApi.value || filteredRows.value.length) / pageSize.value)))
const pagedRows = computed(() => filteredRows.value)
const rangeStart = computed(() => (totalFromApi.value || filteredRows.value.length) ? (page.value-1)*pageSize.value+1 : 0)
const rangeEnd = computed(() => Math.min(totalFromApi.value || filteredRows.value.length, (page.value-1)*pageSize.value + filteredRows.value.length))
const allOnPageSelected = computed(() => pagedRows.value.length > 0 && pagedRows.value.every(r => selectedIds.value.includes(r.employeeId)))
const someOnPageSelected = computed(() => pagedRows.value.some(r => selectedIds.value.includes(r.employeeId)))

function toggleRow(id){ const i=selectedIds.value.indexOf(id); if(i===-1) selectedIds.value.push(id); else selectedIds.value.splice(i,1) }
function toggleAllOnPage(){ if(allOnPageSelected.value){ selectedIds.value = selectedIds.value.filter(id => !pagedRows.value.some(r=>r.employeeId===id)) } else { pagedRows.value.forEach(r=>{ if(!selectedIds.value.includes(r.employeeId)) selectedIds.value.push(r.employeeId) }) } }
function toggleSortMenu(){ showSortMenu.value = !showSortMenu.value }
function setSort(key){ if(sortKey.value===key) sortDir.value = sortDir.value==='asc'?'desc':'asc'; else { sortKey.value=key; sortDir.value='asc' } showSortMenu.value=false }
function onNoEndDateChange(){ if(updateForm.value.noEndDate) updateForm.value.effectiveUpto = '' }
function openBulkUpdate(){ updateTargetIds.value=[...selectedIds.value]; updateForm.value={ policyId:'', effectiveFrom:new Date().toISOString().slice(0,10), effectiveUpto:'', noEndDate:true }; updateError.value=''; showUpdateModal.value=true }
function openSingleUpdate(row){ updateTargetIds.value=[row.employeeId]; updateForm.value={ policyId: row.policyId || '', effectiveFrom:new Date().toISOString().slice(0,10), effectiveUpto:'', noEndDate:true }; updateError.value=''; showUpdateModal.value=true }
async function submitUpdate(){
  if(!updateForm.value.policyId){ updateError.value='Please select a penalization policy'; return }
  if(!updateForm.value.noEndDate && !updateForm.value.effectiveUpto){ updateError.value='Please select effective upto date or check "No end date yet"'; return }
  updating.value=true; updateError.value=''
  try {
    await policyStore.bulkAssign(updateForm.value.policyId, {
      employee_ids: updateTargetIds.value,
      effective_from: updateForm.value.effectiveFrom,
      effective_to: updateForm.value.noEndDate ? '' : updateForm.value.effectiveUpto,
    })
    selectedIds.value = []
    showUpdateModal.value = false
    await loadAssignments()
    toast?.success?.({ title:'Policy updated', message:`Penalization policy updated for ${updateTargetIds.value.length} employee(s)`, timeout:3000 })
  } catch(e){ updateError.value = e?.response?.data?.error || e?.message || 'Failed to update policy' } finally { updating.value=false }
}
function openEmployee(row){ /* route to employee profile if available */ }
function openPolicy(row){ /* open policy view route/modal if available */ }

function onDoc(e){ if (deptOpen.value && deptFilterRef.value && !deptFilterRef.value.contains(e.target)) deptOpen.value=false }
onMounted(() => { load(); document.addEventListener('click', onDoc) })
onBeforeUnmount(() => document.removeEventListener('click', onDoc))
</script>
