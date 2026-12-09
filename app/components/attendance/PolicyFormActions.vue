<template>
  <div class="flex items-center justify-end gap-3" data-testid="policy-form-actions">
    <UiButton
      color="#fff"
      text="Cancel"
      size="sm"
      :fill-opacity="0.12"
      :frost-opacity="0.04"
      :disabled="saving"
      data-testid="policy-form-cancel"
      @click="$emit('cancel')"
    />
    <div class="relative group">
      <UiButton
        color="#4aff7a"
        text="Save"
        size="sm"
        :fill-opacity="0.95"
        :frost-opacity="0"
        :loading="saving"
        :disabled="saving || !canSave"
        class="!text-[#0d151c] font-semibold"
        data-testid="policy-form-save"
        @click="$emit('save')"
      />
      <div
        v-if="!canSave && saveDisabledReason"
        class="pointer-events-none absolute bottom-full right-0 mb-2 hidden w-max max-w-[260px] rounded-lg border border-white/15 bg-[rgba(20,20,30,0.95)] px-3 py-2 text-[11px] text-white/80 shadow-xl group-hover:block z-10"
        role="tooltip"
      >
        {{ saveDisabledReason }}
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  saving: { type: Boolean, default: false },
  canSave: { type: Boolean, default: true },
  saveDisabledReason: { type: String, default: '' },
})
defineEmits(['save', 'cancel'])
</script>
