<template>
    <span class="status-badge" :class="tone">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    status: { type: String, default: '' },
})

const value = computed(() => String(props.status || '').toUpperCase())

const label = computed(() => {
    if (value.value === 'APPROVED' || value.value === 'COMPLETED') return 'Approved'
    if (value.value === 'REJECTED') return 'Rejected'
    if (value.value === 'CANCELLED') return 'Cancelled'
    return 'Pending'
})

const tone = computed(() => {
    if (value.value === 'APPROVED' || value.value === 'COMPLETED') return 'is-approved'
    if (value.value === 'REJECTED') return 'is-rejected'
    if (value.value === 'CANCELLED') return 'is-cancelled'
    return 'is-pending'
})
</script>

<style scoped>
.status-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px;
    border: 1px solid transparent;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
}

.is-approved {
    color: #3fb68b;
    background: rgba(63, 182, 139, .12);
    border-color: rgba(63, 182, 139, .35);
}

.is-pending {
    color: #e0a93b;
    background: rgba(224, 169, 59, .12);
    border-color: rgba(224, 169, 59, .35);
}

.is-rejected {
    color: #e5604d;
    background: rgba(229, 96, 77, .12);
    border-color: rgba(229, 96, 77, .35);
}

.is-cancelled {
    color: #8a97a6;
    background: rgba(138, 151, 166, .12);
    border-color: rgba(138, 151, 166, .3);
}
</style>
