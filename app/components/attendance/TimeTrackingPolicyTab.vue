<template>
    <div class="flex flex-col gap-3 flex-1 min-h-0" data-testid="ttp-root">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mt-3">
            <div>
                <h1 class="text-2xl md:text-3xl font-bold" data-testid="ttp-title">Time Tracking Policy</h1>
                <p class="text-sm text-white/50 mt-1" data-testid="ttp-subtitle">
                    Configure how attendance time is captured and tracked for employees.
                </p>
            </div>
            <UiButton color="#4aff7a" text="Add Time Tracking Policy" prepend-icon="ion:add-circle"
                data-testid="ttp-add-policy" @click="wizardOpen = true" />
        </div>

        <!-- Main workspace: flat list | dominant detail | compact allocation -->
        <div class="grid grid-cols-1 lg:grid-cols-[21%_minmax(0,1fr)_17%] gap-3 items-start mt-3">
            <!-- Left: policy master list (flat rows inside one panel) -->
            <div class="rounded-xl border border-white/10 bg-white/5 overflow-hidden" data-testid="ttp-list-panel">
                <div class="p-3 border-b border-white/10">
                    <UiSearch v-model="search" color="#fff" placeholder="Search policies..."
                        data-testid="ttp-search" />
                </div>

                <div class="flex flex-col gap-1 p-2 max-h-[320px] lg:max-h-[560px] overflow-y-auto" data-testid="ttp-list">
                    <button v-for="p in filteredPolicies" :key="p.id" type="button"
                        class="w-full text-left px-3 py-2.5 rounded-lg border-l-2 transition-colors"
                        :class="p.id === selectedId
                            ? 'bg-emerald-500/15 border-l-emerald-400'
                            : 'hover:bg-white/5 border-l-transparent'"
                        data-testid="ttp-item" :data-policy-id="p.id" @click="selectPolicy(p.id)">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-sm font-semibold truncate">{{ p.name }}</span>
                            <span class="flex items-center gap-1 shrink-0">
                                <span v-if="p.is_default"
                                    class="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200"
                                    data-testid="ttp-item-default-badge">DEFAULT</span>
                                <span class="rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                                    :class="statusBadgeClass(p.status)" data-testid="ttp-item-status">{{ p.status
                                    }}</span>
                            </span>
                        </div>
                        <div class="text-xs text-white/50 mt-0.5">
                            {{ counts[p.id] ?? 0 }} employee{{ (counts[p.id] ?? 0) === 1 ? '' : 's' }}
                        </div>
                    </button>

                    <div v-if="loading" class="p-4 text-center text-sm text-white/50" data-testid="ttp-list-loading">
                        Loading policies...
                    </div>
                    <div v-else-if="!filteredPolicies.length" class="p-4 text-center text-sm text-white/50"
                        data-testid="ttp-empty">
                        No policies match your search.
                    </div>
                </div>
            </div>

            <!-- Center: selected policy detail (dominant) -->
            <div class="rounded-xl border border-white/10 bg-white/5" data-testid="ttp-detail">
                <template v-if="selected">
                    <!-- Compact policy header: title left, icon-only actions right -->
                    <div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
                        <div class="flex items-center gap-2 min-w-0">
                            <h2 class="text-lg font-semibold truncate" data-testid="ttp-detail-name">{{ selected.name
                                }}</h2>
                            <span v-if="selected.is_default"
                                class="shrink-0 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200"
                                data-testid="ttp-detail-default-badge">DEFAULT</span>
                            <span class="shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                                :class="statusBadgeClass(selected.status)" data-testid="ttp-detail-status">{{
                                    selected.status }}</span>
                            <span class="text-xs text-white/50 shrink-0" data-testid="ttp-detail-employees">{{
                                counts[selected.id] ?? 0 }} employees</span>
                        </div>

                        <!-- 3-dot action menu (View / Edit / lifecycle / default / archive) -->
                        <div class="relative shrink-0" @click.stop>
                            <button type="button"
                                class="p-1.5 rounded-lg transition-colors"
                                :class="actionMenuOpen ? 'bg-white/15 text-white' : 'text-white/50 hover:text-white hover:bg-white/10'"
                                title="Actions" aria-label="Actions" data-testid="ttp-action-menu"
                                @click="actionMenuOpen = !actionMenuOpen">
                                <Icon name="ion:ellipsis-vertical" class="w-4 h-4" />
                            </button>
                            <div v-if="actionMenuOpen"
                                class="absolute right-0 top-full mt-1 w-40 rounded-lg bg-[#1a1d27] border border-white/15 shadow-xl z-50 py-1">
                                <button type="button" data-testid="ttp-action-view"
                                    class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                                    @click="runAction('View')">
                                    <Icon name="ion:eye-outline" class="w-3.5 h-3.5" />
                                    View
                                </button>
                                <button type="button" data-testid="ttp-action-edit"
                                    class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                                    @click="runAction('Edit')">
                                    <Icon name="ion:create-outline" class="w-3.5 h-3.5" />
                                    Edit
                                </button>
                                <button v-if="selected.status === 'DRAFT'" type="button" data-testid="ttp-action-activate"
                                    class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                                    @click="runAction('Activate')">
                                    <Icon name="ion:play-circle-outline" class="w-3.5 h-3.5" />
                                    Activate
                                </button>
                                <button v-else type="button" data-testid="ttp-action-deactivate"
                                    class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                                    @click="runAction('Deactivate')">
                                    <Icon name="ion:pause-circle-outline" class="w-3.5 h-3.5" />
                                    Deactivate
                                </button>
                                <button v-if="!selected.is_default" type="button" data-testid="ttp-action-set-default"
                                    class="w-full text-left px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors flex items-center gap-2"
                                    @click="runAction('SetDefault')">
                                    <Icon name="ion:star-outline" class="w-3.5 h-3.5" />
                                    Set as default
                                </button>
                                <button type="button" data-testid="ttp-action-delete"
                                    class="w-full text-left px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-2"
                                    @click="runAction('Delete')">
                                    <Icon name="ion:trash" class="w-3.5 h-3.5" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Summary / Employees (existing compact tab row with bottom indicator) -->
                    <div class="px-4 pt-1" data-testid="ttp-detail-tabs">
                        <UiTabs v-model="detailTab" :tabs="detailTabs" color="#4aff7a" />
                    </div>

                    <!-- Summary: flat sections separated by subtle dividers -->
                    <div v-if="detailTab === 0" class="px-4 py-4" data-testid="ttp-summary">
                        <section v-for="(section, si) in selected.summarySections" :key="section.id"
                            :class="si > 0 ? 'border-t border-white/10 mt-4 pt-4' : ''"
                            :data-testid="`ttp-section-${section.id}`">
                            <div class="flex items-center gap-2 mb-3">
                                <Icon :name="section.icon" class="text-base text-emerald-300" />
                                <h3 class="text-sm font-semibold text-white/85">{{ section.title }}</h3>
                            </div>

                            <!-- Flag rows (Capture Mode): icon + label list -->
                            <ul v-if="flagRows(section).length" class="flex flex-col gap-1.5">
                                <li v-for="row in flagRows(section)" :key="row.label"
                                    class="flex items-center gap-2 text-sm">
                                    <Icon :name="row.flag ? 'ion:checkmark-circle' : 'ion:close-circle'"
                                        :class="row.flag ? 'text-emerald-300' : 'text-rose-300'" />
                                    <span class="text-white/75">{{ row.label }}</span>
                                </li>
                            </ul>

                            <!-- Value rows: flat label/value pairs in a grid -->
                            <div v-else class="grid grid-cols-2 gap-x-6 gap-y-3">
                                <div v-for="row in valueRows(section)" :key="row.label" class="min-w-0">
                                    <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45 mb-1">
                                        {{ row.label }}
                                    </div>
                                    <div class="text-sm font-medium text-white/90">{{ row.value }}</div>
                                </div>
                            </div>
                        </section>
                    </div>

                    <!-- Employees: read-only list of employees associated with this policy -->
                    <div v-else class="px-4 py-4" data-testid="ttp-employees">
                        <AttendanceTimeTrackingPolicyAssignments :policy="selected" />
                    </div>
                </template>

                <div v-else class="p-8 text-center text-sm text-white/50" data-testid="ttp-detail-empty">
                    Select a policy to view its details.
                </div>
            </div>

            <!-- Right: compact allocation support panel (top-aligned, lightweight) -->
            <div class="rounded-xl border border-white/10 bg-white/5 p-3.5 flex flex-col gap-2"
                data-testid="ttp-allocation-panel">
                <div data-testid="ttp-allocation-coming-soon" class="flex flex-col gap-2">
                    <div class="flex items-center gap-1.5">
                        <Icon name="ion:people-outline" class="text-sm text-emerald-300" />
                        <h3 class="text-sm font-semibold text-white/85">Policy Allocation</h3>
                    </div>
                    <p class="text-xs leading-relaxed text-white/55">
                        Rule-based allocation will be available in a future phase. Assign employees manually from the
                        policy's Employees tab.
                    </p>
                    <span
                        class="self-start rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                        Coming Soon
                    </span>
                </div>
            </div>
        </div>

        <!-- Read-only full policy details (View action) -->
        <AttendanceTimeTrackingPolicyView v-model="viewOpen" :policy="viewPolicy"
            :employee-count="viewPolicy ? (counts[viewPolicy.id] ?? 0) : 0" />

        <!-- Add / Edit Time Tracking Policy wizard (wired to the policy API) -->
        <AttendanceTimeTrackingPolicyWizard v-model="wizardOpen" :editing-policy="editTarget" @saved="onSaved" />

        <!-- Archive confirmation -->
        <UiModal v-model="confirmOpen" :show-header="false" :show-footer="false" width="420px" max-height="80vh">
            <div class="flex flex-col gap-4" data-testid="ttp-archive-confirm">
                <div class="flex items-center gap-2">
                    <Icon name="ion:archive-outline" class="w-5 h-5 text-rose-300" />
                    <h3 class="text-base font-semibold">Archive policy?</h3>
                </div>
                <p class="text-sm text-white/60 leading-relaxed">
                    "{{ selected?.name }}" will be archived and removed from the active list. Existing assignments and
                    history are preserved; the policy can no longer be used for new assignments. Archiving also frees
                    the default slot if it is the default policy.
                </p>
                <div class="flex justify-end gap-3">
                    <UiButton color="#fff" text="Cancel" size="sm" @click="confirmOpen = false" />
                    <UiButton color="#ff6b81" text="Archive" size="sm" :disabled="archiving"
                        data-testid="ttp-archive-confirm-go" @click="performArchive" />
                </div>
            </div>
        </UiModal>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { buildSummarySections, ttpErrorMessage } from '~/utils/timeTrackingPolicy'

const toast = useToast()

const search = ref('')
const selectedId = ref(null)
const detailTab = ref(0)
const actionMenuOpen = ref(false)
const wizardOpen = ref(false)
const viewOpen = ref(false)
const viewPolicy = ref(null) // policy shown in the read-only details modal
const editTarget = ref(null) // policy being edited (null = create)
const confirmOpen = ref(false)
const archiving = ref(false)

const policies = ref([])
const counts = ref({}) // policy id -> assigned employee count
const loading = ref(true)

const detailTabs = [
    { label: 'Summary', icon: 'ion:document-text-outline', testid: 'ttp-tab-summary' },
    { label: 'Employees', icon: 'ion:people-outline', testid: 'ttp-tab-employees' },
]

const statusBadgeClass = (status) => (status === 'ACTIVE'
    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
    : 'border-amber-400/40 bg-amber-500/15 text-amber-200')

/* ------------------------------ API -------------------------------------- */
// Phase 3: ONE request returns the whole policyId -> count map (replaces the
// former N+1 per-policy assignment fetches). Counts come from the backend's
// current-window DISTINCT semantics — never counted client-side.
const loadCounts = async () => {
    const { $api } = useNuxtApp()
    try {
        const { data } = await $api.get('/time-tracking-policies/employee-counts')
        counts.value = data?.counts || {}
    } catch (err) {
        console.error('[ttp] loadCounts:', err)
        counts.value = counts.value || {}
    }
}

const loadPolicies = async () => {
    const { $api } = useNuxtApp()
    loading.value = true
    try {
        const { data } = await $api.get('/time-tracking-policies')
        policies.value = data?.policies || []
        if (!policies.value.some(p => p.id === selectedId.value)) {
            selectedId.value = policies.value[0]?.id || null
        }
        await loadCounts()
    } catch (err) {
        console.error('[ttp] loadPolicies:', err)
        policies.value = []
        toast.error({
            title: 'Failed to load policies',
            message: ttpErrorMessage(err, 'Could not load time tracking policies'),
            timeout: 5000,
        })
    } finally {
        loading.value = false
    }
}

const filteredPolicies = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return policies.value
    return policies.value.filter(p => p.name.toLowerCase().includes(q))
})

const selected = computed(() => {
    const base = policies.value.find(p => p.id === selectedId.value) || null
    if (!base) return null
    // Attach the data-driven summary (same rendering contract as before)
    return { ...base, summarySections: buildSummarySections(base) }
})

const flagRows = (section) => section.rows.filter(r => typeof r.flag === 'boolean')
const valueRows = (section) => section.rows.filter(r => r.value !== undefined)

const selectPolicy = (id) => {
    selectedId.value = id
    detailTab.value = 0
    actionMenuOpen.value = false
}

/* ------------------------------ actions ---------------------------------- */
/** Partial PUT for lifecycle/default actions: echo name/description/is_default
 *  so nothing else changes; omitted sections/sources keep their values. */
const putPartial = async (policy, extra) => {
    const { $api } = useNuxtApp()
    const body = {
        name: policy.name,
        description: policy.description || '',
        is_default: !!policy.is_default,
        ...extra,
    }
    await $api.put(`/time-tracking-policies/${policy.id}`, body)
}

const runAction = async (action) => {
    actionMenuOpen.value = false
    const policy = policies.value.find(p => p.id === selectedId.value)
    if (!policy && action !== 'View') return

    try {
        if (action === 'View') {
            viewPolicy.value = policy
            viewOpen.value = true
            return
        }

        if (action === 'Edit') {
            const { $api } = useNuxtApp()
            const { data } = await $api.get(`/time-tracking-policies/${policy.id}`)
            editTarget.value = data?.policy || null
            wizardOpen.value = true
            return
        }

        if (action === 'Activate' || action === 'Deactivate') {
            const status = action === 'Activate' ? 'ACTIVE' : 'DRAFT'
            await putPartial(policy, { status })
            toast.success({
                title: action === 'Activate' ? 'Policy activated' : 'Policy moved to draft',
                message: `"${policy.name}" is now ${status}.`,
                timeout: 3000,
            })
            await loadPolicies()
            return
        }

        if (action === 'SetDefault') {
            // Backend enforces ONE default per org — a conflicting second
            // default is rejected (409) and surfaced verbatim, never silently
            // overwriting the existing default.
            await putPartial(policy, { is_default: true })
            toast.success({
                title: 'Default policy set',
                message: `"${policy.name}" is now the organization default.`,
                timeout: 3000,
            })
            await loadPolicies()
            return
        }

        if (action === 'Delete') {
            confirmOpen.value = true
        }
    } catch (err) {
        toast.error({
            title: action === 'SetDefault' ? 'Could not set default' : 'Action failed',
            message: ttpErrorMessage(err, `Failed to ${action.toLowerCase()} the policy`),
            timeout: 6000,
        })
    }
}

const performArchive = async () => {
    const policy = policies.value.find(p => p.id === selectedId.value)
    if (!policy) return
    archiving.value = true
    try {
        const { $api } = useNuxtApp()
        await $api.delete(`/time-tracking-policies/${policy.id}`)
        confirmOpen.value = false
        toast.success({
            title: 'Policy archived',
            message: `"${policy.name}" was archived. History and assignments are preserved.`,
            timeout: 3000,
        })
        await loadPolicies()
    } catch (err) {
        toast.error({
            title: 'Archive failed',
            message: ttpErrorMessage(err, 'Could not archive the policy'),
            timeout: 6000,
        })
    } finally {
        archiving.value = false
    }
}

const onSaved = async (policy) => {
    await loadPolicies()
    if (policy?.id) selectedId.value = policy.id
}

// Clear the edit target whenever the wizard closes
watch(wizardOpen, (v) => { if (!v) editTarget.value = null })

const closeActionMenu = () => {
    actionMenuOpen.value = false
}

onMounted(() => {
    loadPolicies()
    document.addEventListener('click', closeActionMenu)
})
onBeforeUnmount(() => document.removeEventListener('click', closeActionMenu))
</script>
