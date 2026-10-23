<template>
    <div class="rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 flex flex-col gap-3"
        data-testid="ttp-ip-section">
        <div>
            <h4 class="text-sm font-semibold text-white/90">Allowed IP networks</h4>
            <p class="text-xs text-white/55 mt-1">Select the IP networks from which employees can mark attendance
                through Web Clock-in.</p>
        </div>

        <!-- Initial load -->
        <div v-if="loading" data-testid="ttp-ip-loading"
            class="rounded-lg border border-white/10 bg-white/5 px-4 py-4 text-center">
            <p class="text-sm text-white/55">Loading IP networks...</p>
        </div>

        <!-- Empty: no networks configured at all -->
        <div v-else-if="!networks.length" data-testid="ttp-ip-empty-configured"
            class="rounded-lg border border-white/10 bg-white/5 px-4 py-4 text-center">
            <p class="text-sm font-semibold text-white/85">No IP networks configured</p>
            <p class="text-xs text-white/55 mt-1">Configure IP networks in Organization Settings before enabling IP
                restriction for Web Clock-in.</p>
        </div>

        <template v-else>
            <!-- Search spans the full width of the section -->
            <UiSearch v-model="search" color="#fff" placeholder="Search IP networks..." data-testid="ttp-ip-search"
                full-width />

            <!-- Summary row: available + selected count + select all -->
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2 min-w-0 flex-wrap">
                    <span class="text-xs text-white/45" data-testid="ttp-ip-available">{{ networks.length }}
                        network{{ networks.length === 1 ? '' : 's' }} available</span>
                    <span class="text-white/20" aria-hidden="true">·</span>
                    <span class="text-xs font-medium text-white/75" data-testid="ttp-ip-count">{{ modelValue.length }}
                        IP network{{ modelValue.length === 1 ? '' : 's' }} selected</span>
                </div>
                <button type="button" data-testid="ttp-ip-select-all"
                    class="shrink-0 text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
                    @click="toggleSelectAll">
                    {{ allSelected ? 'Deselect all' : 'Select all' }}
                </button>
            </div>

            <!-- Network cards: two-column grid on desktop, single column on mobile -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2" data-testid="ttp-ip-list">
                <label v-for="n in filteredNetworks" :key="n.id" data-testid="ttp-ip-row" :data-network-id="n.id"
                    class="flex items-start gap-3 rounded-lg border px-3.5 py-3 cursor-pointer transition-colors"
                    :class="rowClass(n)">
                    <input type="checkbox"
                        class="shrink-0 mt-0.5 w-4 h-4 rounded border-white/20 bg-white/10 text-emerald-400 focus:ring-emerald-400/50"
                        :checked="modelValue.includes(n.id)" @change="toggle(n)" />
                    <span class="min-w-0 flex-1">
                        <span class="block text-sm font-medium text-white/90 truncate">{{ n.name }}</span>
                        <span class="block text-xs text-white/50 mt-1 break-all">{{ address(n) }}</span>
                    </span>
                </label>

                <div v-if="!filteredNetworks.length" data-testid="ttp-ip-empty-search"
                    class="md:col-span-2 px-3 py-6 text-center text-sm text-white/50">
                    No IP networks found
                </div>
            </div>
        </template>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { mapNetwork, ipNetworkAddress } from '~/data/ipNetwork'

const props = defineProps({
    modelValue: { type: Array, default: () => [] }, // selectedIpNetworkIds — IDs only, never IP strings
})
const emit = defineEmits(['update:modelValue'])

// Real Organization IP Configuration records (GET /ip-networks) — the same
// module the Organization Settings page manages. No duplicate network data.
//
// Business rule: OrganizationIpNetwork.is_enabled controls ONLY the
// organization's PORTAL IP restriction. Web Clock-in selection is a separate
// concept — every non-deleted network returned by the API is a valid
// selector candidate, regardless of is_enabled.
const networks = ref([])
const loading = ref(true)

const loadNetworks = async () => {
    const { $api } = useNuxtApp()
    try {
        const { data } = await $api.get('/ip-networks')
        networks.value = (data?.networks || []).map(mapNetwork).filter(Boolean)
    } catch (err) {
        console.error('[ttp-ip-selector] fetchNetworks:', err)
        networks.value = []
    } finally {
        loading.value = false
    }
}
onMounted(loadNetworks)

const search = ref('')

const filteredNetworks = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return networks.value
    return networks.value.filter(n =>
        n.name.toLowerCase().includes(q)
        || (n.fromIp || '').toLowerCase().includes(q)
        || (n.toIp || '').toLowerCase().includes(q)
        || ipNetworkAddress(n).toLowerCase().includes(q),
    )
})

const address = (n) => ipNetworkAddress(n)
const isSelected = (n) => props.modelValue.includes(n.id)

const rowClass = (n) => {
    if (isSelected(n)) return 'border-emerald-400/30 bg-emerald-500/10'
    return 'border-white/10 hover:bg-white/5'
}

const toggle = (n) => {
    const next = isSelected(n)
        ? props.modelValue.filter(id => id !== n.id)
        : [...props.modelValue, n.id]
    emit('update:modelValue', next)
}

const allSelected = computed(() =>
    networks.value.length > 0
    && networks.value.every(n => props.modelValue.includes(n.id)),
)

const toggleSelectAll = () => {
    const allIds = networks.value.map(n => n.id)
    if (allSelected.value) {
        emit('update:modelValue', props.modelValue.filter(id => !allIds.includes(id)))
    } else {
        emit('update:modelValue', [...new Set([...props.modelValue, ...allIds])])
    }
}
</script>
