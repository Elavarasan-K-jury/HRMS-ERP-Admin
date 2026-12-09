<template>
    <Teleport to="body">
        <Transition name="reg-slide">
            <div v-if="isOpen" class="fixed inset-0 z-[140] flex justify-end bg-black/60 backdrop-blur-sm"
                @click.self="close">
                <section ref="panelRef" role="dialog" aria-modal="true" aria-labelledby="regularisation-title"
                    tabindex="-1" @keydown="onPanelKeydown"
                    class="reg-panel relative flex h-[100dvh] w-screen flex-col overflow-hidden border-l border-white/15 bg-[#0F1B2A]/90 backdrop-blur-2xl text-white shadow-[-24px_0_80px_rgba(0,0,0,0.7)] outline-none min-[480px]:h-full min-[480px]:w-[448px] min-[480px]:max-w-[100vw]">
                    <!-- Sticky header -->
                    <header
                        class="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/15 bg-[#0F1B2A]/80 backdrop-blur-2xl px-5 py-4">
                        <h2 id="regularisation-title" class="text-xl font-medium leading-tight text-white/90">
                            Request Attendance Regularization
                        </h2>
                        <button type="button" aria-label="Close" @click="close"
                            class="shrink-0 rounded p-1 text-white/50 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
                            <Icon name="lucide:x" class="h-5 w-5" />
                        </button>
                    </header>

                    <!-- Scrollable body -->
                    <div class="reg-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                        <!-- Meta row -->
                        <div>
                            <div class="grid grid-cols-2 gap-4">
                                <div class="min-w-0">
                                    <p class="text-[11px] text-white/45">Selected date</p>
                                    <p class="mt-1 truncate text-lg text-white/90" data-testid="reg-selected-date">
                                        {{ selectedDate || '—' }}
                                    </p>
                                </div>
                                <div class="min-w-0 text-right">
                                    <p class="text-[11px] text-white/45">Shift timings</p>
                                    <p class="mt-1 truncate text-lg text-white/90" data-testid="reg-shift-timings">
                                        {{ shiftLabel }}
                                    </p>
                                </div>
                            </div>
                            <div class="mt-4 border-t border-white/15" />
                        </div>

                        <!-- Mode radio -->
                        <label class="flex cursor-pointer items-start gap-3">
                            <input v-model="selectedMode" type="radio" value="ADJUST_LOGS" class="sr-only" />
                            <span class="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition"
                                :class="selectedMode === 'ADJUST_LOGS' ? 'border-brand-400' : 'border-white/30'">
                                <span v-if="selectedMode === 'ADJUST_LOGS'" class="h-2 w-2 rounded-full bg-brand-400" />
                            </span>
                            <span class="text-sm leading-snug text-white/85">
                                Add/update time entries to adjust attendance logs.
                            </span>
                        </label>

                        <!-- Remaining balance -->
                        <div class="flex flex-wrap items-center gap-2 text-sm">
                            <Icon name="lucide:info" class="h-4 w-4 shrink-0 text-white/40" />
                            <span class="text-white/45">Remaining balance:</span>
                            <span class="font-semibold text-white/90" data-testid="reg-remaining-balance">
                                {{ remainingBalance }} requests
                            </span>
                            <button type="button" @click="onViewDetailsClick"
                                class="ml-auto text-brand-400 underline underline-offset-2 transition hover:text-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
                                View Details
                            </button>
                        </div>
                        <p v-if="noBalance" class="-mt-3 text-xs text-rose-300">
                            No regularization requests remaining
                        </p>

                        <p class="text-xs leading-relaxed text-white/45">
                            Click and select time stamp box that you would like to adjust and make changes to the time
                        </p>

                        <!-- Attendance adjustment -->
                        <div>
                            <h3 class="text-sm font-semibold text-white/90">Attendance Adjustment</h3>
                            <UiButton class="mt-3" color="#5BA8E0" size="sm" rounded="md" text="Add Log"
                                prepend-icon="lucide:plus" :fill-opacity="0" :frost-opacity="0" :glow="0"
                                :border-opacity="0.9" :blur="0" data-testid="reg-add-log" @click="addLog" />
                        </div>

                        <!-- One group per log source -->
                        <div v-for="group in groups" :key="group.id" class="space-y-3">
                            <h4 class="text-sm font-medium text-white/80">{{ group.label }}</h4>

                            <div v-for="log in group.logs" :key="log.id" class="flex flex-wrap items-center gap-2">
                                <Icon name="lucide:arrow-down-left"
                                    class="h-4 w-4 shrink-0 text-emerald-400" />
                                <div class="relative">
                                    <button type="button" :aria-label="`Edit in time for ${group.label}`"
                                        class="time-chip" :class="log.inTime ? 'time-chip--set' : 'time-chip--missing'"
                                        :data-testid="`reg-in-${log.id}`" @click="openPicker(log, 'inTime')">
                                        {{ log.inTime ? displayTime(log.inTime) : 'MISSING' }}
                                    </button>
                                    <div v-if="isPicking(log, 'inTime')" class="time-popover"
                                        @click.stop>
                                        <FormInput :model-value="log.inTime || ''" type="time"
                                            color="#ffffff" size="sm" rounded="md" :clearable="false"
                                            :full-width="false" width="124px" :fill-opacity="0.04"
                                            :border-opacity="0.5" :blur="0" :aria-label="`Pick in time for ${group.label}`"
                                            @update:model-value="setPickedTime(log, 'inTime', $event)"
                                            @enter="closePicker" />
                                        <button type="button" class="time-popover__done" @click="closePicker">Done</button>
                                    </div>
                                </div>

                                <Icon name="lucide:arrow-up-right" class="h-4 w-4 shrink-0 text-rose-400" />
                                <div class="relative">
                                    <button type="button" :aria-label="`Edit out time for ${group.label}`"
                                        class="time-chip" :class="log.outTime ? 'time-chip--set' : 'time-chip--missing'"
                                        :data-testid="`reg-out-${log.id}`" @click="openPicker(log, 'outTime')">
                                        {{ log.outTime ? displayTime(log.outTime) : 'MISSING' }}
                                    </button>
                                    <div v-if="isPicking(log, 'outTime')" class="time-popover"
                                        @click.stop>
                                        <FormInput :model-value="log.outTime || ''" type="time"
                                            color="#ffffff" size="sm" rounded="md" :clearable="false"
                                            :full-width="false" width="124px" :fill-opacity="0.04"
                                            :border-opacity="0.5" :blur="0" :aria-label="`Pick out time for ${group.label}`"
                                            @update:model-value="setPickedTime(log, 'outTime', $event)"
                                            @enter="closePicker" />
                                        <button type="button" class="time-popover__done" @click="closePicker">Done</button>
                                    </div>
                                </div>

                                <button type="button" aria-label="Remove log"
                                    class="ml-auto rounded-full border border-white/20 p-1 text-white/45 transition hover:border-rose-400/50 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                                    @click="removeLog(log.id)">
                                    <Icon name="lucide:circle-minus" class="h-4 w-4" />
                                </button>

                                <p v-if="rowErrors[log.id]?.length" class="w-full text-[11px] leading-snug text-rose-300">
                                    {{ rowErrors[log.id].join(' ') }}
                                </p>
                            </div>
                        </div>

                        <!-- Note -->
                        <div>
                            <label for="reg-note" class="mb-1.5 block text-xs font-medium text-white/60">
                                Note <span v-if="requireNote" class="text-rose-400">*</span>
                            </label>
                            <textarea id="reg-note" v-model="note" rows="3" placeholder="Enter note"
                                class="min-h-[110px] w-full resize-y rounded-md border border-brand-500/30 bg-white/5 px-3 py-2.5 text-sm text-white/85 outline-none placeholder:text-white/30 focus:border-brand-400/70" />
                        </div>

                        <p v-if="errorMessage" class="rounded-md border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                            role="alert" data-testid="reg-error-banner">
                            {{ errorMessage }}
                        </p>
                    </div>

                    <!-- Sticky footer -->
                    <footer
                        class="sticky bottom-0 z-20 flex shrink-0 items-center justify-end gap-3 border-t border-white/15 bg-[#0F1B2A]/80 backdrop-blur-2xl px-5 py-4">
                        <UiButton color="#ffffff" size="sm" rounded="md" :fill-opacity="0" :frost-opacity="0"
                            :glow="0" :blur="0" :border-opacity="0.18" data-testid="reg-cancel" @click="close">
                            <span class="text-white/70">Cancel</span>
                        </UiButton>
                        <UiButton color="#BBD8F5" size="sm" rounded="md" :fill-opacity="1" :frost-opacity="0"
                            :glow="0" :blur="0" :border-opacity="1" :disabled="!canSubmit"
                            data-testid="reg-request" @click="submit">
                            <Icon v-if="pending" name="lucide:loader-2" class="h-4 w-4 animate-spin text-[#0F1B2A]" />
                            <span class="font-semibold text-[#0F1B2A]">Request</span>
                        </UiButton>
                    </footer>
                </section>
            </div>
        </Transition>
    </Teleport>

    <RegularizationDetailsDrawer :open="showDetails" :period-label="periodLabel"
        :remaining="remainingBalance" :used="usedCount" :limit="limitCount" :on-close="closeDetails" />
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import RegularizationDetailsDrawer from './RegularizationDetailsDrawer.vue'

const props = defineProps({
    open: { type: Boolean, default: false },
    onClose: { type: Function, default: null },
    selectedDate: { type: String, default: '' },
    shift: { type: Object, default: () => ({ start: '', end: '' }) },
    remainingBalance: { type: [Number, String], default: 3 },
    used: { type: [Number, String], default: null },
    limit: { type: [Number, String], default: null },
    periodLabel: { type: String, default: 'This month' },
    logs: { type: Array, default: () => [] },
    onSubmit: { type: Function, default: null },
    onViewDetails: { type: Function, default: null },
    requireNote: { type: Boolean, default: false },
    submitting: { type: Boolean, default: false },
    error: { type: String, default: '' },
})

const emit = defineEmits(['close', 'submit', 'view-details'])

const isOpen = computed(() => props.open)
const panelRef = ref(null)
const localLogs = ref([])
const note = ref('')
const selectedMode = ref('ADJUST_LOGS')
const activePicker = ref(null)
const showDetails = ref(false)
const touched = ref(false)
const pending = ref(false)
const internalError = ref('')
const initialSnapshot = ref('')
let previousFocus = null

const noBalance = computed(() => Number(props.remainingBalance) <= 0)
const usedCount = computed(() => Number(props.used ?? (Number(props.limit) - Number(props.remainingBalance))))
const limitCount = computed(() => Number(props.limit ?? props.remainingBalance))
const shiftLabel = computed(() => {
    const start = props.shift?.start || ''
    const end = props.shift?.end || ''
    return start && end ? `${start} - ${end}` : (start || end || '—')
})

const normalize = (logs) => JSON.stringify((logs || []).map((l) => ({
    id: String(l.id),
    source: l.source || '',
    inTime: l.inTime || null,
    outTime: l.outTime || null,
})))

watch(() => props.logs, (logs) => {
    localLogs.value = (logs || []).map((l) => ({
        id: String(l.id),
        source: l.source || '',
        inTime: l.inTime || null,
        outTime: l.outTime || null,
    }))
    initialSnapshot.value = normalize(localLogs.value)
    touched.value = false
}, { immediate: true, deep: true })

watch(() => props.error, (value) => {
    if (value) internalError.value = value
})

function sourceLabel(source) {
    const value = String(source || '').toUpperCase()
    if (value.includes('BIO')) return 'Biometric'
    if (value.includes('REMOTE') || value.includes('WFH')) return 'Work From Home'
    if (value.includes('WEB') || value === '') return 'Web Clock In'
    return source || 'Web Clock In'
}

const groups = computed(() => {
    const map = new Map()
    for (const log of localLogs.value) {
        const label = sourceLabel(log.source)
        if (!map.has(label)) map.set(label, [])
        map.get(label).push(log)
    }
    return [...map.entries()].map(([label, logs]) => ({ id: label, label, logs }))
})

const toMinutes = (value) => {
    const m = String(value || '').match(/^(\d{1,2}):(\d{2})$/)
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}

const pad = (n) => String(n).padStart(2, '0')

function displayTime(value) {
    if (!value) return 'MISSING'
    const m = String(value).match(/^(\d{1,2}):(\d{2})$/)
    if (!m) return 'MISSING'
    let h = Number(m[1])
    const ampm = h >= 12 ? 'pm' : 'am'
    h = h % 12 || 12
    return `${pad(h)}:${m[2]} ${ampm}`
}

const rowErrors = computed(() => {
    const errors = {}
    for (const log of localLogs.value) {
        const messages = []
        if (!log.inTime || !log.outTime) {
            messages.push('Both IN and OUT times are required.')
        } else if (toMinutes(log.outTime) <= toMinutes(log.inTime)) {
            messages.push('OUT must be after IN on the same day.')
        }
        errors[log.id] = messages
    }

    const timed = localLogs.value
        .filter((l) => l.inTime && l.outTime)
        .map((l) => ({ id: l.id, start: toMinutes(l.inTime), end: toMinutes(l.outTime) }))
        .sort((a, b) => a.start - b.start)

    for (let i = 1; i < timed.length; i += 1) {
        if (timed[i].start < timed[i - 1].end) {
            errors[timed[i].id].push('This entry overlaps another time entry.')
        }
    }
    return errors
})

const changed = computed(() => normalize(localLogs.value) !== initialSnapshot.value)
const noteValid = computed(() => !props.requireNote || !!note.value.trim())
const hasRowErrors = computed(() => Object.values(rowErrors.value).some((messages) => messages.length))

const errorMessage = computed(() => {
    if (internalError.value) return internalError.value
    if (noBalance.value) return 'No regularization requests remaining'
    if (touched.value && !changed.value) return 'Make at least one change before submitting.'
    if (touched.value && props.requireNote && !noteValid.value) return 'Note is required.'
    if (touched.value && hasRowErrors.value) return 'Please fix the highlighted time entries.'
    return ''
})

const canSubmit = computed(() =>
    !pending.value && !props.submitting && !noBalance.value && changed.value
    && noteValid.value && !hasRowErrors.value
)

function isPicking(log, field) {
    return activePicker.value?.logId === log.id && activePicker.value?.field === field
}

async function openPicker(log, field) {
    activePicker.value = { logId: log.id, field }
    internalError.value = ''
    await nextTick()
    panelRef.value?.querySelector('.time-popover input[type="time"]')?.focus()
}

function setPickedTime(log, field, value) {
    if (!value) return
    log[field] = value
    touched.value = true
}

function closePicker() {
    activePicker.value = null
}

function addLog() {
    const source = localLogs.value[0]?.source || 'Web Clock In'
    localLogs.value.push({
        id: `log-${Date.now()}`,
        source,
        inTime: null,
        outTime: null,
    })
    touched.value = true
    internalError.value = ''
}

function removeLog(id) {
    localLogs.value = localLogs.value.filter((log) => log.id !== id)
    touched.value = true
}

function closeDetails() {
    showDetails.value = false
}

function onViewDetailsClick() {
    showDetails.value = true
    if (typeof props.onViewDetails === 'function') props.onViewDetails()
    emit('view-details')
}

function close() {
    if (typeof props.onClose === 'function') props.onClose()
    emit('close')
}

async function submit() {
    touched.value = true
    internalError.value = ''
    if (!canSubmit.value) return

    const payload = {
        date: props.selectedDate,
        logs: JSON.parse(JSON.stringify(localLogs.value)),
        note: note.value.trim(),
    }

    pending.value = true
    try {
        if (typeof props.onSubmit === 'function') await props.onSubmit(payload)
        else emit('submit', payload)
        close()
    } catch (err) {
        internalError.value = err?.response?.data?.error || err?.message || 'Failed to submit request'
    } finally {
        pending.value = false
    }
}

function onPanelKeydown(event) {
    if (event.key === 'Escape') {
        event.stopPropagation()
        close()
        return
    }
    if (event.key !== 'Tab') return

    const nodes = panelRef.value?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    ) || []
    const focusable = [...nodes].filter((el) => el.offsetParent !== null)
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
    }
}

function onDocumentKeydown(event) {
    if (event.key === 'Escape' && isOpen.value) close()
}

watch(() => props.open, async (open) => {
    if (open) {
        previousFocus = document.activeElement
        internalError.value = ''
        activePicker.value = null
        await nextTick()
        panelRef.value?.focus()
    } else {
        showDetails.value = false
        if (previousFocus) {
            previousFocus.focus?.()
            previousFocus = null
        }
    }
}, { immediate: true })

onMounted(() => document.addEventListener('keydown', onDocumentKeydown))
onBeforeUnmount(() => {
    document.removeEventListener('keydown', onDocumentKeydown)
    if (previousFocus) previousFocus.focus?.()
})
</script>

<style scoped>
.reg-slide-enter-active,
.reg-slide-leave-active {
    transition: opacity 0.3s ease;
}

.reg-slide-enter-active .reg-panel,
.reg-slide-leave-active .reg-panel {
    transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.reg-slide-enter-from,
.reg-slide-leave-to {
    opacity: 0;
}

.reg-slide-enter-from .reg-panel,
.reg-slide-leave-to .reg-panel {
    transform: translateX(100%);
}

.time-popover {
    position: absolute;
    left: 0;
    top: 100%;
    z-index: 30;
    margin-top: 4px;
    display: flex;
    align-items: center;
    gap: 6px;
    border-radius: 6px;
    border: 1px solid rgba(91, 168, 224, 0.55);
    background: #0B1726;
    padding: 8px;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
}

.time-popover__done {
    border-radius: 6px;
    border: 1px solid rgba(91, 168, 224, 0.6);
    padding: 5px 8px;
    font-size: 11px;
    font-weight: 600;
    color: #BBD8F5;
    outline: none;
}

.time-popover__done:hover {
    background: rgba(91, 168, 224, 0.15);
}

.time-popover__done:focus-visible {
    outline: 2px solid #4a92cc;
    outline-offset: 2px;
}

.reg-scroll {
    scrollbar-width: thin;
    scrollbar-color: #2A3B50 transparent;
}

.reg-scroll::-webkit-scrollbar {
    width: 7px;
}

.reg-scroll::-webkit-scrollbar-track {
    background: transparent;
}

.reg-scroll::-webkit-scrollbar-thumb {
    border-radius: 9999px;
    background: #2A3B50;
}

.time-chip {
    min-width: 92px;
    border-radius: 6px;
    padding: 6px 10px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    line-height: 1.25;
    transition: border-color 0.2s ease, background-color 0.2s ease;
    outline: none;
}

.time-chip:focus-visible {
    outline: 2px solid #4a92cc;
    outline-offset: 2px;
}

.time-chip--set {
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: #080D14;
    color: rgba(255, 255, 255, 0.9);
}

.time-chip--set:hover {
    border-color: rgba(91, 168, 224, 0.65);
}

.time-chip--missing {
    border: 1px solid #F87171;
    background: #EF6A6A;
    color: #FFFFFF;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
</style>
