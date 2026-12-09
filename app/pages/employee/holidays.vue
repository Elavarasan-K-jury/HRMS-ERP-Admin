<template>
    <div class="text-white">
        <div class="max-w-full grid grid-cols-1 mx-auto p-2 space-y-2">

            <!-- Header -->
            <div class="rounded-lg px-5 py-4 bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 class="text-lg font-semibold uppercase text-white/90">
                        Holiday Calendar
                    </h1>
                    <p class="text-xs text-white/55 mt-1">
                        Company holidays, restricted holidays, and optional events for {{ year }}.
                    </p>
                </div>

                <!-- Year Navigation -->
                <div class="flex items-center gap-2">
                    <button @click="prevYear" type="button"
                        class="group px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-lg border border-white/10 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 transition flex items-center gap-2">
                        <span class="group-hover:-translate-x-0.5 transition">←</span>
                        {{ year - 1 }}
                    </button>

                    <div class="px-4 py-2 rounded-lg border border-white/15 bg-white/10 backdrop-blur-xl text-sm font-bold text-white min-w-[64px] text-center">
                        {{ year }}
                    </div>

                    <button @click="nextYear" type="button"
                        class="group px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-lg border border-white/10 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 transition flex items-center gap-2">
                        {{ year + 1 }}
                        <span class="group-hover:translate-x-0.5 transition">→</span>
                    </button>
                </div>
            </div>

            <!-- Stats -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div class="rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-4 py-3">
                    <p class="text-[11px] uppercase tracking-[0.2em] text-white/50 font-semibold">Holidays</p>
                    <p class="text-2xl font-semibold text-white mt-0.5">{{ stats.holiday }}</p>
                </div>
                <div class="rounded-lg border border-amber-400/20 bg-amber-500/10 px-4 py-3">
                    <p class="text-[11px] uppercase tracking-[0.2em] text-white/50 font-semibold">Restricted</p>
                    <p class="text-2xl font-semibold text-white mt-0.5">{{ stats.restricted }}</p>
                </div>
                <div class="rounded-lg border border-sky-400/20 bg-sky-500/10 px-4 py-3">
                    <p class="text-[11px] uppercase tracking-[0.2em] text-white/50 font-semibold">Optional</p>
                    <p class="text-2xl font-semibold text-white mt-0.5">{{ stats.optional }}</p>
                </div>
            </div>

            <!-- Filters -->
            <div class="flex flex-wrap items-center gap-2">
                <button v-for="f in filters" :key="f.value" type="button" @click="activeFilter = f.value"
                    class="px-4 py-2 text-sm font-semibold uppercase tracking-wider rounded-lg border transition"
                    :class="activeFilter === f.value
                        ? 'text-white bg-white/10 border-[#4aff7a]'
                        : 'text-white/55 bg-white/5 border-white/10 hover:text-white/85 hover:bg-white/10'">
                    {{ f.label }}
                </button>
            </div>

            <!-- Table -->
            <div class="rounded-lg bg-white/10 border border-white/20 backdrop-blur-2xl shadow-[0_18px_60px_rgba(0,0,0,0.85)] overflow-hidden">

                <div v-if="loading" class="px-4 py-8 space-y-3 animate-pulse">
                    <div v-for="i in 5" :key="i" class="h-4 w-full rounded bg-white/10" />
                </div>

                <div v-else class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[720px]">
                        <thead class="uppercase text-[11px] text-white/50 tracking-[0.18em] border-b border-white/10">
                            <tr>
                                <th class="px-4 py-3 w-40">Date</th>
                                <th class="px-4 py-3">Holiday</th>
                                <th class="px-4 py-3">Region</th>
                                <th class="px-4 py-3 w-32 text-center">Type</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-white/5">
                            <template v-for="month in groupedHolidays" :key="month.month">
                                <tr class="bg-white/5">
                                    <td colspan="4"
                                        class="px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-white/60 font-bold">
                                        {{ month.month }}
                                    </td>
                                </tr>
                                <tr v-for="h in month.items" :key="h.id" class="hover:bg-white/5 transition">
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <span class="text-sm text-white/90">{{ h.dateDisplay }}</span>
                                        <span class="ml-2 text-xs text-white/50">{{ h.weekday }}</span>
                                    </td>
                                    <td class="px-4 py-3">
                                        <div class="text-sm font-semibold text-white/90">{{ h.name }}</div>
                                        <div v-if="h.description" class="text-xs text-white/50 mt-0.5">
                                            {{ h.description }}
                                        </div>
                                    </td>
                                    <td class="px-4 py-3 text-sm text-white/70">{{ h.region || '—' }}</td>
                                    <td class="px-4 py-3 text-center">
                                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border"
                                            :class="badgeClass(h._type)">
                                            <span class="w-1.5 h-1.5 rounded-full" :class="dotClass(h._type)" />
                                            {{ typeLabel(h._type) }}
                                        </span>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>

                <div v-if="!loading && !groupedHolidays.length" class="px-4 py-10 text-center text-white/50 text-sm">
                    No holidays found for this filter.
                </div>

            </div>

        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useHolidayStore } from '../../stores/employee/holiday.store'

definePageMeta({ layout: 'auth' })

const store = useHolidayStore()
const { loading, filter_year } = storeToRefs(store)

const year = computed({
    get: () => filter_year.value,
    set: (v) => filter_year.value = v
})

const activeFilter = ref('all')

const filters = [
    { value: 'all', label: 'All' },
    { value: 'PUBLIC', label: 'Public' },
    { value: 'RESTRICTED', label: 'Restricted' },
    { value: 'OPTIONAL', label: 'Optional' },
]

/* ---- Fetch on Mount ---- */
onMounted(() => {
    store.fetchAllHolidays()
})

/* ---- Normalize type: leave_optional marks a restricted/optional holiday ---- */
const resolveType = (h) => {
    const t = String(h?.type || 'PUBLIC').toUpperCase()
    if (t === 'PUBLIC') {
        return (h?.leave_optional === true || h?.leaveOptional === true) ? 'RESTRICTED' : 'PUBLIC'
    }
    return t
}

/* ---- Filter by active filter + year ---- */
const filtered = computed(() => {
    return store.getHolidaysByYear()
        .map(h => ({ ...h, _type: resolveType(h) }))
        .filter(h => activeFilter.value === 'all' || h._type === activeFilter.value)
        .map(h => {
            const d = new Date(h.date)
            return {
                ...h,
                month: d.toLocaleString('en-US', { month: 'long' }),
                dateDisplay: d.toLocaleString('en-US', { day: '2-digit', month: 'short' }),
                weekday: d.toLocaleString('en-US', { weekday: 'short' })
            }
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date))
})

/* ---- Group by month ---- */
const groupedHolidays = computed(() => {
    const groups = {}
    filtered.value.forEach(h => {
        if (!groups[h.month]) groups[h.month] = []
        groups[h.month].push(h)
    })
    return Object.entries(groups).map(([month, items]) => ({ month, items }))
})

/* ---- Stats ---- */
const stats = computed(() => {
    const list = store.getHolidaysByYear().map(resolveType)
    return {
        holiday: list.filter(t => t === 'PUBLIC').length,
        restricted: list.filter(t => t === 'RESTRICTED').length,
        optional: list.filter(t => t === 'OPTIONAL').length
    }
})

/* ---- UI Helpers ---- */
const typeLabel = t => ({
    PUBLIC: 'Holiday',
    RESTRICTED: 'Restricted',
    OPTIONAL: 'Optional',
    WEEK_OFF: 'Week Off',
    COMPANY_EVENT: 'Event'
}[String(t).toUpperCase()] || t)

const badgeClass = t => ({
    PUBLIC: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/40',
    RESTRICTED: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
    OPTIONAL: 'bg-sky-500/10 text-sky-200 border-sky-400/40'
}[String(t).toUpperCase()] || 'bg-emerald-500/10 text-emerald-200 border-emerald-400/40')

const dotClass = t => ({
    PUBLIC: 'bg-emerald-400',
    RESTRICTED: 'bg-amber-400',
    OPTIONAL: 'bg-sky-400'
}[String(t).toUpperCase()] || 'bg-emerald-400')

/* ---- Year Navigation ---- */
const prevYear = () => year.value--
const nextYear = () => year.value++
</script>
