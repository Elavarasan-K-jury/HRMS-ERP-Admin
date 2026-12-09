<template>
  <div class="leave-summary-page">
    <LeaveSummaryTab ref="summaryRef" :organization-id="organizationId" :employee-id="employeeId" @request-leave="onRequestLeave" />

    <UiSidebarModal v-model="showLeaveModal" title="Request Leave" width="520px">
      <div class="space-y-4">
        <div>
          <label class="block text-xs text-white/60 mb-1">Leave Type *</label>
          <select v-model="leaveForm.leave_type_id" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]">
            <option value="" disabled>Select leave type</option>
            <option v-for="lt in leaveTypes" :key="lt.id" :value="lt.id">{{ lt.name || lt.leave_type_name || lt.code }}</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs text-white/60 mb-1">Start Date *</label><input v-model="leaveForm.start_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" /></div>
          <div><label class="block text-xs text-white/60 mb-1">End Date *</label><input v-model="leaveForm.end_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" /></div>
        </div>
        <label class="flex items-center gap-2 text-sm text-white/70"><input v-model="leaveForm.is_half_day" type="checkbox" class="accent-[#4aff7a]" />Half day</label>
        <div v-if="leaveForm.is_half_day"><label class="block text-xs text-white/60 mb-1">Half Day Type</label><select v-model="leaveForm.half_day_type" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]"><option value="FIRST_HALF">First Half</option><option value="SECOND_HALF">Second Half</option></select></div>
        <div><label class="block text-xs text-white/60 mb-1">Reason</label><textarea v-model="leaveForm.reason" rows="3" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white resize-y"></textarea></div>
        <p v-if="leaveError" class="text-xs text-red-400">{{ leaveError }}</p>
      </div>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="showLeaveModal=false" />
        <UiButton color="#4aff7a" text="Submit Request" size="sm" :loading="leaveSubmitting" @click="submitLeave" prepend-icon="lucide:send" />
      </template>
    </UiSidebarModal>

    <UiSidebarModal v-model="showCompOffModal" title="Request Credit for Compensatory Off" width="520px">
      <div class="space-y-4">
        <div><label class="block text-xs text-white/60 mb-1">Worked Date *</label><input v-model="compOffForm.worked_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" /></div>
        <div><label class="block text-xs text-white/60 mb-1">Requested Leave Date (optional)</label><input v-model="compOffForm.requested_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" /></div>
        <div><label class="block text-xs text-white/60 mb-1">Days</label><select v-model.number="compOffForm.days" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]"><option :value="0.5">0.5 Day</option><option :value="1">1 Day</option></select></div>
        <div><label class="block text-xs text-white/60 mb-1">Reason *</label><textarea v-model="compOffForm.reason" rows="4" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white resize-y"></textarea></div>
        <p v-if="compOffError" class="text-xs text-red-400">{{ compOffError }}</p>
      </div>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="showCompOffModal=false" />
        <UiButton color="#4aff7a" text="Submit Request" size="sm" :loading="compOffSubmitting" @click="submitCompOff" />
      </template>
    </UiSidebarModal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../../../stores/shared/auth.store'
import LeaveSummaryTab from '../../../components/attendance/LeaveSummaryTab.vue'
definePageMeta({ layout: 'auth' })
const auth = useAuthStore()
const nuxt = useNuxtApp()
const toast = useToast()
const organizationId = computed(() => auth.organization || auth.user?.organization_id || '')
const employeeId = computed(() => auth.employee || auth.user?.id || '')
const summaryRef = ref(null)
const showLeaveModal = ref(false)
const leaveSubmitting = ref(false)
const leaveError = ref('')
const leaveTypes = ref([])
const leaveForm = ref({ leave_type_id: '', start_date: '', end_date: '', is_half_day: false, half_day_type: 'FIRST_HALF', reason: '' })
const showCompOffModal = ref(false)
const compOffSubmitting = ref(false)
const compOffError = ref('')
const compOffForm = ref({ worked_date: '', requested_date: '', days: 1, reason: '' })

async function loadLeaveTypes() {
  if (leaveTypes.value.length) return
  try { const { data } = await nuxt.$api.get('/leave-types', { params: { organization_id: organizationId.value } }); leaveTypes.value = data?.leave_types || data?.leaveTypes || data?.data || [] } catch (e) { console.warn(e) }
}
async function openLeaveModal() { leaveError.value=''; leaveForm.value={ leave_type_id:'', start_date:'', end_date:'', is_half_day:false, half_day_type:'FIRST_HALF', reason:'' }; showLeaveModal.value=true; await loadLeaveTypes() }
function openCompOffModal() { compOffError.value=''; compOffForm.value={ worked_date:'', requested_date:'', days:1, reason:'' }; showCompOffModal.value=true }
function onRequestLeave(action) { if (action === 'comp-off') { openCompOffModal(); return } openLeaveModal() }
async function submitLeave() {
  if (leaveSubmitting.value) return
  leaveError.value = ''
  if (!leaveForm.value.leave_type_id) { leaveError.value = 'Leave type is required'; return }
  if (!leaveForm.value.start_date || !leaveForm.value.end_date) { leaveError.value = 'Dates are required'; return }
  leaveSubmitting.value = true
  try {
    const payload = { employee_id: employeeId.value, organization_id: organizationId.value, leave_type_id: leaveForm.value.leave_type_id, start_date: leaveForm.value.start_date, end_date: leaveForm.value.end_date, is_half_day: !!leaveForm.value.is_half_day, reason: leaveForm.value.reason || '' }
    if (leaveForm.value.is_half_day) payload.half_day_type = leaveForm.value.half_day_type
    await nuxt.$api.post('/leave/apply', payload)
    showLeaveModal.value = false
    toast.success({ title: 'Leave requested', message: 'Your leave request was submitted.', timeout: 2500 })
    await summaryRef.value?.refresh?.()
  } catch (e) { const data = e?.response?.data; leaveError.value = data?.error || data?.message || e?.message || 'Failed to submit leave request' }
  finally { leaveSubmitting.value = false }
}
async function submitCompOff() {
  if (compOffSubmitting.value) return
  compOffError.value = ''
  if (!compOffForm.value.worked_date) { compOffError.value = 'Worked date is required'; return }
  if (!compOffForm.value.reason?.trim()) { compOffError.value = 'Reason is required'; return }
  compOffSubmitting.value = true
  try {
    await nuxt.$api.post('/comp-off/requests', { employee_id: employeeId.value, worked_date: compOffForm.value.worked_date, requested_date: compOffForm.value.requested_date || '', days: Number(compOffForm.value.days || 1), reason: compOffForm.value.reason.trim() })
    showCompOffModal.value = false
    toast.success({ title: 'Comp off requested', message: 'Your comp off request was submitted for approval.', timeout: 2500 })
    await summaryRef.value?.refresh?.()
  } catch (e) { compOffError.value = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to submit comp off request' }
  finally { compOffSubmitting.value = false }
}
</script>
