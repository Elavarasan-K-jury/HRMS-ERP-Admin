<template>
  <label
    class="flex items-start gap-3 rounded-xl border p-4 transition-colors cursor-pointer"
    :class="disabled ? 'opacity-50 cursor-not-allowed border-white/10 bg-white/5' : (selected ? 'border-brand-400/60 bg-white/10' : 'border-white/15 bg-white/5 hover:bg-white/10')"
  >
    <input
      :id="inputId"
      type="checkbox"
      class="mt-1 h-4 w-4 shrink-0 accent-brand-400"
      :checked="selected"
      :disabled="disabled"
      :aria-describedby="descId"
      @change="$emit('toggle', reason.id)"
    />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-semibold text-white/90">{{ reason.title }}</div>
      <div :id="descId" class="text-xs text-white/55 mt-0.5">{{ reason.description }}</div>
      <div v-if="disabled" class="text-[11px] text-white/45 mt-1">Already used in another policy</div>
    </div>
  </label>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({
  reason: { type: Object, required: true },
  selected: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})
defineEmits(['toggle'])
const inputId = computed(() => `penalization-reason-${props.reason.id}`)
const descId = computed(() => `penalization-reason-desc-${props.reason.id}`)
</script>
