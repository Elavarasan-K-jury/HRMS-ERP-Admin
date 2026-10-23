<template>
    <!-- READ-ONLY list of the employees currently associated with the selected
         policy (Keka columns). Flat, card-free layout — this section lives
         inside the existing policy detail panel. Server-side search +
         pagination via GET /time-tracking-policies/:id/assignments; employee
         count comes from GET /time-tracking-policies/employee-counts (never
         from the current page length). -->
    <div class="flex flex-col gap-3" data-testid="ttp-assignments-root">
        <!-- Section header: heading + count (left), search (right) -->
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
                <h4 class="text-sm font-semibold text-white/90">Assigned employees</h4>
                <p class="text-xs text-white/55 mt-1" data-testid="ttp-assignments-count">
                    {{ policyCount }} employee{{ policyCount === 1 ? '' : 's' }}
                </p>
            </div>
            <div class="min-w-[220px] max-w-[320px]">
                <UiSearch v-model="search" color="#4aff7a" size="sm" rounded="lg"
                    placeholder="Search employees..." data-testid="ttp-assignments-search" />
            </div>
        </div>

        <!-- Loading skeleton -->
        <template v-if="loading && !rows.length">
            <div class="flex flex-col gap-2">
                <div class="h-4 w-1/3 bg-white/5 animate-pulse rounded" />
                <div v-for="i in 3" :key="i" class="h-8 bg-white/[0.03] animate-pulse rounded" />
            </div>
        </template>

        <!-- Employee table (Keka column order) — plain, no card wrapper -->
        <div v-else-if="rows.length" class="overflow-x-auto" data-testid="ttp-assignments-list">
            <table class="w-full text-sm">
                <thead>
                    <tr class="border-b border-white/10 text-left text-xs text-white/50">
                        <th class="py-2.5 pr-3 font-medium">Employee Number</th>
                        <th class="py-2.5 pr-3 font-medium">Employee Name</th>
                        <th class="py-2.5 pr-3 font-medium">Department</th>
                        <th class="py-2.5 pr-3 font-medium">Job Title</th>
                        <th class="py-2.5 pr-3 font-medium">Reporting To</th>
                        <th class="py-2.5 font-medium">Location</th>
                    </tr>
                </thead>
                <tbody>
                <tr v-for="a in rows" :key="a.employee_id"
                    class="border-b border-white/5 hover:bg-white/5 transition-colors"
                    data-testid="ttp-assignment-row" :data-employee-id="a.employee_id">
                    <td class="py-2.5 pr-3 text-white/60">{{ a.employee_number || '—' }}</td>
                    <td class="py-2.5 pr-3 text-white/90 truncate max-w-[200px]">{{ a.employee_name || '—' }}</td>
                    <td class="py-2.5 pr-3 text-white/60">{{ a.department || '—' }}</td>
                    <td class="py-2.5 pr-3 text-white/60">{{ a.job_title || '—' }}</td>
                    <td class="py-2.5 pr-3 text-white/60">{{ a.reporting_to || '—' }}</td>
                    <td class="py-2.5 text-white/60">{{ a.location || '—' }}</td>
                </tr>
                </tbody>
            </table>
        </div>

        <!-- Empty -->
        <div v-else class="py-5 text-center text-sm text-white/50" data-testid="ttp-assignments-empty">
            {{ search ? 'No assigned employees match your search.' : 'No employees assigned to this policy yet.' }}
        </div>

        <!-- Pagination (server-side) -->
        <div v-if="rows.length"
            class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-white/10">
            <div class="flex items-center gap-2 text-xs text-white/70">
                <span>Rows</span>
                <select v-model.number="limit" data-testid="ttp-assignments-limit" @change="changeLimit"
                    class="rounded border border-white/15 bg-black/20 px-2 py-1 text-white/90 outline-none">
                    <option v-for="n in [10, 25, 50]" :key="n" :value="n">{{ n }}</option>
                </select>
                <span class="mx-1 opacity-50">&middot;</span>
                <span class="text-white">{{ rangeStart }}–{{ rangeEnd }}</span> of
                <span class="text-white">{{ total }}</span>
                <span class="mx-1 opacity-50">&middot;</span>
                Page <span class="text-white">{{ page }}</span> of
                <span class="text-white">{{ totalPages }}</span>
            </div>
            <div class="flex items-center gap-1.5">
                <button class="btn-lite" data-testid="ttp-assignments-prev"
                    :disabled="page <= 1 || loading" @click="prevPage">
                    <Icon name="lucide:chevron-left" class="w-4 h-4" /> Prev
                </button>
                <button class="btn-lite" data-testid="ttp-assignments-next"
                    :disabled="page >= totalPages || loading" @click="nextPage">
                    Next <Icon name="lucide:chevron-right" class="w-4 h-4" />
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'

const props = defineProps({
    policy: { type: Object, required: true },
})

/* --------------------------- assigned employees --------------------------- */
// Server-paginated, employee-enriched, CURRENT explicit assignments
// (current_only=true). Rows never leave the server beyond the current page.
const rows = ref([])
const total = ref(0)
const page = ref(1)
const limit = ref(10)
const search = ref('')
const loading = ref(false)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit.value)))
const rangeStart = computed(() => (total.value === 0 ? 0 : (page.value - 1) * limit.value + 1))
const rangeEnd = computed(() => Math.min(total.value, page.value * limit.value))

const loadRows = async () => {
    const { $api } = useNuxtApp()
    loading.value = true
    try {
        const { data } = await $api.get(`/time-tracking-policies/${props.policy.id}/assignments`, {
            params: {
                page: page.value,
                limit: limit.value,
                search: search.value || undefined,
                current_only: true,
            },
        })
        rows.value = data?.employees || []
        total.value = Number(data?.total || 0)
    } catch (err) {
        console.error('[ttp-assignments] load:', err)
        rows.value = []
        total.value = 0
    } finally {
        loading.value = false
    }
}

// Debounced server-side search (project pattern): every change resets to
// page 1 and refetches the filtered result set.
watch(search, () => {
    clearTimeout(search._t)
    search._t = setTimeout(() => { page.value = 1; loadRows() }, 400)
})
const changeLimit = () => { page.value = 1; loadRows() }
const prevPage = () => { if (page.value > 1) { page.value -= 1; loadRows() } }
const nextPage = () => { if (page.value < totalPages.value) { page.value += 1; loadRows() } }

/* ------------------------------ employee count ---------------------------- */
// Locked requirement: the displayed count ALWAYS comes from the counts
// endpoint (server-side current-window DISTINCT semantics) — never from the
// current page length.
const policyCount = ref(0)

const loadCount = async () => {
    const { $api } = useNuxtApp()
    try {
        const { data } = await $api.get('/time-tracking-policies/employee-counts')
        policyCount.value = Number(data?.counts?.[props.policy.id] ?? 0)
    } catch (err) {
        console.error('[ttp-assignments] count:', err)
        policyCount.value = 0
    }
}

const reload = () => {
    page.value = 1
    loadRows()
    loadCount()
}

onMounted(reload)
watch(() => props.policy?.id, () => {
    rows.value = []
    total.value = 0
    search.value = ''
    reload()
})
</script>
