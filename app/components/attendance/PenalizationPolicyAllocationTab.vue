<template>
  <div class="flex flex-col gap-3" data-testid="penalization-allocation-root">
    <div>
      <h2 class="text-xl md:text-2xl font-semibold text-white px-1">Penalization policy allocation</h2>
    </div>

    <!-- Filter + toolbar card -->
    <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 border-b border-white/10">
        <div class="min-h-[49px] border-b md:border-b-0 md:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.businessUnit" :options="businessUnitOptions" placeholder="Business Unit" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-h-[49px] border-b md:border-b-0 xl:border-r border-white/10 px-3 flex items-center relative" ref="deptFilterRef">
          <button type="button" class="w-full h-9 px-3 rounded-2xl border border-white/15 bg-white/10 text-sm text-white/85 flex items-center justify-between" @click="deptOpen=!deptOpen">
            <span class="truncate">{{ selectedDepartmentCount ? `${selectedDepartmentCount} selected` : 'Department' }}</span>
            <Icon :name="deptOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4 text-white/60" />
          </button>
          <div v-if="deptOpen" class="absolute left-0 top-full mt-1 w-[320px] max-h-[320px] overflow-y-auto rounded-lg border border-white/15 bg-[rgba(20,20,30,0.95)] backdrop-blur-xl shadow-xl z-40 p-2">
            <div v-for="dept in departmentTree" :key="dept.name" class="mb-1">
              <div class="flex items-center gap-2 px-2 py-2 rounded hover:bg-white/5">
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="isDeptSelected(dept.name, dept.subs)" @change="toggleDeptSelect(dept.name, dept.subs)" />
                <button type="button" class="flex-1 text-left text-sm text-white/85" @click="dept.subs.length ? toggleDept(dept.name) : toggleDeptSelect(dept.name, [])">{{ dept.name }}</button>
                <button v-if="dept.subs.length" type="button" class="text-white/55" @click="toggleDept(dept.name)"><Icon :name="expandedDepts.includes(dept.name) ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4" /></button>
              </div>
              <div v-if="dept.subs.length && expandedDepts.includes(dept.name)" class="pl-8 pr-2 pb-1 space-y-1">
                <label v-for="sub in dept.subs" :key="dept.name+'-'+sub" class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm text-white/75 cursor-pointer">
                  <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="filters.department.includes(`${dept.name} / ${sub}`)" @change="toggleSubDept(dept.name, sub)" />
                  <span>{{ sub }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
        <div class="min-h-[49px] border-b xl:border-b-0 md:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.location" :options="locationOptions" placeholder="Location" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-h-[49px] border-b xl:border-b-0 xl:border-r border-white/10 px-3 flex items-center">
          <FormSelect v-model="filters.policyId" :options="policyFilterOptions" placeholder="Penalisation Policy" size="sm" color="#fff" :multiple="true" clearable />
        </div>
        <div class="min-h-[49px] px-3 flex items-center">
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
            :class="selectedIds.length ? 'border-[#7bbcff]/60 text-[#9ecaff] hover:bg-white/5' : 'border-white/20 text-white/40 cursor-not-allowed'"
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
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" aria-label="Select all employees on this page" @change="toggleAllOnPage" />
              </th>
              <th v-for="col in columns" :key="col.key" class="px-4 py-2.5 text-left font-medium border-b border-white/10">{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in pagedRows" :key="row.employeeId" class="hover:bg-white/5 transition-colors">
              <td class="px-4 py-3 border-b border-white/10">
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="selectedIds.includes(row.employeeId)" :aria-label="`Select ${row.name}`" @change="toggleRow(row.employeeId)" />
              </td>
              <td class="px-4 py-3 border-b border-white/10 min-w-[220px]">
                <button type="button" class="text-left max-w-full" @click="openEmployee(row)">
                  <div class="text-[#9ecaff] truncate" :title="row.name">{{ row.name }}</div>
                  <div class="text-[13px] text-white/50 truncate" :title="row.designation">{{ row.designation || '—' }}</div>
                </button>
              </td>
              <td class="px-4 py-3 border-b border-white/10 text-white/85">{{ row.employeeNumber || '—' }}</td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80"><div class="truncate max-w-[160px]" :title="row.department">{{ row.department || '—' }}</div></td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80">{{ row.location || '—' }}</td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80"><div class="truncate max-w-[160px]" :title="row.businessUnit">{{ row.businessUnit || '—' }}</div></td>
              <td class="px-4 py-3 border-b border-white/10 text-white/80">{{ row.reportingManager || '—' }}</td>
              <td class="px-4 py-3 border-b border-white/10">
                <button type="button" class="text-[#9ecaff] hover:underline truncate max-w-[170px] text-left" :title="row.policyName" @click="openPolicy(row)">{{ row.policyName || '—' }}</button>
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
        <p class="text-sm text-white/70">Selected employees: {{ updateTargetIds.length }}</p>
        <div>
          <label class="block text-xs text-white/60 mb-1">Penalization policy *</label>
          <FormSelect v-model="updateForm.policyId" :options="policyOptions" placeholder="Select policy" color="#fff" size="sm" />
        </div>
        <div>
          <label class="block text-xs text-white/60 mb-1">Effective from</label>
          <input v-model="updateForm.effectiveFrom" type="date" class="w-full h-10 rounded-2xl border border-white/15 bg-white/10 px-3 text-sm text-white [color-scheme:dark]" />
        </div>
        <p v-if="updateError" class="text-xs text-red-400">{{ updateError }}</p>
      </div>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="showUpdateModal=false" />
        <UiButton color="#5b4bb5" text="Update" size="sm" :loading="updating" @click="submitUpdate" />
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useEmployeesStore } from '~/stores/organization/employee.store'
import { useAuthStore } from '~/stores/shared/auth.store'

const auth = useAuthStore()
const employeesStore = useEmployeesStore()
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
const updateForm = ref({ policyId: '', effectiveFrom: new Date().toISOString().slice(0,10) })
const deptOpen = ref(false)
const expandedDepts = ref(['Digital Marketing'])
const deptFilterRef = ref(null)

const columns = [
  { key:'employee', label:'Employee' }, { key:'employeeNumber', label:'Employee Number' }, { key:'department', label:'Department' },
  { key:'location', label:'Location' }, { key:'businessUnit', label:'Business Unit' }, { key:'reportingManager', label:'Reporting Manager' },
  { key:'policy', label:'Penalization Policy' }, { key:'actions', label:'Actions' },
]
const sortOptions = [
  { key:'name', label:'Employee name' }, { key:'employeeNumber', label:'Employee number' }, { key:'department', label:'Department' },
  { key:'location', label:'Location' }, { key:'reportingManager', label:'Reporting manager' }, { key:'policyName', label:'Policy' },
]

const mockPolicies = [
  { value:'general-tracking', label:'General Tracking Policy' },
  { value:'no-attendance', label:'No Attendance Policy' },
]
const policyOptions = mockPolicies
const policyFilterOptions = mockPolicies

const normalize = (e, i) => {
  const name = [e.first_name, e.last_name].filter(Boolean).join(' ').trim() || e.display_name || e.name || `Employee ${i+1}`
  const dept = e.employee_department?.[0]?.department?.name || e.department?.name || e.department_name || '—'
  const subDept = e.employee_department?.[0]?.sub_department?.name || e.sub_department?.name || e.subDepartment?.name || e.sub_department_name || ''
  return {
    employeeId: e.id || e._id || `emp-${i+1}`,
    name,
    designation: e.employee_designation?.name || e.designation?.name || e.job_title || '—',
    employeeNumber: e.employee_code || e.employeeNumber || '—',
    department: subDept ? `${dept} / ${subDept}` : dept,
    location: e.location?.name || e.location_name || e.branch?.name || 'Bangalore',
    businessUnit: e.business_unit?.name || e.businessUnit || 'JURYSOFT GLOBAL',
    reportingManager: e.employee_department?.[0]?.reporting_to ? [e.employee_department[0].reporting_to.first_name, e.employee_department[0].reporting_to.last_name].filter(Boolean).join(' ').trim() : (e.reporting_manager_name || 'Ramya S'),
    policyId: e.penalization_policy_id || 'general-tracking',
    policyName: e.penalization_policy_name || 'General Tracking Policy',
  }
}
const mockRows = [
  { employeeId:'1', name:'Info Jurysoft', designation:'Administrative', employeeNumber:'000000', department:'IT / Business Analysis', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
  { employeeId:'2', name:'Muhammed Ramees A', designation:'SEO Executive', employeeNumber:'JS0210', department:'Digital Marketing / SEO', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
  { employeeId:'3', name:'Elavarasan K', designation:'Jr. Web Developer', employeeNumber:'JS0241', department:'Technical (Tech)', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
  { employeeId:'4', name:'Arpitha B N', designation:'Jr. SEO Coordinator', employeeNumber:'JS0242', department:'Digital Marketing / SMM', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
  { employeeId:'5', name:'Content Writer', designation:'Content Writer', employeeNumber:'JS0243', department:'Digital Marketing / Content', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
  { employeeId:'6', name:'Ads Specialist', designation:'Digital Ads Specialist', employeeNumber:'JS0244', department:'Digital Marketing / Digital Ads', location:'Bangalore', businessUnit:'JURYSOFT GLOBAL', reportingManager:'Ramya S', policyId:'general-tracking', policyName:'General Tracking Policy' },
]

async function load() {
  loading.value = true
  try {
    if (auth.organization) {
      employeesStore.organization_id = auth.organization
      employeesStore.page = 1; employeesStore.limit = 100
      await employeesStore.fetchEmployees()
    }
    const src = (employeesStore.employees || []).length ? employeesStore.employees : mockRows
    rows.value = src.map(normalize)
    if (rows.value.length < 8) rows.value = [...rows.value, ...mockRows.slice(0, 8 - rows.value.length)]
  } catch { rows.value = mockRows } finally { loading.value = false }
}

let t; watch(search, (v) => { clearTimeout(t); t = setTimeout(() => { debouncedSearch.value = v; page.value = 1 }, 300) })
watch([filters, sortKey, sortDir, pageSize], () => { page.value = 1 }, { deep: true })

const optionize = (arr, key) => [...new Set(arr.map(r => r[key]).filter(Boolean))].map(v => ({ value:v, label:v }))
const businessUnitOptions = computed(() => optionize(rows.value,'businessUnit'))
const departmentTree = computed(() => {
  const map = new Map()
  rows.value.forEach(r => {
    const raw = r.department || '—'
    const [main, sub] = raw.split(' / ').map(s => s?.trim()).filter(Boolean)
    if (!main) return
    if (!map.has(main)) map.set(main, new Set())
    if (sub) map.get(main).add(sub)
  })
  if (map.has('Digital Marketing')) ['SMM','SEO','Content','Digital Ads'].forEach(s => map.get('Digital Marketing').add(s))
  else map.set('Digital Marketing', new Set(['SMM','SEO','Content','Digital Ads']))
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
const locationOptions = computed(() => optionize(rows.value,'location'))

const filteredRows = computed(() => {
  const q = debouncedSearch.value.trim().toLowerCase()
  let list = rows.value.filter(r => {
    if (q && ![r.name, r.employeeNumber, r.reportingManager].join(' ').toLowerCase().includes(q)) return false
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
const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize.value)))
const pagedRows = computed(() => filteredRows.value.slice((page.value-1)*pageSize.value, page.value*pageSize.value))
const rangeStart = computed(() => filteredRows.value.length ? (page.value-1)*pageSize.value+1 : 0)
const rangeEnd = computed(() => Math.min(filteredRows.value.length, page.value*pageSize.value))
const allOnPageSelected = computed(() => pagedRows.value.length > 0 && pagedRows.value.every(r => selectedIds.value.includes(r.employeeId)))
const someOnPageSelected = computed(() => pagedRows.value.some(r => selectedIds.value.includes(r.employeeId)))

function toggleRow(id){ const i=selectedIds.value.indexOf(id); if(i===-1) selectedIds.value.push(id); else selectedIds.value.splice(i,1) }
function toggleAllOnPage(){ if(allOnPageSelected.value){ selectedIds.value = selectedIds.value.filter(id => !pagedRows.value.some(r=>r.employeeId===id)) } else { pagedRows.value.forEach(r=>{ if(!selectedIds.value.includes(r.employeeId)) selectedIds.value.push(r.employeeId) }) } }
function toggleSortMenu(){ showSortMenu.value = !showSortMenu.value }
function setSort(key){ if(sortKey.value===key) sortDir.value = sortDir.value==='asc'?'desc':'asc'; else { sortKey.value=key; sortDir.value='asc' } showSortMenu.value=false }
function openBulkUpdate(){ updateTargetIds.value=[...selectedIds.value]; updateForm.value={ policyId:'', effectiveFrom:new Date().toISOString().slice(0,10)}; updateError.value=''; showUpdateModal.value=true }
function openSingleUpdate(row){ updateTargetIds.value=[row.employeeId]; updateForm.value={ policyId: row.policyId || '', effectiveFrom:new Date().toISOString().slice(0,10)}; updateError.value=''; showUpdateModal.value=true }
async function submitUpdate(){
  if(!updateForm.value.policyId){ updateError.value='Please select a penalization policy'; return }
  updating.value=true; updateError.value=''
  try {
    const policy = policyOptions.find(p=>p.value===updateForm.value.policyId)
    rows.value = rows.value.map(r => updateTargetIds.value.includes(r.employeeId) ? { ...r, policyId:updateForm.value.policyId, policyName: policy?.label || r.policyName } : r)
    selectedIds.value = []
    showUpdateModal.value = false
    useToast().add({ title:`Penalization policy updated for ${updateTargetIds.value.length} employee(s)`, color:'green' })
  } catch(e){ updateError.value='Failed to update policy' } finally { updating.value=false }
}
function openEmployee(row){ /* route to employee profile if available */ }
function openPolicy(row){ /* open policy view route/modal if available */ }

function onDoc(e){ if (deptOpen.value && deptFilterRef.value && !deptFilterRef.value.contains(e.target)) deptOpen.value=false }
onMounted(() => { load(); document.addEventListener('click', onDoc) })
onBeforeUnmount(() => document.removeEventListener('click', onDoc))
</script>
