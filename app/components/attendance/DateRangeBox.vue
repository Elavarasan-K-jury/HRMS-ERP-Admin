<template>
    <div class="date-range-box">
        <div class="drb-zone">
            <span class="drb-label">From</span>
            <span class="drb-value" :class="{ empty: !from }">{{ fromLabel }}</span>
            <input type="date" class="drb-input" :value="from" :max="to || undefined" aria-label="From date"
                @input="$emit('update:from', $event.target.value)" />
        </div>

        <div class="drb-pill">{{ dayCountLabel }}</div>

        <div class="drb-zone right">
            <span class="drb-label">To</span>
            <span class="drb-value" :class="{ empty: !to }">{{ toLabel }}</span>
            <input type="date" class="drb-input" :value="to" :min="from || undefined" aria-label="To date"
                @input="$emit('update:to', $event.target.value)" />
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    from: { type: String, default: '' },
    to: { type: String, default: '' },
})

defineEmits(['update:from', 'update:to'])

function format(value) {
    if (!value) return 'Select date'
    const d = new Date(`${value}T00:00:00`)
    if (Number.isNaN(d.getTime())) return value
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const fromLabel = computed(() => format(props.from))
const toLabel = computed(() => format(props.to))

const dayCount = computed(() => {
    if (!props.from || !props.to) return 0
    const start = new Date(`${props.from}T00:00:00`)
    const end = new Date(`${props.to}T00:00:00`)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
    if (end < start) return 0
    const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1
    return diff > 0 ? diff : 0
})

const dayCountLabel = computed(() => `${dayCount.value} day${dayCount.value === 1 ? '' : 's'}`)
</script>

<style scoped>
.date-range-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 140px;
    padding: 24px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 3px;
    background: transparent;
}

.drb-zone {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1 1 0;
    min-width: 0;
    cursor: pointer;
}

.drb-zone.right {
    align-items: flex-end;
    text-align: right;
}

.drb-label {
    font-size: 14px;
    color: var(--text-muted, #94b0bd);
}

.drb-value {
    font-size: 17px;
    font-weight: 600;
    color: var(--text, #e3e8eb);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
}

.drb-value.empty {
    color: var(--text, #e3e8eb);
    font-weight: 700;
}

.drb-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    border: 0;
    padding: 0;
}

.drb-pill {
    flex: 0 0 auto;
    padding: 8px 22px;
    border: 1px solid var(--border, #1d3650);
    border-radius: 6px;
    font-size: 14px;
    color: var(--text-muted, #94b0bd);
    white-space: nowrap;
}
</style>
