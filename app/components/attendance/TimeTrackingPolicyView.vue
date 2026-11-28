<template>
    <UiSidebarModal v-model="open" width="min(760px, 100vw)" :opaque="true">
        <template #title>
            <span data-testid="ttp-view-name">{{ policy?.name || 'Time Tracking Policy' }}</span>
        </template>
        <template #subtitle>
            <div class="flex flex-wrap items-center gap-2">
                <span v-if="policy?.is_default"
                    class="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200">
                    DEFAULT
                </span>
                <span class="rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                    :class="policy?.status === 'ACTIVE'
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-amber-400/40 bg-amber-500/15 text-amber-200'"
                    data-testid="ttp-view-status">
                    {{ policy?.status || 'DRAFT' }}
                </span>
                <span class="text-xs text-white/50" data-testid="ttp-view-employees">{{ employeeCount }} employees</span>
            </div>
        </template>

        <div class="flex flex-col gap-4" data-testid="ttp-view">
            <p v-if="policy?.description" class="text-sm text-white/55 whitespace-pre-line">
                {{ policy.description }}
            </p>

            <!-- Meta cards -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="ttp-view-meta">
                <div class="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                    <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Capture Sources</div>
                    <div class="text-sm font-medium text-white/90 mt-1">{{ sourceLabels }}</div>
                </div>
                <div class="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                    <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Employees</div>
                    <div class="text-sm font-medium text-white/90 mt-1">{{ employeeCount }}</div>
                </div>
                <div class="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                    <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Created</div>
                    <div class="text-sm font-medium text-white/90 mt-1">{{ formatDate(policy?.created_at) }}</div>
                </div>
                <div class="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                    <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Last Updated</div>
                    <div class="text-sm font-medium text-white/90 mt-1">{{ formatDate(policy?.updated_at) }}</div>
                </div>
            </div>

            <!-- Full configuration -->
            <section v-for="section in sections" :key="section.id"
                class="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5"
                :data-testid="`ttp-view-section-${section.id}`">
                <div class="flex items-center gap-2 mb-3">
                    <Icon :name="section.icon" class="text-base text-emerald-300" />
                    <h3 class="text-sm font-semibold text-white/85">{{ section.title }}</h3>
                </div>
                <div v-for="group in section.groups" :key="group.title || 'all'" class="mb-3 last:mb-0">
                    <h4 v-if="group.title" class="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70 mb-2">
                        {{ group.title }}
                    </h4>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                        <div v-for="row in group.rows" :key="row.label" class="min-w-0">
                            <div class="text-[10px] font-semibold uppercase tracking-wider text-white/45 mb-0.5">
                                {{ row.label }}
                            </div>
                            <div class="text-sm font-medium"
                                :class="row.flag === true ? 'text-emerald-300' : row.flag === false ? 'text-white/40' : 'text-white/90'">
                                {{ row.value }}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

        </div>

        <template #footer>
            <UiButton color="#fff" text="Close" size="sm" @click="open = false" />
        </template>
    </UiSidebarModal>
</template>

<script setup>
import { computed } from 'vue'
import { parsePolicySections } from '~/utils/timeTrackingPolicy'

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    policy: { type: Object, default: null },
    employeeCount: { type: Number, default: 0 },
})
const emit = defineEmits(['update:modelValue'])

const open = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v),
})

const SOURCE_LABELS = {
    BIO_METRIC: 'Bio-metric',
    WEB: 'Web',
    REMOTE: 'Remote',
}
const sourceLabels = computed(() => {
    const sources = props.policy?.sources || []
    return sources.length ? sources.map(s => SOURCE_LABELS[s] || s).join(', ') : '—'
})

const humanize = (key) =>
    String(key)
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
        .replace(/^./, (c) => c.toUpperCase())

const makeRow = (key, value) => {
    const row = { key, label: humanize(key), flag: null }
    if (value === undefined || value === null || value === '') {
        return { ...row, value: '—' }
    }
    if (typeof value === 'boolean') {
        return { ...row, value: value ? 'Yes' : 'No', flag: value }
    }
    if (Array.isArray(value)) {
        return {
            ...row,
            value: value.length ? value.map(v => String(v ?? '')).join(', ') : '—',
        }
    }
    if (typeof value === 'object') {
        return { ...row, value: JSON.stringify(value) }
    }
    return { ...row, value: String(value) }
}

const rowsOf = (obj) => Object.entries(obj || {}).map(([key, value]) => makeRow(key, value))

/** Split a flat section into labelled groups by key prefix; unmatched keys
 *  fall into "Other" so no stored configuration is ever hidden from View. */
const groupByPrefix = (obj, groups) => {
    const rows = rowsOf(obj)
    const used = new Set()
    const out = []
    for (const [title, prefixes] of groups) {
        const matched = rows.filter((row) => {
            if (used.has(row.key)) return false
            const hit = prefixes.some(p => row.key.startsWith(p))
            if (hit) used.add(row.key)
            return hit
        })
        if (matched.length) out.push({ title, rows: matched })
    }
    const rest = rows.filter(row => !used.has(row.key))
    if (rest.length) out.push({ title: 'Other', rows: rest })
    return out
}

const sections = computed(() => {
    const s = parsePolicySections(props.policy)
    return [
        {
            id: 'capture-web',
            title: 'Capture & Web Clock-in',
            icon: 'ion:globe-outline',
            groups: [{ title: '', rows: rowsOf({ ...s.capture, ...s.web }) }],
        },
        {
            id: 'remote-work',
            title: 'Remote Work',
            icon: 'ion:home-outline',
            groups: groupByPrefix(s.remote, [
                ['Work From Home', ['workFromHome']],
                ['On Duty', ['onDuty']],
                ['Additional Settings', ['remoteAdditional']],
            ]),
        },
        {
            id: 'regularisation',
            title: 'Regularisation',
            icon: 'ion:create-outline',
            groups: groupByPrefix(s.regularisation, [
                ['Attendance Adjustment', ['attendanceAdjustment', 'adjustmentDays', 'pastDateCutoff']],
                ['Attendance Regularisation', ['attendanceRegularisation']],
                ['Partial Day', ['partialDay']],
            ]),
        },
        {
            id: 'approval',
            title: 'Approval',
            icon: 'ion:checkmark-done-outline',
            groups: [{ title: '', rows: rowsOf(s.approval) }],
        },
    ].filter(section => section.groups.some(g => g.rows.length))
})

const formatDate = (iso) => {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '—'
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>
