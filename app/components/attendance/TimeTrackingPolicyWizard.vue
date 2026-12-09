<template>
    <UiModal v-model="open" :show-header="false" :show-footer="false"
        :width="completed ? '1160px' : '560px'" max-height="88vh">
        <!-- ============ WIZARD MODE ============ -->
        <div v-if="!completed" class="flex flex-col items-center text-center gap-5" data-testid="ttp-wizard">
            <!-- Header: back | centered title | close -->
            <div class="w-full flex items-center justify-between">
                <button v-if="step > 1" type="button" data-testid="ttp-wizard-back" aria-label="Back"
                    class="p-2 -ml-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                    @click="goBack">
                    <Icon name="ion:arrow-back" class="w-5 h-5" />
                </button>
                <span v-else class="w-9 h-9" aria-hidden="true"></span>

                <h2 data-testid="ttp-wizard-title" class="text-base md:text-lg font-semibold">
                    Get started with attendance capture
                </h2>

                <button type="button" data-testid="ttp-wizard-close" aria-label="Close"
                    class="p-2 -mr-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                    @click="open = false">
                    <Icon name="lucide:x" class="w-5 h-5" />
                </button>
            </div>

            <!-- Progress indicator (path-aware: 2 for bio-metric path, 3 for web path) -->
            <div data-testid="ttp-wizard-progress" role="progressbar" class="flex gap-1.5 w-44">
                <span v-for="i in totalSteps" :key="i" class="h-1.5 flex-1 rounded-full transition-colors"
                    :class="i <= step ? 'bg-[#4aff7a]' : 'bg-white/15'" />
            </div>

            <!-- Contextual icon -->
            <div class="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-center">
                <Icon :name="stepIcon" class="w-8 h-8 text-emerald-300" />
            </div>

            <!-- Question + supporting text -->
            <div class="flex flex-col gap-2">
                <h3 data-testid="ttp-wizard-question" class="text-lg md:text-xl font-semibold">{{ question }}</h3>
                <p v-if="support" data-testid="ttp-wizard-support" class="text-sm text-white/55 max-w-md">{{ support }}</p>
            </div>

            <!-- Step body -->
            <div class="w-full">
                <!-- Yes / No choices (bio-metric step + remote work step) -->
                <div v-if="isChoiceStep" class="flex justify-center gap-3">
                    <button type="button" data-testid="ttp-wizard-option-yes"
                        class="min-w-[7.5rem] px-6 py-3 rounded-xl border text-sm font-semibold transition-colors"
                        :class="choiceValue === true ? selectedChoiceClass : idleChoiceClass"
                        @click="setChoice(true)">
                        Yes
                    </button>
                    <button type="button" data-testid="ttp-wizard-option-no"
                        class="min-w-[7.5rem] px-6 py-3 rounded-xl border text-sm font-semibold transition-colors"
                        :class="choiceValue === false ? selectedChoiceClass : idleChoiceClass"
                        @click="setChoice(false)">
                        No
                    </button>
                </div>

                <!-- Capture method: Web card only -->
                <div v-else class="max-w-md mx-auto">
                    <button type="button" data-testid="ttp-wizard-card-web"
                        class="w-full text-left rounded-xl border p-4 flex items-center gap-3 transition-colors"
                        :class="captureMethod === 'WEB' ? selectedChoiceClass : idleChoiceClass"
                        @click="captureMethod = 'WEB'">
                        <span class="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                            <Icon name="ion:globe-outline" class="w-5 h-5 text-emerald-300" />
                        </span>
                        <span class="flex-1 min-w-0">
                            <span class="block text-sm font-semibold">Web</span>
                            <span class="block text-xs text-white/55 mt-0.5">Useful when you have employees working in office location.</span>
                        </span>
                        <span class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                            :class="captureMethod === 'WEB' ? 'border-emerald-400 bg-emerald-400 text-[#0b0f14]' : 'border-white/25'">
                            <Icon v-if="captureMethod === 'WEB'" name="ion:checkmark" class="w-3.5 h-3.5" />
                        </span>
                    </button>
                </div>
            </div>

            <!-- Continue (explicit — selection alone never auto-advances) -->
            <UiButton data-testid="ttp-wizard-continue" color="#4aff7a" text="Continue"
                class="min-w-[9rem]" :disabled="!canContinue" @click="goNext" />
        </div>

        <!-- ============ CONFIGURATION SHELL ============ -->
        <div v-else class="flex flex-col gap-4 sm:min-h-[720px]" data-testid="ttp-wizard-shell">
            <div class="flex items-start justify-between gap-4">
                <div class="min-w-0 flex-1">
                    <h2 data-testid="ttp-wizard-title" class="text-base md:text-lg font-semibold">
                        Time Tracking Policy Configuration
                    </h2>
                    <label class="block text-xs text-white/55 mt-2" for="ttp-policy-name">Name this time tracking
                        policy</label>
                    <input id="ttp-policy-name" v-model="policyName" type="text"
                        data-testid="ttp-config-name" placeholder="e.g. General Capture Scheme"
                        class="mt-1 w-full max-w-sm rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-emerald-400/50" />
                </div>
                <button type="button" data-testid="ttp-wizard-close" aria-label="Close"
                    class="p-2 -mr-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                    @click="open = false">
                    <Icon name="lucide:x" class="w-5 h-5" />
                </button>
            </div>

            <div class="flex flex-col sm:flex-row gap-4 min-h-[280px]">
                <!-- Derived sidebar: captureMethod + remoteWork -> items -->
                <aside data-testid="ttp-config-sidebar"
                    class="sm:w-[190px] shrink-0 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible">
                    <button v-for="(item, i) in configItems" :key="item" type="button"
                        data-testid="ttp-config-item" :data-item="item"
                        class="flex items-center gap-2 px-3 py-2.5 rounded-lg border-l-2 text-sm font-medium text-left whitespace-nowrap transition-colors"
                        :class="i === activeItem
                            ? 'bg-emerald-500/15 border-l-emerald-400 text-white'
                            : 'border-l-transparent text-white/60 hover:bg-white/5 hover:text-white'"
                        @click="requestNavigate(i)">
                        <Icon name="ion:settings-outline" class="w-4 h-4 shrink-0"
                            :class="i === activeItem ? 'text-emerald-300' : 'text-white/40'" />
                        {{ item }}
                    </button>
                </aside>

                <!-- Real configuration screens (Remote Work / Web Clock-in) -->
                <AttendanceTimeTrackingConfigScreens v-if="isConfigItem && activeScreen !== 'bio'"
                    :screen="activeScreen" :config="config" />

                <!-- Bio-metric capture: device-based punches (no extra config
                     section is stored — the sources[] flag is the switch). -->
                <div v-else-if="activeScreen === 'bio'" data-testid="ttp-config-content"
                    class="flex-1 rounded-xl border border-white/10 bg-white/5 p-5 flex flex-col gap-3 min-h-[220px]">
                    <div class="flex items-center gap-2">
                        <Icon name="ion:finger-print" class="w-6 h-6 text-emerald-300" />
                        <h3 class="text-base font-semibold">Bio-metric capture</h3>
                    </div>
                    <p class="text-sm text-white/60 leading-relaxed" data-testid="ttp-config-placeholder">
                        Employees punch in and out on registered biometric devices. Device access is
                        managed from the <span class="text-emerald-300 font-medium">Biometric</span> tab of Time Attend.
                    </p>
                    <div class="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-100/85">
                        Saving enables <span class="font-semibold">BIO_METRIC</span> for this policy. The policy must be
                        <span class="font-semibold">ACTIVE</span> and assigned to employees (or set as the organization
                        default) before device punches are accepted.
                    </div>
                </div>

                <!-- No configuration screen available -->
                <div v-else data-testid="ttp-config-content"
                    class="flex-1 rounded-xl border border-white/10 bg-white/5 p-5 flex flex-col items-center justify-center gap-2 text-center min-h-[220px]">
                    <Icon name="ion:construct-outline" class="w-8 h-8 text-emerald-300/80" />
                    <h3 class="text-base font-semibold">{{ configItems[activeItem] }}</h3>
                    <p class="text-sm text-white/55" data-testid="ttp-config-placeholder">
                        Configuration will be implemented in the next phase.
                    </p>
                </div>
            </div>

            <!-- Footer actions (configuration screens only) -->
            <div v-if="isConfigItem" class="flex justify-end gap-3 pt-3 border-t border-white/10 mt-auto">
                <UiButton data-testid="ttp-config-discard" color="#fff" text="Discard Changes" size="sm"
                    @click="discardConfig" />
                <UiButton data-testid="ttp-config-save" color="#4aff7a" :text="saveLabel" size="sm"
                    :disabled="saving" @click="saveConfig()" />
            </div>
        </div>
    </UiModal>

    <!-- ============ UNSAVED-CHANGES GUARD (section navigation) ============ -->
    <UiModal v-model="confirmNavOpen" :show-header="false" :show-footer="false" width="420px" max-height="80vh">
        <div class="flex flex-col gap-4" data-testid="ttp-unsaved-confirm">
            <div class="flex items-center gap-2">
                <Icon name="lucide:alert-triangle" class="w-5 h-5 text-amber-300" />
                <h3 class="text-base font-semibold text-amber-100" data-testid="ttp-unsaved-title">Unsaved changes</h3>
            </div>
            <div class="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3.5 py-3">
                <p class="text-sm text-amber-50/90 leading-relaxed" data-testid="ttp-unsaved-message">
                    You have unsaved changes in this section. Do you want to save them before continuing?
                </p>
            </div>
            <div class="flex flex-wrap justify-end gap-3">
                <UiButton data-testid="ttp-unsaved-cancel" color="#fff" text="Cancel" size="sm"
                    :disabled="saving" @click="cancelPendingNav" />
                <UiButton data-testid="ttp-unsaved-discard" color="#fff" text="Discard Changes" size="sm"
                    :disabled="saving" @click="discardAndContinue" />
                <UiButton data-testid="ttp-unsaved-save" color="#4aff7a" text="Save &amp; Continue" size="sm"
                    :disabled="saving" @click="saveAndContinue" />
            </div>
        </div>
    </UiModal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import {
    normalizeTimeTrackingPolicy,
    sourcesFromWizard,
    policyToWizardState,
    ttpErrorMessage,
} from '~/utils/timeTrackingPolicy'

const toast = useToast()

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    // When set, the wizard edits this existing policy (hydrate -> normalize -> PUT)
    editingPolicy: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const open = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v),
})

// ---- wizard step state (UI navigation; the ANSWERS map to sources[] on save) ----
const step = ref(1)
const bioMetric = ref(null)      // true | false | null
const captureMethod = ref(null)  // 'WEB' | null
const remoteWork = ref(null)     // true | false | null
const completed = ref(false)
const activeItem = ref(0)

// ---- configuration state (normalized into the five backend sections on Save) ----
const defaultConfig = () => ({
    workFromHome: false,
    onDuty: false,

    // Remote Work — WFH body (-> remoteConfig)
    workFromHomeMaxDaysEnabled: false,
    workFromHomeMaxDays: '',
    workFromHomeFrequency: 'Week',
    workFromHomeProrateEnabled: false,
    workFromHomeProrateBasis: 'Joining date',
    workFromHomeHalfDay: false,
    workFromHomeHourly: false,
    workFromHomePriorNoticeEnabled: false,
    workFromHomePriorNoticeDays: '',
    workFromHomeApprovalEnabled: false,
    workFromHomeApprovalThreshold: '',
    workFromHomeApprovalFrequency: 'Week',
    workFromHomeLimitEnabled: false,
    workFromHomeApplicationWindowEnabled: false,
    workFromHomeApplicationWindowDays: '',
    workFromHomePastDateEnabled: false,
    workFromHomePastDateCutoff: '10th',
    workFromHomeDaysEnabled: false,
    workFromHomeAllowedDays: [],

    // Remote Work — On-duty body (-> remoteConfig)
    onDutyMaxDaysEnabled: false,
    onDutyMaxDays: '',
    onDutyFrequency: 'Week',
    onDutyHalfDay: false,
    onDutyHourly: false,
    onDutyPriorNoticeEnabled: false,
    onDutyPriorNoticeDays: '',
    onDutyApprovalEnabled: false,
    onDutyApprovalThreshold: '',
    onDutyApprovalFrequency: 'Week',
    onDutyLimitEnabled: false,
    onDutyApplicationWindowEnabled: false,
    onDutyApplicationWindowDays: '',
    onDutyPastDateEnabled: false,
    onDutyPastDateCutoff: '10th',
    onDutyReasonRequired: false,
    onDutyReasons: [], // admin-configured reason options (-> remoteConfig)

    // Remote Work — Additional Settings (-> remoteConfig; real business rules,
    // apply to WFH AND On-duty; remoteAdditionalSettingsExpanded is UI-only
    // accordion state and is never sent to the backend)
    remoteAdditionalSettingsExpanded: false,
    remoteAdditionalRestrictionEnabled: false,
    remoteAdditionalRestrictionType: 'Holidays & Weekly Offs',
    remoteAdditionalAttachmentRequired: false,
    remoteAdditionalAdvanceLimitEnabled: false,
    remoteAdditionalAdvanceLimitDays: '',
    remoteAdditionalClockInOutEnabled: false,
    webClockIn: true, // Web capture method was chosen in the wizard
    firstClockInCommentRequired: false,
    ipRestrictionEnabled: false,
    selectedIpNetworkIds: [], // selected Organization IP network IDs (-> webConfig)

    // Regularise — Adjustment + Regularisation (-> regularisationConfig)
    attendanceAdjustmentEnabled: false,
    attendanceAdjustmentMode: 'add/edit all logs',
    attendanceAdjustmentFrequencyEnabled: false,
    attendanceAdjustmentTimes: '',
    attendanceAdjustmentFrequency: 'Week',
    adjustmentDaysAfterIncidentEnabled: false,
    adjustmentDaysAfterIncident: '',
    pastDateCutoffEnabled: false,
    pastDateCutoffDay: '10th',
    attendanceRegularisationEnabled: false,
    attendanceRegularisationMode: 'add/edit all logs',
    attendanceRegularisationFrequencyEnabled: false,
    attendanceRegularisationTimes: '',
    attendanceRegularisationFrequency: 'Week',
    attendanceRegularisationDaysAfterIncidentEnabled: false,
    attendanceRegularisationDaysAfterIncident: '',
    attendanceRegularisationPastDateCutoffEnabled: false,
    attendanceRegularisationPastDateCutoff: '10th',
    attendanceRegularisationReasonRequired: false,
    attendanceRegularisationReasons: [], // admin-configured reason options (-> regularisationConfig)

    // Regularise — Partial Day (-> regularisationConfig)
    partialDayEnabled: false,
    partialDayLimitMode: 'Minutes',
    partialDayDuration: '',
    partialDayTimes: '',
    partialDayPeriod: '',
    partialDayLateEnabled: false,
    partialDayLateValue: '',
    partialDayEarlyEnabled: false,
    partialDayEarlyValue: '',
    partialDayAbsenceEnabled: false,
    partialDayAbsenceValue: '',
    partialDayCommentRequired: false,
    partialDayAdvanceEnabled: false,
    partialDayAdvanceDays: '',
    partialDayPastDatedAllowed: false,

    // Mandatory Approval (-> approvalConfig; visible only while
    // attendanceAdjustmentEnabled is true)
    mandatoryApprovalEnabled: false,
    mandatoryApprovalThreshold: 0,
    mandatoryApprovalFrequency: 'Week',
    mandatoryApprovalLevels: [{ id: 1, assignees: [] }],
    mandatoryApprovalAutoApproveMissing: false,
    mandatoryApprovalDailyDigest: false,
})
const config = reactive(defaultConfig())
const policyName = ref('')
// One policy for the whole wizard session: null on create until the first
// section save POSTs the DRAFT; the existing policy id when editing.
const policyId = ref(null)

// ---- unsaved-changes tracking (per section; normalized snapshots) ----------
// One snapshot per persisted section group: 'remote' | 'web' |
// 'regularisation' (approval travels together with regularisation — the
// regularise screen saves both, so both live in its snapshot). Snapshots are
// STABLE SERIALIZATIONS of the canonical section payload (the exact
// normalizeTimeTrackingPolicy() output a section save persists), so key
// ordering, Vue proxies and UI-only presentation state (e.g. the Additional
// Settings accordion) can never produce a false dirty flag. Opening the
// wizard snapshots the hydrated (edit) or default (create) state, which by
// construction makes a freshly opened section CLEAN.
const SECTION_KEY_BY_SCREEN = { remote: 'remote', web: 'web', bio: 'capture', regularise: 'regularisation' }
const savedSnapshots = reactive({ remote: null, web: null, capture: null, regularisation: null })

// Key-order-independent JSON: objects serialize with sorted keys, arrays keep
// their actual order (array order is meaningful and compared by value).
const stableJson = (value) => {
    if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
    if (value && typeof value === 'object') {
        const keys = Object.keys(value).sort()
        return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(',')}}`
    }
    const json = JSON.stringify(value)
    return json === undefined ? 'null' : json
}

// Snapshot of the section(s) a screen persists, from an already-normalized
// body (the exact payload a save sends).
const snapshotOf = (screen, body) => {
    if (screen === 'remote') return stableJson({ remote: body.remote })
    if (screen === 'web') return stableJson({ web: body.web })
    if (screen === 'bio') return stableJson({ capture: body.capture })
    return stableJson({ regularisation: body.regularisation, approval: body.approval })
}

// Current on-screen state of a section as a comparable snapshot string.
const snapshotNow = (screen) =>
    snapshotOf(screen, normalizeTimeTrackingPolicy({ name: 'snapshot', sources: [], config }))

const refreshSectionSnapshots = () => {
    savedSnapshots.remote = snapshotNow('remote')
    savedSnapshots.web = snapshotNow('web')
    savedSnapshots.capture = snapshotNow('bio')
    savedSnapshots.regularisation = snapshotNow('regularise')
}

const resetConfig = () => {
    Object.assign(config, defaultConfig())
    policyName.value = ''
}

const resetState = () => {
    step.value = 1
    bioMetric.value = null
    captureMethod.value = null
    remoteWork.value = null
    completed.value = false
    activeItem.value = 0
    policyId.value = null
    resetConfig()
}

// Reset whenever the wizard is closed (X, backdrop click, or parent close).
// On open: fresh state, then hydrate from editingPolicy when present.
watch(() => props.modelValue, (v) => {
    confirmNavOpen.value = false // never carry the unsaved-changes dialog across cycles
    resetState()
    if (v && props.editingPolicy) {
        const state = policyToWizardState(props.editingPolicy, defaultConfig())
        policyName.value = state.name
        policyId.value = props.editingPolicy.id || null
        step.value = 1
        bioMetric.value = state.steps.bioMetric
        captureMethod.value = state.steps.captureMethod
        remoteWork.value = state.steps.remoteWork
        Object.assign(config, state.config)
    }
    // Pristine baseline: the hydrated (edit) or default (create) state is the
    // last saved state — opening the wizard never marks a section dirty.
    refreshSectionSnapshots()
})

const selectedChoiceClass = 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
const idleChoiceClass = 'border-white/15 text-white/80 hover:bg-white/5 hover:border-white/25'

// ---- derived step ----
const stepType = computed(() => {
    if (step.value === 1) return 'bio' // bio-metric question
    if (bioMetric.value === false) return step.value === 2 ? 'capture' : 'remote'
    return 'remote' // remote-work question (both paths)
})

const choiceValue = computed(() => (step.value === 1 ? bioMetric.value : remoteWork.value))

const question = computed(() => {
    if (stepType.value === 'capture') return 'How do you capture attendance?'
    if (stepType.value === 'remote') return 'Do your employees work remotely?'
    return 'Do you capture attendance via bio-metric devices?'
})
// 'bio' and 'remote' steps are both Yes/No choice steps; 'capture' renders the Web card
const isChoiceStep = computed(() => stepType.value !== 'capture')

const support = computed(() => {
    if (stepType.value === 'capture') return ''
    if (stepType.value === 'remote') {
        return 'Remote work is when an employee works from places like home, client location, etc. instead of office.'
    }
    return 'Attendance will be captured through bio-metric devices set at your location.'
})

const stepIcon = computed(() => {
    if (stepType.value === 'capture') return 'ion:globe-outline'
    if (stepType.value === 'remote') return 'ion:location-outline'
    return 'ion:finger-print'
})

// Progress reflects the actual path: bio-metric = 2 steps, web = 3 steps
const totalSteps = computed(() => (bioMetric.value === true ? 2 : 3))

const canContinue = computed(() => {
    if (stepType.value === 'capture') return captureMethod.value === 'WEB'
    return choiceValue.value !== null
})

const setChoice = (value) => {
    if (step.value === 1) {
        bioMetric.value = value
        // Keep an already-configured Web capture method (e.g. hydrated from an
        // existing policy) so enabling bio-metric does not silently disable
        // web clock-in. On a fresh create captureMethod is null anyway.
    } else {
        remoteWork.value = value
    }
}

const goNext = () => {
    if (!canContinue.value) return
    if (stepType.value === 'capture') { step.value = 3; return }
    if (stepType.value === 'bio') { step.value = 2; return }
    completed.value = true
    activeItem.value = 0
}

const goBack = () => {
    if (step.value > 1) step.value -= 1
}

// ---- temporary configuration sidebar (derived, single implementation) ----
const configItems = computed(() => {
    const items = []
    if (remoteWork.value === true) items.push('Remote Work')
    items.push(bioMetric.value === true ? 'Bio-metric' : 'Web Clock-in')
    items.push('Regularisation')
    return items
})

// ---- configuration screens (this phase) vs placeholders (future phases) ----
const screenForItem = (item) =>
    (item === 'Remote Work' ? 'remote'
        : item === 'Web Clock-in' ? 'web'
            : item === 'Bio-metric' ? 'bio'
                : item === 'Regularisation' ? 'regularise'
                    : null)
const activeScreen = computed(() => screenForItem(configItems.value[activeItem.value]))
const isConfigItem = computed(() => activeScreen.value !== null)

// Next sidebar item that has a real configuration screen (skips placeholders
// such as Bio-metric); -1 when the active item is the last config screen.
const nextConfigIndex = () => {
    for (let i = activeItem.value + 1; i < configItems.value.length; i++) {
        if (screenForItem(configItems.value[i])) return i
    }
    return -1
}
// Footer button: "Save & Continue" advances, the final config screen "Save" finishes.
const saveLabel = computed(() => (nextConfigIndex() >= 0 ? 'Save & Continue' : 'Save'))

// ---- Save: SECTION-BY-SECTION persistence (one policy per session) ----
// CREATE: the first successful save POSTs a legitimate DRAFT (name +
// description + sources only — sections default server-side), stores its
// policyId for the remainder of the session, then PUTs ONLY the active
// screen's section to /sections/:section. EDIT: policyId is the existing
// policy; root identity (name/description) is synced through the full PUT
// only when it actually changed — section endpoints never touch root fields.
// Every save preserves all other sections server-side.
const saving = ref(false)

const saveConfig = async (navTo = null) => {
    // Reuse the existing `saving` guard: a rapid second click must never fire
    // a duplicate section-save request or navigate twice.
    if (saving.value) return false
    const name = String(policyName.value || '').trim()
    if (!name) {
        toast.error({
            title: 'Name required',
            message: 'Give this time tracking policy a name before saving.',
            timeout: 4000,
        })
        return false
    }

    const sources = sourcesFromWizard({
        bioMetric: bioMetric.value,
        captureMethod: captureMethod.value,
        remoteWork: remoteWork.value,
    })
    if (!sources.length) {
        toast.error({
            title: 'Source required',
            message: 'At least one attendance source must be selected.',
            timeout: 4000,
        })
        return false
    }

    const editing = props.editingPolicy
    const body = normalizeTimeTrackingPolicy({
        name,
        description: editing ? (editing.description || '') : '',
        status: editing ? '' : 'DRAFT',
        isDefault: editing ? !!editing.is_default : false,
        sources,
        config,
    })

    // The footer/dialog only ever save for real config screens; this is the
    // section this save persists (the regularise screen also carries approvalConfig).
    const screen = activeScreen.value
    if (!screen) return false

    // Conditional configuration rules (mirror the backend schema) — fast UX
    // feedback before the request, scoped to the section being saved; blank
    // reason drafts were already trimmed by normalizeTimeTrackingPolicy().
    if (screen === 'remote' && body.remote.workFromHomeDaysEnabled && !body.remote.workFromHomeAllowedDays.length) {
        toast.error({
            title: 'Allowed days required',
            message: 'Select at least one day.',
            timeout: 4000,
        })
        return false
    }
    if (screen === 'remote' && body.remote.onDutyReasonRequired) {
        if (!body.remote.onDutyReasons.length) {
            toast.error({
                title: 'On-duty reasons required',
                message: 'Add at least one On-duty reason.',
                timeout: 4000,
            })
            return false
        }
        if (new Set(body.remote.onDutyReasons).size !== body.remote.onDutyReasons.length) {
            toast.error({
                title: 'Duplicate reasons',
                message: 'On-duty reasons must be unique.',
                timeout: 4000,
            })
            return false
        }
    }
    if (screen === 'regularise' && body.regularisation.attendanceRegularisationReasonRequired) {
        if (!body.regularisation.attendanceRegularisationReasons.length) {
            toast.error({
                title: 'Reasons required',
                message: 'Add at least one regularisation reason.',
                timeout: 4000,
            })
            return false
        }
        if (
            new Set(body.regularisation.attendanceRegularisationReasons).size !==
            body.regularisation.attendanceRegularisationReasons.length
        ) {
            toast.error({
                title: 'Duplicate reasons',
                message: 'Regularisation reasons must be unique.',
                timeout: 4000,
            })
            return false
        }
    }

    saving.value = true
    try {
        const { $api } = useNuxtApp()
        const base = '/time-tracking-policies'

        // 1) Root identity sync (EDIT only): full PUT with sections omitted.
        //    `sources` MUST be included — otherwise changing the Bio-metric /
        //    Web / Remote answers in the wizard silently fails to persist.
        //    Section endpoints never touch root fields or sources.
        if (editing) {
            await $api.put(`${base}/${policyId.value}`, {
                name,
                description: body.description,
                is_default: !!editing.is_default,
                sources,
            })
        }

        // 2) Create the DRAFT once — the id is kept for the rest of the
        //    session; later saves never create another policy.
        if (!policyId.value) {
            const { data } = await $api.post(base, {
                name,
                description: body.description,
                is_default: false,
                sources,
            })
            policyId.value = data?.policy?.id || null
            if (!policyId.value) throw new Error('Policy creation returned no id')
        }

        // 3) Persist ONLY this screen's section(s); other sections and root
        //    fields are preserved by the endpoint (single-section update).
        const putSection = async (section, payload) =>
            (await $api.put(`${base}/${policyId.value}/sections/${section}`, payload)).data
        let saved = null
        if (screen === 'bio') {
            // Sources are the biometric switch; the capture section is an
            // intentionally empty strict object on the backend.
            saved = await putSection('capture', body.capture)
        } else if (screen === 'remote') {
            saved = await putSection('remote', body.remote)
        } else if (screen === 'web') {
            saved = await putSection('web', body.web)
        } else {
            // Regularisation screen owns regularisationConfig + approvalConfig.
            await putSection('regularisation', body.regularisation)
            saved = await putSection('approval', body.approval)
        }

        // 4) Saved snapshot: the canonical payload that was JUST persisted
        //    (taken from `body`, not from live state, so values typed while
        //    the request was in flight keep the section correctly DIRTY).
        savedSnapshots[SECTION_KEY_BY_SCREEN[screen]] = snapshotOf(screen, body)

        // 5) Navigate: an explicit destination (unsaved-changes dialog) wins;
        //    otherwise Save & Continue advances to the next config screen and
        //    the FINAL config screen finishes with the existing close/saved UX.
        const savedItem = configItems.value[activeItem.value]
        if (navTo !== null && navTo !== undefined) {
            activeItem.value = navTo
            toast.success({
                title: 'Section saved',
                message: `"${name}" ${savedItem} configuration was saved.`,
                timeout: 3000,
            })
            return true
        }
        const next = nextConfigIndex()
        if (next >= 0) {
            activeItem.value = next
            toast.success({
                title: 'Section saved',
                message: `"${name}" ${savedItem} configuration was saved.`,
                timeout: 3000,
            })
        } else {
            const savedPolicy = saved?.policy
            toast.success({
                title: editing ? 'Policy updated' : 'Policy created',
                message: `"${name}" was saved${savedPolicy?.status ? ` as ${savedPolicy.status}` : ''}.`,
                timeout: 3000,
            })
            emit('saved', savedPolicy || null)
            open.value = false // closes + resets via the open watcher
        }
        return true
    } catch (err) {
        // Stay on the current section with entered values intact and the same
        // policyId — never advance or create another policy after a failure.
        // The unsaved-changes dialog also stays open with its destination
        // preserved, so the user can retry or cancel.
        toast.error({
            title: editing ? 'Update failed' : 'Create failed',
            message: ttpErrorMessage(err, 'Failed to save the time tracking policy'),
            timeout: 6000,
        })
        return false
    } finally {
        saving.value = false
    }
}

// Discard: create -> reset to defaults; edit -> restore the SAVED policy values
const discardConfig = () => {
    if (props.editingPolicy) {
        const state = policyToWizardState(props.editingPolicy, defaultConfig())
        policyName.value = state.name
        Object.assign(config, state.config)
        toast.info({ title: 'Changes discarded', message: 'Restored the saved policy configuration.', timeout: 2500 })
    } else {
        resetConfig()
    }
    // Discarded state == last saved state for every section => all clean.
    refreshSectionSnapshots()
}

// ---- section navigation guard (unsaved changes) ----------------------------
// The sidebar is the only path between configuration sections. A section is
// DIRTY when its canonical payload differs from its last saved/hydrated
// snapshot; navigating away from a DIRTY section opens the confirmation
// dialog instead of switching immediately. The requested destination is
// remembered until Save / Discard / Cancel resolves it.
const pendingNav = ref(null)      // requested destination sidebar index
const confirmNavOpen = ref(false)

// Cancel and backdrop-close always clear the stored destination.
watch(confirmNavOpen, (v) => { if (!v) pendingNav.value = null })

const isCurrentSectionDirty = computed(() => {
    const screen = activeScreen.value
    if (!screen) return false
    const saved = savedSnapshots[SECTION_KEY_BY_SCREEN[screen]]
    if (saved === null || saved === undefined) return false // no snapshot yet => clean
    return snapshotNow(screen) !== saved
})

const requestNavigate = (i) => {
    if (i === activeItem.value) return // same item: nothing to guard
    if (saving.value || confirmNavOpen.value) return // never navigate mid-save/dialog
    if (!isCurrentSectionDirty.value) {
        activeItem.value = i // CLEAN: navigate immediately, as before
        return
    }
    pendingNav.value = i // DIRTY: remember where the user wanted to go
    confirmNavOpen.value = true
}

const cancelPendingNav = () => {
    confirmNavOpen.value = false // the watch above clears pendingNav
}

// Discard Changes: restore THIS section from its last saved snapshot (other
// sections and the policy name are untouched), mark it clean, then continue
// to the originally requested destination.
const discardAndContinue = () => {
    const screen = activeScreen.value
    const dest = pendingNav.value
    const saved = screen ? savedSnapshots[SECTION_KEY_BY_SCREEN[screen]] : null
    if (saved !== null && saved !== undefined) {
        const parsed = JSON.parse(saved) // { remote | web | regularisation (+ approval) }
        for (const sectionPayload of Object.values(parsed)) {
            for (const k of Object.keys(sectionPayload)) config[k] = sectionPayload[k]
        }
    }
    confirmNavOpen.value = false // the watch above clears pendingNav
    if (dest !== null && dest !== undefined) activeItem.value = dest
}

// Save & Continue: run the EXISTING section save for the current screen and
// continue to the requested destination only on success. On failure
// saveConfig() has toasted the error and this dialog stays open — entered
// values and the DIRTY state are preserved and the destination is not lost.
const saveAndContinue = async () => {
    const dest = pendingNav.value
    const ok = await saveConfig(dest)
    if (ok) confirmNavOpen.value = false // the watch above clears pendingNav
}
</script>
