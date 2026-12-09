<template>
    <div class="warning-banner" :class="`variant-${variant}`" role="alert">
        <Icon name="lucide:alert-triangle" class="wb-icon" />
        <span class="wb-text"><slot /></span>
    </div>
</template>

<script setup>
defineProps({
    variant: { type: String, default: 'warn' }, // warn | info
})
</script>

<style scoped>
.warning-banner {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px 16px;
    border: 1px solid var(--warn, #ed8537);
    border-radius: 3px;
    background: transparent;
    font-size: 16px;
    line-height: 1.4;
}

.variant-warn {
    color: var(--warn, #ed8537);
}

.variant-info {
    border-color: var(--primary-text, #4aff7a);
    color: var(--text, #e3e8eb);
}

.wb-icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    margin-top: 1px;
    color: var(--warn, #ed8537);
}

.variant-info .wb-icon {
    color: var(--primary-text, #4aff7a);
}

.wb-text {
    min-width: 0;
}
</style>
