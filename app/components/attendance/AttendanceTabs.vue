<template>
    <nav class="att-tabs" role="tablist">
        <button v-for="t in tabs" :key="t.value" type="button" role="tab"
            :aria-selected="t.value === active" class="att-tab" :class="{ active: t.value === active }"
            @click="onChange(t.value)">
            {{ t.label }}
        </button>
    </nav>
</template>

<script setup>
const props = defineProps({
    active: { type: String, default: 'logs' },
})

const emit = defineEmits(['change'])

const tabs = [
    { label: 'Attendance Log', value: 'logs' },
    { label: 'Calendar', value: 'calendar' },
    { label: 'Attendance Requests', value: 'requests' },
    { label: 'Overtime Requests', value: 'overtime' },
]

const onChange = (value) => {
    if (props.active === value) return
    emit('change', value)
}
</script>

<style scoped>
.att-tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    height: 44px;
    padding: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.15);
    background: transparent;
    overflow-x: auto;
    scrollbar-width: none;
}

.att-tabs::-webkit-scrollbar {
    display: none;
}

.att-tab {
    position: relative;
    flex: 0 0 auto;
    height: 100%;
    padding: 0 14px;
    border: 0;
    background: transparent;
    color: rgba(255, 255, 255, 0.70);
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    transition: color .15s ease;
}

.att-tab:hover {
    color: rgba(255, 255, 255, 0.9);
}

.att-tab.active {
    color: #4aff7a;
}

.att-tab::after {
    content: '';
    position: absolute;
    left: 0.75rem;
    right: 0.75rem;
    bottom: -1px;
    height: 2px;
    border-radius: 9999px;
    background: transparent;
    transition: background-color .3s, box-shadow .3s;
}

.att-tab.active::after {
    background: #4aff7a;
    box-shadow: 0 0 12px rgba(74, 255, 122, 0.8);
}
</style>
