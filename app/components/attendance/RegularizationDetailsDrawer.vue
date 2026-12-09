<template>
    <Teleport to="body">
        <Transition name="reg-details-slide">
            <div v-if="open" class="fixed inset-0 z-[150] flex justify-end bg-black/60 backdrop-blur-sm"
                @click.self="close">
                <section ref="panelRef" role="dialog" aria-modal="true" aria-labelledby="reg-details-title"
                    tabindex="-1" @keydown="onKeydown"
                    class="flex h-full w-screen flex-col border-l border-white/15 bg-[#0F1B2A]/90 backdrop-blur-2xl text-white shadow-[-24px_0_80px_rgba(0,0,0,0.7)] outline-none min-[480px]:w-[400px] min-[480px]:max-w-[100vw]">
                    <header class="flex shrink-0 items-center justify-between border-b border-white/15 px-5 py-4">
                        <h2 id="reg-details-title" class="text-lg font-medium text-white/90">Regularization Details</h2>
                        <button type="button" aria-label="Close details"
                            class="rounded p-1 text-white/50 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                            @click="close">
                            <Icon name="lucide:x" class="h-5 w-5" />
                        </button>
                    </header>

                    <div class="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                        <div class="rounded-md border border-white/10 bg-white/[0.04] p-4">
                            <p class="text-[11px] uppercase tracking-[0.18em] text-white/40">Period</p>
                            <p class="mt-1.5 text-lg text-white/90" data-testid="reg-details-period">
                                {{ periodLabel }}
                            </p>
                        </div>

                        <div class="rounded-md border border-white/10 bg-white/[0.04] p-4">
                            <p class="text-[11px] uppercase tracking-[0.18em] text-white/40">Balance</p>
                            <p class="mt-1.5 text-lg text-white/90" data-testid="reg-details-balance">
                                {{ remainingCount }}/{{ limit }} requests
                            </p>
                            <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                                <div class="h-full rounded-full bg-brand-400" :style="{ width: `${percent}%` }" />
                            </div>
                            <p class="mt-2 text-xs text-white/45">
                                {{ usedCount }} used this period
                            </p>
                        </div>
                    </div>

                    <footer class="shrink-0 border-t border-white/15 px-5 py-4">
                        <UiButton color="#ffffff" size="sm" rounded="md" text="Close" :fill-opacity="0"
                            :frost-opacity="0" :glow="0" :blur="0" :border-opacity="0.18" @click="close" />
                    </footer>
                </section>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
    open: { type: Boolean, default: false },
    onClose: { type: Function, default: null },
    periodLabel: { type: String, default: 'This month' },
    remaining: { type: [Number, String], default: 3 },
    used: { type: [Number, String], default: 0 },
    limit: { type: [Number, String], default: 3 },
})

const emit = defineEmits(['close'])
const panelRef = ref(null)

const remainingCount = computed(() => Math.max(0, Number(props.remaining ?? (Number(props.limit) - Number(props.used)))))
const usedCount = computed(() => Number(props.used ?? (Number(props.limit) - Number(props.remaining))))
const percent = computed(() => {
    const total = Number(props.limit)
    return total > 0 ? Math.min(100, Math.round((remainingCount.value / total) * 100)) : 0
})

function close() {
    if (typeof props.onClose === 'function') props.onClose()
    emit('close')
}

function onKeydown(event) {
    if (event.key === 'Escape') {
        event.stopPropagation()
        close()
    }
}

function onDocumentKeydown(event) {
    if (event.key === 'Escape' && props.open) close()
}

watch(() => props.open, async (open) => {
    if (open) {
        await nextTick()
        panelRef.value?.focus()
    }
})

onMounted(() => document.addEventListener('keydown', onDocumentKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onDocumentKeydown))
</script>

<style scoped>
.reg-details-slide-enter-active,
.reg-details-slide-leave-active {
    transition: opacity 0.25s ease;
}

.reg-details-slide-enter-active > section,
.reg-details-slide-leave-active > section {
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.reg-details-slide-enter-from,
.reg-details-slide-leave-to {
    opacity: 0;
}

.reg-details-slide-enter-from > section,
.reg-details-slide-leave-to > section {
    transform: translateX(100%);
}
</style>
