<template>
    <div class="data-table">
        <div v-if="loading" class="dt-loading" aria-hidden="true">
            <div v-for="i in 4" :key="i" class="dt-skeleton" />
        </div>

        <div v-else class="dt-scroll">
            <table class="dt-table">
                <thead>
                    <tr>
                        <th v-for="col in columns" :key="col.key" :style="col.minWidth ? { minWidth: col.minWidth } : null">
                            {{ col.label }}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in pagedRows" :key="row.id">
                        <td v-for="col in columns" :key="col.key" :style="col.minWidth ? { minWidth: col.minWidth } : null">
                            <template v-if="col.type === 'status'">
                                <StatusBadge :status="row.status" />
                            </template>

                            <template v-else-if="col.type === 'date-sync'">
                                <span class="dt-date">
                                    <span>{{ formatDate(row.date) }}</span>
                                    <Icon name="lucide:refresh-cw" class="dt-sync" />
                                </span>
                            </template>

                            <template v-else-if="col.type === 'date'">
                                {{ formatDate(row.date) }}
                            </template>

                            <template v-else-if="col.type === 'time'">
                                <span v-if="row[col.key]">{{ formatTime(row[col.key]) }}</span>
                                <span v-else class="dt-empty">—</span>
                            </template>

                            <template v-else-if="col.type === 'time-range'">
                                <span v-if="row.from && row.to">{{ formatTime(row.from) }} - {{ formatTime(row.to) }}</span>
                                <span v-else-if="row.partialMinutes" class="dt-muted">
                                    {{ row.partialType === 'LEAVE_EARLY' ? 'Leave early' : 'Late arrival' }} · {{ row.partialMinutes }} min
                                </span>
                                <span v-else class="dt-empty">—</span>
                            </template>

                            <template v-else-if="col.type === 'date-range'">
                                <span v-if="row[col.key]">{{ row[col.key] }}</span>
                                <span v-else class="dt-empty">—</span>
                            </template>

                            <template v-else-if="col.type === 'last-action'">
                                <div v-if="row.lastActionBy && row.lastActionBy.name" class="dt-last">
                                    <span class="dt-last-name">{{ row.lastActionBy.name }}</span>
                                    <span v-if="row.lastActionBy.date" class="dt-last-date">on {{ formatDate(row.lastActionBy.date) }}</span>
                                </div>
                                <span v-else class="dt-empty">—</span>
                            </template>

                            <template v-else-if="col.type === 'log'">
                                <div v-if="row.log && row.log.label" class="dt-log">
                                    <button type="button" class="dt-log-line" @click="$emit('open-log', row)">
                                        {{ row.log.label }}<template v-if="row.log.time"> : {{ formatTime(row.log.time) }}</template>
                                        <Icon name="lucide:arrow-up-right" class="dt-log-icon" />
                                    </button>
                                    <span v-if="row.log.from" class="dt-log-from">From {{ formatTime(row.log.from) }}</span>
                                </div>
                                <span v-else class="dt-empty">—</span>
                            </template>

                            <template v-else-if="col.type === 'actions'">
                                <div class="dt-actions">
                                    <button type="button" class="dt-icon-btn" aria-label="View note"
                                        @click="openComment(row)">
                                        <Icon name="lucide:message-square" class="h-4 w-4" />
                                    </button>
                                    <button type="button" class="dt-icon-btn" aria-label="More actions"
                                        @click.stop="openMenu(row, $event)">
                                        <Icon name="lucide:more-vertical" class="h-4 w-4" />
                                    </button>
                                </div>
                            </template>

                            <template v-else-if="col.type === 'muted'">
                                <span :class="row[col.key] ? 'dt-muted' : 'dt-empty'">{{ row[col.key] || '—' }}</span>
                            </template>

                            <template v-else>
                                <span v-if="row[col.key]">{{ row[col.key] }}</span>
                                <span v-else class="dt-empty">—</span>
                            </template>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div v-if="!loading" class="dt-footer">
            <span class="dt-range">
                {{ total ? startIndex + 1 : 0 }} to {{ endIndex }} of {{ total }}
            </span>
            <button type="button" class="dt-page-btn" :disabled="page <= 1" aria-label="First page" @click="goTo(1)">
                <Icon name="lucide:chevrons-left" class="h-4 w-4" />
            </button>
            <button type="button" class="dt-page-btn" :disabled="page <= 1" aria-label="Previous page" @click="goTo(page - 1)">
                <Icon name="lucide:chevron-left" class="h-4 w-4" />
            </button>
            <span class="dt-page-info">Page {{ page }} of {{ pageCount }}</span>
            <button type="button" class="dt-page-btn" :disabled="page >= pageCount" aria-label="Next page" @click="goTo(page + 1)">
                <Icon name="lucide:chevron-right" class="h-4 w-4" />
            </button>
            <button type="button" class="dt-page-btn" :disabled="page >= pageCount" aria-label="Last page" @click="goTo(pageCount)">
                <Icon name="lucide:chevrons-right" class="h-4 w-4" />
            </button>
        </div>

        <Teleport to="body">
            <div v-if="menu" class="dt-overlay" @click="closeMenu" />
            <div v-if="menu" class="dt-menu" :style="menuStyle" @click.stop>
                <button v-if="isPending(menu.row.status)" type="button" class="dt-menu-item" @click="withdrawRow">
                    <Icon name="lucide:undo-2" class="h-4 w-4" />
                    <span>Withdraw</span>
                </button>
                <button type="button" class="dt-menu-item" @click="viewDetails">
                    <Icon name="lucide:eye" class="h-4 w-4" />
                    <span>View details</span>
                </button>
            </div>

            <div v-if="commentRow" class="dt-overlay" @click="commentRow = null" />
            <div v-if="commentRow" class="dt-comment" role="dialog" aria-label="Request note">
                <div class="dt-comment-head">
                    <p class="dt-comment-title">Note</p>
                    <button type="button" class="dt-icon-btn" aria-label="Close" @click="commentRow = null">
                        <Icon name="lucide:x" class="h-4 w-4" />
                    </button>
                </div>
                <p class="dt-comment-text">{{ commentRow.note || 'No note provided.' }}</p>
                <p v-if="commentRow.reason" class="dt-comment-text muted">Reason: {{ commentRow.reason }}</p>
            </div>
        </Teleport>
    </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import StatusBadge from './StatusBadge.vue'

const props = defineProps({
    columns: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    use24Hour: { type: Boolean, default: false },
    pageSize: { type: Number, default: 10 },
    loading: { type: Boolean, default: false },
})

const emit = defineEmits(['withdraw', 'open-log'])

const page = ref(1)
const menu = ref(null)
const commentRow = ref(null)

const total = computed(() => props.rows.length)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / props.pageSize)))
const startIndex = computed(() => (page.value - 1) * props.pageSize)
const endIndex = computed(() => Math.min(startIndex.value + props.pageSize, total.value))
const pagedRows = computed(() => props.rows.slice(startIndex.value, endIndex.value))

const menuStyle = computed(() => {
    if (!menu.value) return {}
    return {
        top: `${menu.value.top}px`,
        left: `${menu.value.left}px`,
    }
})

watch(() => props.rows, () => {
    page.value = 1
    closeMenu()
})

watch(pageCount, (count) => {
    if (page.value > count) page.value = count
})

function goTo(target) {
    const next = Math.min(Math.max(1, target), pageCount.value)
    if (next !== page.value) page.value = next
}

function formatDate(value) {
    if (!value) return ''
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return String(value)
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatTime(value) {
    if (!value) return ''
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return String(value)
    return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: !props.use24Hour,
    })
}

function isPending(status) {
    const value = String(status || '').toUpperCase()
    return value === 'PENDING' || value === 'IN_PROGRESS'
}

function openMenu(row, event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const width = 176
    const left = Math.min(rect.right - width, (window.innerWidth || 1024) - width - 8)
    menu.value = { row, top: rect.bottom + 6, left: Math.max(8, left) }
}

function closeMenu() {
    menu.value = null
}

function withdrawRow() {
    if (!menu.value) return
    const row = menu.value.row
    closeMenu()
    emit('withdraw', row)
}

function viewDetails() {
    if (!menu.value) return
    const row = menu.value.row
    closeMenu()
    commentRow.value = row
}

function openComment(row) {
    commentRow.value = row
}
</script>

<style scoped>
.data-table {
    width: 100%;
}

.dt-scroll {
    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: thin;
    scrollbar-color: #3a4b5e #1d3650;
}

.dt-scroll::-webkit-scrollbar {
    height: 8px;
}

.dt-scroll::-webkit-scrollbar-track {
    background: #1d3650;
    border-radius: 999px;
}

.dt-scroll::-webkit-scrollbar-thumb {
    background: #3a4b5e;
    border-radius: 999px;
}

.dt-table {
    width: max-content;
    min-width: 100%;
    border-collapse: collapse;
    color: var(--text, #e3e8eb);
}

.dt-table th {
    position: sticky;
    top: 0;
    z-index: 2;
    height: 34px;
    padding: 0 16px;
    background: var(--surface-2, #12233a);
    color: var(--text-muted, #8a97a6);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .4px;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid var(--border, #1d3650);
}

.dt-table th + th {
    border-left: 1px solid var(--border, #1d3650);
}

.dt-table td {
    height: 71px;
    padding: 12px 16px;
    font-size: 14px;
    vertical-align: middle;
    white-space: nowrap;
    border-bottom: 1px solid var(--border, #1d3650);
}

.dt-table td + td {
    border-left: 1px solid var(--border, #1d3650);
}

.dt-table tbody tr:last-child td {
    border-bottom: none;
}

.dt-table tbody tr:hover td {
    background: var(--surface-2, #12233a);
}

.dt-date {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
}

.dt-sync {
    width: 15px;
    height: 15px;
    color: var(--primary, #4aff7a);
    flex-shrink: 0;
}

.dt-last {
    display: flex;
    flex-direction: column;
    gap: 3px;
    white-space: normal;
    min-width: 130px;
}

.dt-last-name {
    color: var(--text, #e3e8eb);
}

.dt-last-date {
    color: var(--text-muted, #8a97a6);
    font-size: 12px;
}

.dt-log {
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.dt-log-line {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--text, #e3e8eb);
    text-align: left;
}

.dt-log-line:hover {
    color: var(--primary, #4aff7a);
}

.dt-log-icon {
    width: 14px;
    height: 14px;
    color: #e5604d;
}

.dt-log-from {
    color: var(--text-muted, #8a97a6);
    font-size: 11px;
}

.dt-muted {
    color: var(--text-muted, #8a97a6);
    white-space: normal;
}

.dt-empty {
    color: #58636d;
}

.dt-actions {
    display: flex;
    align-items: center;
    gap: 6px;
}

.dt-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 4px;
    color: var(--text-muted, #8a97a6);
    transition: color .15s ease, background .15s ease;
}

.dt-icon-btn:hover {
    color: var(--primary, #4aff7a);
    background: rgba(70, 132, 200, .1);
}

.dt-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    height: 60px;
    padding: 0 18px;
    border-top: 1px solid var(--border, #1d3650);
    color: var(--text, #e3e8eb);
    font-size: 14px;
}

.dt-range {
    margin-right: 8px;
}

.dt-page-info {
    padding: 0 8px;
}

.dt-page-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 4px;
    color: var(--text, #e3e8eb);
    transition: background .15s ease;
}

.dt-page-btn:hover:not(:disabled) {
    background: rgba(70, 132, 200, .12);
}

.dt-page-btn:disabled {
    color: #35526f;
    cursor: default;
}

.dt-loading {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
}

.dt-skeleton {
    height: 46px;
    border-radius: 3px;
    background: rgba(70, 132, 200, .08);
    animation: dt-pulse 1.4s ease-in-out infinite;
}

@keyframes dt-pulse {
    0%, 100% { opacity: .5; }
    50% { opacity: 1; }
}

.dt-overlay {
    position: fixed;
    inset: 0;
    z-index: 90;
}

.dt-menu {
    position: fixed;
    z-index: 91;
    width: 176px;
    padding: 6px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 6px;
    background: #12222f;
    box-shadow: 0 16px 40px rgba(0, 0, 0, .5);
}

.dt-menu-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 10px;
    border-radius: 4px;
    color: #d5dee7;
    font-size: 14px;
    text-align: left;
    transition: background .15s ease, color .15s ease;
}

.dt-menu-item:hover {
    background: rgba(70, 132, 200, .12);
    color: #fff;
}

.dt-comment {
    position: fixed;
    z-index: 91;
    top: 50%;
    left: 50%;
    width: 360px;
    max-width: calc(100vw - 32px);
    transform: translate(-50%, -50%);
    padding: 16px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 6px;
    background: #12222f;
    box-shadow: 0 20px 60px rgba(0, 0, 0, .55);
}

.dt-comment-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}

.dt-comment-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--text, #e3e8eb);
}

.dt-comment-text {
    font-size: 14px;
    color: var(--text, #e3e8eb);
    line-height: 1.5;
    white-space: normal;
}

.dt-comment-text.muted {
    margin-top: 8px;
    color: var(--text-muted, #8a97a6);
    font-size: 13px;
}
</style>
