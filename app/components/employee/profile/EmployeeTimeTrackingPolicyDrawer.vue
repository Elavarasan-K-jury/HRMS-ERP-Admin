<template>
    <!-- Update Attendance Time Tracking Policy — Org Admin only (mounted by
         JobTab behind canEdit). Structure mirrors EmployeeHolidayPolicyDrawer
         (Action radios / Current / New / Note) with the Keka reference labels.
         Submits through the EXISTING assignment API
         (POST /time-tracking-policies/:id/assignments) with effective_from =
         today — backend validates ACTIVE status, overlap and org scope, and
         preserves history (prior window closed at the prior-day boundary). -->
    <UiSidebarModal v-model="open" title="Update Attendance Time Tracking Policy" width="560px" :opaque="true">
        <template #default>
            <div class="flex flex-col gap-5">
                <!-- Action -->
                <div class="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p class="text-sm font-semibold text-white/85 mb-3">Action</p>
                    <div class="flex flex-col gap-2.5">
                        <label class="flex items-center gap-3 cursor-pointer">
                            <input type="radio" v-model="mode" value="correction" class="w-4 h-4 accent-emerald-500"
                                data-testid="ttp-drawer-mode-correction" />
                            <span class="text-sm text-white/80">Correction of data</span>
                        </label>
                        <label class="flex items-center gap-3 cursor-pointer">
                            <input type="radio" v-model="mode" value="change" class="w-4 h-4 accent-emerald-500"
                                data-testid="ttp-drawer-mode-change" />
                            <span class="text-sm text-white/80">Attendance Time Tracking Policy Change</span>
                        </label>
                    </div>
                </div>

                <!-- Current Attendance Time Tracking Policy -->
                <div class="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p class="text-sm font-semibold text-white/85 mb-2">Current Attendance Time Tracking Policy</p>
                    <p class="text-sm text-white/60" data-testid="ttp-drawer-current">{{ currentDisplay }}</p>
                </div>

                <!-- New Attendance Time Tracking Policy (ACTIVE policies only) -->
                <div class="rounded-xl border border-white/10 bg-white/5 p-4">
                    <label class="block">
                        <span class="text-sm text-white/85 block mb-2">New Attendance Time Tracking Policy <span
                                class="text-rose-400">*</span></span>
                        <select v-model="form.policy_id" data-testid="ttp-drawer-policy-select"
                            class="w-full bg-white/[0.06] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-300/50">
                            <option value="" disabled>
                                {{ loadingPolicies ? 'Loading policies…' : 'Select Attendance Time Tracking Policy' }}
                            </option>
                            <option v-for="p in activePolicies" :key="p.id" :value="p.id">{{ p.name }}</option>
                        </select>
                    </label>
                    <p v-if="errors.policy_id" class="text-xs text-rose-400 mt-1">{{ errors.policy_id }}</p>
                    <p v-if="!loadingPolicies && !activePolicies.length" class="text-xs text-white/40 mt-1"
                        data-testid="ttp-drawer-no-policies">
                        No active time tracking policies found for this organization.
                    </p>
                    <p v-if="submitError" class="mt-3 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2"
                        data-testid="ttp-drawer-error">
                        {{ submitError }}
                    </p>
                </div>

                <!-- Note (UI-only — not persisted; the assignment API has no note field) -->
                <div class="rounded-xl border border-white/10 bg-white/5 p-4">
                    <label class="block">
                        <span class="text-sm text-white/85 block mb-2">Note</span>
                        <textarea v-model="form.note" rows="3" placeholder="Add comments"
                            data-testid="ttp-drawer-note"
                            class="w-full bg-white/[0.06] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-300/50 resize-none"></textarea>
                    </label>
                </div>
            </div>
        </template>
        <template #footer>
            <UiButton @click="open = false" color="#fff" text="Cancel" prepend-icon="ion:close-circle"
                :disabled="saving" />
            <UiButton @click="submit" color="#4aff7a" :text="saving ? 'Saving…' : 'Update'"
                prepend-icon="ion:checkmark-circle" :disabled="saving || loading || loadingPolicies"
                :loading="saving" data-testid="ttp-drawer-submit" />
        </template>
    </UiSidebarModal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ttpErrorMessage } from '~/utils/timeTrackingPolicy'

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    employeeId: { type: String, default: '' },
    organizationId: { type: String, default: '' },
    /** Resolve result from JobTab: { resolved, reason, policy } — source of
     *  truth for EXPLICIT vs ORG-DEFAULT vs none. */
    resolution: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const open = computed({ get: () => props.modelValue, set: v => emit('update:modelValue', v) })

const loading = ref(false)
const loadingPolicies = ref(false)
const saving = ref(false)
const policies = ref([])
const errors = reactive({})
const submitError = ref('')

// UI-only selection (preserved per Keka reference). The existing assignment
// API has no change-type field, so both modes use the SAME operation.
const mode = ref('change')

const form = reactive({
    policy_id: '',
    note: '',
})

const todayStr = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Explicit assignment only; org-default fallback is clearly labelled. */
const currentPolicyId = computed(() =>
    props.resolution?.reason === 'ASSIGNMENT' ? (props.resolution?.policy?.id || '') : '')

const currentDisplay = computed(() => {
    const r = props.resolution
    if (r?.reason === 'ASSIGNMENT' && r.policy) return r.policy.name || ''
    if (r?.reason === 'ORG_DEFAULT' && r.policy) return `${r.policy.name} (Organization Default)`
    return 'Not assigned'
})

/** DRAFT/ARCHIVED are never assignable options (backend re-validates on submit). */
const activePolicies = computed(() => (policies.value || []).filter(p => p.status === 'ACTIVE'))

watch(() => props.modelValue, async (v) => {
    if (!v) return
    submitError.value = ''
    Object.keys(errors).forEach(k => delete errors[k])
    form.policy_id = ''
    form.note = ''
    mode.value = 'change'

    loading.value = true
    loadingPolicies.value = true
    try {
        const { $api } = useNuxtApp()
        const { data } = await $api.get('/time-tracking-policies')
        policies.value = data?.policies || []
    } catch (e) {
        console.error('[EmployeeTimeTrackingPolicyDrawer] policies load failed:', e)
        policies.value = []
    } finally {
        loading.value = false
        loadingPolicies.value = false
    }
})

function validate() {
    const errs = {}
    if (!form.policy_id) errs.policy_id = 'Please select a time tracking policy'
    Object.keys(errors).forEach(k => delete errors[k])
    Object.assign(errors, errs)
    return Object.keys(errs).length === 0
}

async function submit() {
    if (!validate() || saving.value) return
    submitError.value = ''

    // Same policy as the current EXPLICIT assignment: friendly validation,
    // NO API write (assignment history/duplicates untouched).
    if (currentPolicyId.value && form.policy_id === currentPolicyId.value) {
        submitError.value = 'This employee is already assigned to this policy.'
        useToast().error({
            title: 'Already assigned',
            message: 'This employee is already assigned to this policy.',
            timeout: 4000,
        })
        return
    }

    saving.value = true
    try {
        const { $api } = useNuxtApp()
        // Existing assignment API — effective from TODAY; no date fields in
        // this drawer. Backend closes the previous window at the prior-day
        // boundary (history preserved) and validates ACTIVE status + overlap.
        await $api.post(`/time-tracking-policies/${form.policy_id}/assignments`, {
            employee_id: props.employeeId,
            effective_from: todayStr(),
        })
        emit('saved')
        open.value = false
        const name = activePolicies.value.find(p => p.id === form.policy_id)?.name || 'policy'
        useToast().success({
            title: 'Time tracking policy updated',
            message: `Employee is now assigned to "${name}" from today.`,
        })
    } catch (e) {
        // Keep drawer open with policy + note preserved; backend is
        // authoritative (e.g. POLICY_NOT_ASSIGNABLE -> "Only active policies
        // can be assigned.", ASSIGNMENT_OVERLAP -> overlap message).
        const msg = ttpErrorMessage(e, 'Failed to update the time tracking policy')
        submitError.value = String(msg)
        useToast().error({ title: 'Error', message: String(msg), timeout: 4000 })
    } finally {
        saving.value = false
    }
}
</script>
