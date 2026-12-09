<template>
    <section class="request-section">
        <header class="rs-header">
            <h2 class="rs-title">{{ title }}</h2>
            <div class="rs-header-right">
                <span class="rs-range">{{ dateRange }}</span>
                <div class="rs-kebab-wrap">
                    <button type="button" class="rs-kebab" :class="{ open: menuOpen }"
                        aria-label="More options" :aria-expanded="menuOpen" @click.stop="toggleMenu">
                        <Icon name="lucide:more-vertical" class="h-5 w-5" />
                    </button>
                    <div v-if="menuOpen" class="rs-menu" @click.stop>
                        <button type="button" class="rs-menu-item" @click="toggleRangePicker">
                            <Icon name="lucide:calendar-range" class="h-4 w-4" />
                            <span>Select date range</span>
                        </button>
                        <div v-if="rangePickerOpen" class="rs-range-picker">
                            <label>
                                <span>From</span>
                                <input v-model="draftStart" type="date" />
                            </label>
                            <label>
                                <span>To</span>
                                <input v-model="draftEnd" type="date" />
                            </label>
                            <div class="rs-range-actions">
                                <button type="button" class="rs-btn-ghost" @click="resetRange">Reset</button>
                                <button type="button" class="rs-btn-primary" @click="applyRange">Apply</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>
        <div class="rs-divider" />

        <div class="rs-body">
            <div v-if="loading" class="rs-loading" aria-hidden="true">
                <div v-for="i in 2" :key="i" class="rs-skeleton" />
            </div>
            <div v-else-if="!rows.length" class="rs-empty">{{ emptyText }}</div>
            <DataTable v-else :columns="columns" :rows="rows" :use24-hour="use24Hour"
                @withdraw="$emit('withdraw', $event)" @open-log="$emit('open-log', $event)" />
        </div>

        <div v-if="menuOpen" class="rs-overlay" @click="closeMenu" />
    </section>
</template>

<script setup>
import { ref } from 'vue'
import DataTable from './DataTable.vue'

const props = defineProps({
    title: { type: String, required: true },
    dateRange: { type: String, default: '' },
    columns: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    emptyText: { type: String, default: '' },
    loading: { type: Boolean, default: false },
    rangeStart: { type: String, default: '' },
    rangeEnd: { type: String, default: '' },
    use24Hour: { type: Boolean, default: false },
})

const emit = defineEmits(['withdraw', 'open-log', 'range-change'])

const menuOpen = ref(false)
const rangePickerOpen = ref(false)
const draftStart = ref(props.rangeStart || '')
const draftEnd = ref(props.rangeEnd || '')

function toggleMenu() {
    menuOpen.value = !menuOpen.value
    if (!menuOpen.value) rangePickerOpen.value = false
}

function closeMenu() {
    menuOpen.value = false
    rangePickerOpen.value = false
}

function toggleRangePicker() {
    rangePickerOpen.value = !rangePickerOpen.value
    if (rangePickerOpen.value) {
        draftStart.value = props.rangeStart || ''
        draftEnd.value = props.rangeEnd || ''
    }
}

function applyRange() {
    let start = draftStart.value || ''
    let end = draftEnd.value || ''
    if (start && end && start > end) [start, end] = [end, start]
    rangePickerOpen.value = false
    menuOpen.value = false
    emit('range-change', { start, end })
}

function resetRange() {
    draftStart.value = props.rangeStart || ''
    draftEnd.value = props.rangeEnd || ''
    rangePickerOpen.value = false
    emit('range-change', { start: props.rangeStart || '', end: props.rangeEnd || '' })
}
</script>

<style scoped>
.request-section {
    position: relative;
    background: var(--bg, rgba(255, 255, 255, 0.06));
    border: 1px solid var(--border, rgba(255, 255, 255, 0.15));
    border-radius: 8px;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
}

.rs-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 80px;
    padding: 0 20px;
}

.rs-title {
    margin: 0;
    font-size: 18px;
    font-weight: 400;
    color: var(--text, #e3e8eb);
    line-height: 1.3;
}

.rs-header-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
}

.rs-range {
    font-size: 16px;
    font-weight: 400;
    color: var(--text, #e3e8eb);
    white-space: nowrap;
}

.rs-kebab-wrap {
    position: relative;
}

.rs-kebab {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 4px;
    color: var(--text-muted, #8a97a6);
    transition: color .15s ease, background .15s ease;
}

.rs-kebab:hover,
.rs-kebab.open {
    color: var(--primary, #4aff7a);
    background: rgba(70, 132, 200, .1);
}

.rs-divider {
    height: 1px;
    background: var(--border, #1d3650);
}

.rs-body {
    padding: 0;
}

.rs-empty {
    display: flex;
    align-items: center;
    min-height: 42px;
    margin: 20px;
    padding: 0 14px;
    border: 1px solid var(--primary, #4aff7a);
    border-radius: 3px;
    background: var(--info-bg, rgba(70, 132, 200, .1));
    color: var(--primary, #4aff7a);
    font-size: 14px;
    line-height: 1.3;
}

.rs-loading {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
}

.rs-skeleton {
    height: 46px;
    border-radius: 3px;
    background: rgba(70, 132, 200, .08);
    animation: rs-pulse 1.4s ease-in-out infinite;
}

@keyframes rs-pulse {
    0%, 100% { opacity: .5; }
    50% { opacity: 1; }
}

.rs-menu {
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    z-index: 81;
    width: 244px;
    padding: 6px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 6px;
    background: #12222f;
    box-shadow: 0 16px 40px rgba(0, 0, 0, .5);
}

.rs-menu-item {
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

.rs-menu-item:hover {
    background: rgba(70, 132, 200, .12);
    color: #fff;
}

.rs-range-picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--border, #1d3650);
}

.rs-range-picker label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: var(--text-muted, #8a97a6);
}

.rs-range-picker input {
    padding: 6px 8px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 4px;
    background: rgba(15, 27, 42, 0.85);
    color: var(--text, #e3e8eb);
    font-size: 13px;
    color-scheme: dark;
}

.rs-range-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.rs-range-actions button {
    padding: 5px 10px;
    border-radius: 4px;
    font-size: 12px;
}

.rs-btn-ghost {
    color: var(--text-muted, #8a97a6);
}

.rs-btn-ghost:hover {
    color: var(--text, #e3e8eb);
}

.rs-btn-primary {
    background: #4aff7a;
    color: #0d151c;
}

.rs-btn-primary:hover {
    background: #3ad967;
}

.rs-overlay {
    position: fixed;
    inset: 0;
    z-index: 80;
}
</style>
