<template>
    <div class="min-h-[calc(100vh-60px)] bg-[#0A1521] px-6 py-8 text-white">
        <div class="mx-auto max-w-2xl space-y-5">
            <div>
                <p class="text-[11px] uppercase tracking-[0.28em] text-white/40">Component demo</p>
                <h1 class="mt-1 text-2xl font-semibold">Request Attendance Regularization</h1>
                <p class="mt-1 text-sm text-white/50">
                    Sample data: 09:54 am → 01:31 pm and 02:23 pm → MISSING.
                </p>
            </div>

            <div class="rounded-lg border border-white/10 bg-white/5 p-5">
                <UiButton color="#5BA8E0" size="sm" rounded="md" text="Open modal" prepend-icon="lucide:calendar-clock"
                    :fill-opacity="0" :frost-opacity="0" :glow="0" :border-opacity="0.9" @click="open = true" />

                <div v-if="lastPayload" class="mt-5 rounded-md border border-brand-500/25 bg-[#080D14] p-4">
                    <p class="text-xs font-medium text-brand-300">Submitted payload</p>
                    <pre class="mt-2 overflow-x-auto text-[11px] leading-relaxed text-white/70">{{ lastPayload }}</pre>
                </div>
            </div>
        </div>

        <RequestAttendanceRegularization :open="open" :selected-date="sample.selectedDate" :shift="sample.shift"
            :remaining-balance="remaining" :used="used" :limit="limit" period-label="This month"
            :logs="sample.logs" :require-note="false" :submitting="submitting" :error="submitError"
            :on-close="closeModal" :on-submit="handleSubmit" />
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import RequestAttendanceRegularization from '../../components/attendance/RequestAttendanceRegularization.vue'

definePageMeta({ layout: 'auth' })

const open = ref(false)
const submitting = ref(false)
const submitError = ref('')
const lastPayload = ref('')
const limit = ref(3)
const used = ref(0)
const remaining = computed(() => Math.max(0, limit.value - used.value))

const sample = {
    selectedDate: '23 Nov 2026',
    shift: { start: '09:30 AM', end: '06:30 PM' },
    remainingBalance: 3,
    logs: [
        { id: 'log-1', source: 'Web Clock In', inTime: '09:54', outTime: '13:31' },
        { id: 'log-2', source: 'Web Clock In', inTime: '14:23', outTime: null },
    ],
}

function closeModal() {
    open.value = false
    submitError.value = ''
}

async function handleSubmit(payload) {
    submitting.value = true
    submitError.value = ''
    try {
        await new Promise((resolve) => setTimeout(resolve, 700))
        used.value += 1
        lastPayload.value = JSON.stringify(payload, null, 2)
    } catch (err) {
        submitError.value = err?.message || 'Failed to submit request'
        throw err
    } finally {
        submitting.value = false
    }
}
</script>
