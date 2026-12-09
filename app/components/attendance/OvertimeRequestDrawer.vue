<template>
    <Teleport to="body">
        <Transition name="ot-slide">
            <div v-if="modelValue" class="ot-overlay" role="presentation" @click.self="requestClose">
                <section ref="panelRef" class="ot-drawer" role="dialog" aria-modal="true" aria-labelledby="ot-title"
                    tabindex="-1" @keydown.esc.prevent="requestClose">
                    <header class="ot-header">
                        <h2 id="ot-title" class="ot-title">Request Overtime (OT)</h2>
                        <button type="button" class="ot-close" aria-label="Close" @click="requestClose">
                            <Icon name="lucide:x" class="ot-close-icon" />
                        </button>
                    </header>

                    <div class="ot-body">
                        <DateRangeBox :from="form.from" :to="form.to" @update:from="onFrom"
                            @update:to="onTo" />
                        <p v-if="errors.range" class="ot-error">{{ errors.range }}</p>

                        <div class="ot-field">
                            <label class="ot-label" for="ot-hours">Overtime hours</label>
                            <input id="ot-hours" v-model="form.hours" type="text" inputmode="numeric" maxlength="5"
                                class="ot-hours" placeholder="hh:mm" @input="onHoursInput" @blur="validateHours" />
                            <p v-if="errors.hours" class="ot-error">{{ errors.hours }}</p>
                        </div>

                        <WarningBanner variant="warn">
                            Overtime compensation requires an approved request with valid hours
                        </WarningBanner>

                        <div class="ot-field">
                            <label class="ot-label" for="ot-note">Note</label>
                            <textarea id="ot-note" v-model="form.note" class="ot-textarea"
                                placeholder="Please enter note for applying overtime" />
                        </div>

                        <div class="ot-field">
                            <label class="ot-label" for="ot-notify">Notify</label>
                            <div v-if="selectedEmployees.length" class="ot-chips">
                                <span v-for="emp in selectedEmployees" :key="emp.id" class="ot-chip">
                                    {{ emp.name }}
                                    <button type="button" class="ot-chip-x" :aria-label="`Remove ${emp.name}`"
                                        @click="removeEmployee(emp.id)">
                                        <Icon name="lucide:x" class="ot-chip-icon" />
                                    </button>
                                </span>
                            </div>
                            <div class="ot-notify-wrap">
                                <input id="ot-notify" v-model="notifyQuery" type="text" autocomplete="off"
                                    class="ot-notify" placeholder="Search employee" @focus="onNotifyFocus"
                                    @input="onNotifyInput" />
                                <div v-if="notifyOpen" class="ot-menu">
                                    <div v-if="notifyLoading" class="ot-menu-empty">Searching…</div>
                                    <button v-for="emp in notifyResults" :key="emp.id" type="button" class="ot-menu-item"
                                        @mousedown.prevent="selectEmployee(emp)">
                                        <span class="ot-avatar">{{ initials(emp.name) }}</span>
                                        <span class="ot-menu-text">
                                            <span class="ot-menu-name">{{ emp.name }}</span>
                                            <span class="ot-menu-sub">{{ emp.designation || 'Employee' }}</span>
                                        </span>
                                    </button>
                                    <div v-if="!notifyLoading && !notifyResults.length" class="ot-menu-empty">
                                        No employees found
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <footer class="ot-footer">
                        <button type="button" class="ot-btn ghost" @click="requestClose">Cancel</button>
                        <button type="button" class="ot-btn primary" :disabled="!canSubmit || submitting"
                            @click="submit">
                            <Icon v-if="submitting" name="lucide:loader-2" class="ot-btn-spinner" />
                            Request
                        </button>
                    </footer>
                </section>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import DateRangeBox from './DateRangeBox.vue'
import WarningBanner from './WarningBanner.vue'

const props = defineProps({
    modelValue: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'submitted'])

const { $api } = useNuxtApp()
const toast = useToast()
const panelRef = ref(null)
const submitting = ref(false)

const form = reactive({ from: '', to: '', hours: '', note: '' })
const errors = reactive({ range: '', hours: '' })

const notifyQuery = ref('')
const notifyOpen = ref(false)
const notifyLoading = ref(false)
const notifyResults = ref([])
const selectedEmployees = ref([])
let notifyTimer

function hoursToMinutes(value) {
    const m = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/)
    if (!m) return null
    const h = Number(m[1])
    const min = Number(m[2])
    if (min > 59) return null
    const total = h * 60 + min
    if (total <= 0 || total > 24 * 60) return null
    return total
}

const hoursMinutes = computed(() => hoursToMinutes(form.hours))
const canSubmit = computed(() =>
    !!form.from && !!form.to && form.to >= form.from && hoursMinutes.value != null
)

const isDirty = computed(() =>
    !!(form.from || form.to || form.hours || form.note || selectedEmployees.value.length)
)

function reset() {
    form.from = ''
    form.to = ''
    form.hours = ''
    form.note = ''
    errors.range = ''
    errors.hours = ''
    notifyQuery.value = ''
    notifyResults.value = []
    selectedEmployees.value = []
    notifyOpen.value = false
}

watch(() => props.modelValue, async (open) => {
    if (open) {
        reset()
        await nextTick()
        panelRef.value?.focus?.()
    }
})

function onFrom(value) {
    form.from = value
    if (form.to && form.from && form.to < form.from) form.to = form.from
    errors.range = ''
}

function onTo(value) {
    form.to = value
    errors.range = form.from && form.to && form.to < form.from ? 'To date must be on or after the from date' : ''
}

function onHoursInput(event) {
    let value = String(event.target.value || '').replace(/[^\d:]/g, '')
    if (value.length === 2 && !value.includes(':') && form.hours.length < value.length) value = `${value}:`
    form.hours = value.slice(0, 5)
    if (errors.hours) validateHours()
}

function validateHours() {
    if (!form.hours) {
        errors.hours = ''
        return false
    }
    if (hoursMinutes.value == null) {
        errors.hours = 'Enter overtime hours as hh:mm between 00:01 and 24:00'
        return false
    }
    errors.hours = ''
    return true
}

function requestClose() {
    if (submitting.value) return
    if (isDirty.value && !window.confirm('Discard changes?')) return
    emit('update:modelValue', false)
}

function initials(name = '') {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('')
}

function onNotifyFocus() {
    notifyOpen.value = true
    if (notifyQuery.value.trim()) searchEmployees(notifyQuery.value)
}

function onNotifyInput() {
    notifyOpen.value = true
    clearTimeout(notifyTimer)
    notifyTimer = setTimeout(() => searchEmployees(notifyQuery.value), 300)
}

const mockEmployees = [
    { id: 'mock-1', name: 'Anita Sharma', designation: 'HR Manager' },
    { id: 'mock-2', name: 'Rahul Verma', designation: 'Team Lead' },
    { id: 'mock-3', name: 'Priya Nair', designation: 'Software Engineer' },
]

async function searchEmployees(q) {
    const term = q.trim().toLowerCase()
    if (!term) {
        notifyResults.value = []
        return
    }
    notifyLoading.value = true
    try {
        const { data } = await $api.get('/employees', { params: { search: q, limit: 8 } }).catch(() => ({ data: {} }))
        const list = data?.employees || data?.data || []
        const mapped = list.map((e) => ({
            id: e.id || e._id,
            name: e.full_name || [e.first_name, e.last_name].filter(Boolean).join(' ') || e.name || 'Employee',
            designation: e.designation_name || e.designation?.name || e.role || '',
        }))
        const fallback = mapped.length ? mapped : mockEmployees.filter((e) => e.name.toLowerCase().includes(term))
        notifyResults.value = fallback.filter((e) => !selectedEmployees.value.some((s) => s.id === e.id))
    } catch {
        notifyResults.value = mockEmployees.filter(
            (e) => e.name.toLowerCase().includes(term) && !selectedEmployees.value.some((s) => s.id === e.id)
        )
    } finally {
        notifyLoading.value = false
    }
}

function selectEmployee(emp) {
    if (!selectedEmployees.value.some((e) => e.id === emp.id)) selectedEmployees.value.push(emp)
    notifyQuery.value = ''
    notifyResults.value = []
    notifyOpen.value = false
}

function removeEmployee(id) {
    selectedEmployees.value = selectedEmployees.value.filter((e) => e.id !== id)
}

async function submit() {
    const okHours = validateHours()
    const okRange = !(form.from && form.to && form.to < form.from)
    if (!form.from || !form.to) {
        errors.range = 'Select both from and to dates'
        return
    }
    if (!okRange) {
        errors.range = 'To date must be on or after the from date'
        return
    }
    if (!okHours || !canSubmit.value || submitting.value) return

    submitting.value = true
    try {
        const payload = {
            fromDate: form.from,
            toDate: form.to,
            hoursPerDay: form.hours,
            note: (form.note || '').trim(),
            notifyEmployeeIds: selectedEmployees.value.map((e) => e.id),
        }
        const { data } = await $api.post('/attendance/overtime-requests', payload)
        toast.success({ title: 'Overtime request submitted', timeout: 2500 })
        emit('submitted', data?.overtime_request || payload)
        emit('update:modelValue', false)
    } catch (err) {
        const message = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Could not submit request'
        if (/already exists|overlap/i.test(message)) {
            errors.range = 'An overtime request already exists for the selected dates'
            toast.error({ title: 'Request failed', message: 'An overtime request already exists for the selected dates.', timeout: 3500 })
        } else {
            toast.error({ title: 'Request failed', message, timeout: 3500 })
        }
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
.ot-overlay {
    position: fixed;
    inset: 0;
    z-index: 150;
    display: flex;
    justify-content: flex-end;
    background: rgba(0, 0, 0, 0.5);
}

.ot-drawer {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    width: 100%;
    max-width: 460px;
    background: rgba(28, 43, 58, 0.92);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border-left: 1px solid rgba(255, 255, 255, 0.20);
    color: var(--text, #e3e8eb);
    box-shadow: -16px 0 48px rgba(0, 0, 0, 0.45);
    outline: none;
    --surface: rgba(255, 255, 255, 0.08);
    --border: rgba(255, 255, 255, 0.15);
    --text: #e3e8eb;
    --text-muted: rgba(255, 255, 255, 0.60);
}

.ot-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    height: 50px;
    padding: 0 26px;
    border-bottom: 1px solid var(--border, #1d3650);
    flex-shrink: 0;
}

.ot-title {
    margin: 0;
    font-size: 20px;
    font-weight: 500;
    color: var(--text, #e3e8eb);
}

.ot-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 2px;
    border: 0;
    background: transparent;
    color: var(--text-muted, #94b0bd);
    cursor: pointer;
}

.ot-close:hover {
    color: var(--text, #e3e8eb);
}

.ot-close-icon {
    width: 22px;
    height: 22px;
}

.ot-body {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 26px;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
}

.ot-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.ot-label {
    font-size: 17px;
    color: var(--text, #e3e8eb);
}

.ot-hours {
    width: 110px;
    height: 38px;
    padding: 0 12px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 6px;
    background: var(--surface, #0f1d2b);
    color: var(--text, #e3e8eb);
    font-size: 15px;
    outline: none;
}

.ot-hours::placeholder {
    color: var(--text-muted, #94b0bd);
}

.ot-hours:focus {
    border-color: var(--primary-text, #4aff7a);
}

.ot-textarea {
    width: 100%;
    height: 74px;
    padding: 14px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 3px;
    background: var(--surface, #0f1d2b);
    color: var(--text, #e3e8eb);
    font-size: 15px;
    line-height: 1.4;
    resize: vertical;
    outline: none;
}

.ot-textarea::placeholder,
.ot-notify::placeholder {
    color: var(--text-muted, #94b0bd);
}

.ot-textarea:focus,
.ot-notify:focus {
    border-color: var(--primary-text, #4aff7a);
}

.ot-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.ot-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 999px;
    font-size: 13px;
    color: var(--text, #e3e8eb);
}

.ot-chip-x {
    display: inline-flex;
    align-items: center;
    border: 0;
    background: transparent;
    color: var(--text-muted, #94b0bd);
    cursor: pointer;
    padding: 0;
}

.ot-chip-icon {
    width: 14px;
    height: 14px;
}

.ot-notify-wrap {
    position: relative;
}

.ot-notify {
    width: 100%;
    height: 44px;
    padding: 0 16px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 3px;
    background: var(--surface, #0f1d2b);
    color: var(--text, #e3e8eb);
    font-size: 15px;
    outline: none;
}

.ot-menu {
    position: absolute;
    z-index: 20;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    max-height: 224px;
    overflow-y: auto;
    border: 1px solid var(--border, #1d3650);
    border-radius: 4px;
    background: var(--surface, #0f1d2b);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
}

.ot-menu-item {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 8px 12px;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
}

.ot-menu-item:hover {
    background: rgba(255, 255, 255, 0.05);
}

.ot-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(70, 132, 200, 0.15);
    color: var(--primary-text, #4aff7a);
    font-size: 12px;
    font-weight: 600;
    flex-shrink: 0;
}

.ot-menu-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.ot-menu-name {
    font-size: 14px;
    color: var(--text, #e3e8eb);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ot-menu-sub {
    font-size: 12px;
    color: var(--text-muted, #94b0bd);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ot-menu-empty {
    padding: 8px 12px;
    font-size: 13px;
    color: var(--text-muted, #94b0bd);
}

.ot-error {
    margin: 0;
    font-size: 13px;
    color: #e5604d;
}

.ot-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 18px;
    height: 80px;
    padding: 0 28px;
    border-top: 1px solid var(--border, #1d3650);
    flex-shrink: 0;
}

.ot-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 22px;
    border-radius: 3px;
    font-size: 15px;
    cursor: pointer;
}

.ot-btn.ghost {
    border: 1px solid var(--border, #1d3650);
    background: transparent;
    color: var(--text, #e3e8eb);
}

.ot-btn.primary {
    border: 0;
    background: var(--btn-primary, #4aff7a);
    color: #0d151c;
    font-weight: 500;
}

.ot-btn.primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.ot-btn-spinner {
    width: 16px;
    height: 16px;
    animation: ot-spin 0.8s linear infinite;
}

@keyframes ot-spin {
    to { transform: rotate(360deg); }
}

.ot-slide-enter-active,
.ot-slide-leave-active {
    transition: opacity 0.2s ease;
}

.ot-slide-enter-active .ot-drawer,
.ot-slide-leave-active .ot-drawer {
    transition: transform 0.2s ease;
}

.ot-slide-enter-from,
.ot-slide-leave-to {
    opacity: 0;
}

.ot-slide-enter-from .ot-drawer,
.ot-slide-leave-to .ot-drawer {
    transform: translateX(100%);
}
</style>
