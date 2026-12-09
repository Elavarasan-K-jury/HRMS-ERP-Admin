<template>
  <div v-if="modelValue" class="ap-modal-backdrop" @click.self="$emit('update:modelValue', false)">
    <div class="ap-modal" role="dialog" aria-modal="true" :aria-label="title">
      <div class="ap-modal-head">
        <h3>{{ title }}</h3>
        <button type="button" class="ap-icon-btn" aria-label="Close" @click="$emit('update:modelValue', false)"><Icon name="lucide:x" class="w-4 h-4" /></button>
      </div>
      <div class="ap-modal-body">
        <p v-if="message" class="ap-modal-msg">{{ message }}</p>
        <div v-if="warnings.length" class="ap-warnings">
          <div v-for="(w,i) in warnings" :key="i" class="ap-warning">{{ w }}</div>
        </div>
        <label class="ap-field-label" :for="id">{{ label }} <span v-if="required" class="ap-req">*</span></label>
        <textarea :id="id" v-model="localValue" rows="4" class="ap-textarea" :placeholder="placeholder"></textarea>
        <p v-if="error" class="ap-error">{{ error }}</p>
      </div>
      <div class="ap-modal-foot">
        <button type="button" class="ap-btn ap-btn-secondary" @click="$emit('update:modelValue', false)">Cancel</button>
        <button type="button" class="ap-btn" :class="confirmClass" :disabled="loading" @click="submit">
          {{ loading ? 'Please wait...' : confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
const props = defineProps({
  modelValue: Boolean,
  title: { type: String, default: 'Confirm' },
  message: { type: String, default: '' },
  label: { type: String, default: 'Remark' },
  placeholder: { type: String, default: '' },
  confirmText: { type: String, default: 'Confirm' },
  confirmVariant: { type: String, default: 'primary' },
  required: { type: Boolean, default: false },
  warnings: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'confirm'])
const localValue = ref('')
const error = ref('')
const id = `remark-${Math.random().toString(36).slice(2)}`
watch(() => props.modelValue, (v) => { if (v) { localValue.value = ''; error.value = '' } })
const confirmClass = computed(() => props.confirmVariant === 'danger' ? 'ap-btn-danger' : 'ap-btn-primary')
function submit() {
  if (props.required && !localValue.value.trim()) { error.value = 'Remark is required'; return }
  emit('confirm', localValue.value.trim())
}
</script>

<style scoped>
.ap-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.35);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px;}
.ap-modal{width:min(520px,100%);background:var(--ap-card);border:1px solid var(--ap-border);border-radius:8px;box-shadow:0 20px 40px rgba(0,0,0,.2);color:var(--ap-text);}
.ap-modal-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--ap-border);}
.ap-modal-head h3{margin:0;font-size:18px;font-weight:500;}
.ap-modal-body{padding:20px;}
.ap-modal-msg{margin:0 0 12px;font-size:14px;color:var(--ap-muted);}
.ap-field-label{display:block;font-size:13px;color:var(--ap-muted);margin-bottom:6px;}
.ap-req{color:var(--ap-danger);}
.ap-textarea{width:100%;border:1px solid var(--ap-border);border-radius:4px;padding:10px 12px;font:inherit;color:var(--ap-text);background:var(--ap-card);resize:vertical;}
.ap-textarea:focus{outline:2px solid #2563eb;outline-offset:1px;}
.ap-error{margin:8px 0 0;color:var(--ap-danger);font-size:12px;}
.ap-warnings{margin-bottom:12px;display:flex;flex-direction:column;gap:6px;}
.ap-warning{padding:8px 10px;border-radius:4px;background:#fff7ed;color:#9a3412;font-size:12px;border:1px solid #fed7aa;}
.ap-modal-foot{display:flex;justify-content:flex-end;gap:8px;padding:16px 20px;border-top:1px solid var(--ap-border);}
.ap-btn{height:36px;padding:0 14px;border-radius:4px;border:1px solid transparent;font-size:14px;cursor:pointer;}
.ap-btn:disabled{opacity:.6;cursor:not-allowed;}
.ap-btn-primary{background:var(--ap-primary);color:#fff;}
.ap-btn-danger{background:var(--ap-danger);color:#fff;}
.ap-btn-secondary{background:var(--ap-card);color:var(--ap-text);border-color:var(--ap-border);}
.ap-icon-btn{border:0;background:none;color:var(--ap-muted);cursor:pointer;padding:4px;border-radius:4px;}
.ap-icon-btn:focus-visible,.ap-btn:focus-visible{outline:2px solid #2563eb;outline-offset:2px;}
</style>
