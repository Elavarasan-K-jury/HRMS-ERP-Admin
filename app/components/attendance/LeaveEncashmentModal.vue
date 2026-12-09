<template>
  <Teleport to="body">
    <Transition name="le-fade">
      <div v-if="modelValue" class="le-backdrop" @click.self="onBackdrop">
        <div
          ref="dialogRef"
          class="le-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="le-title"
          tabindex="-1"
          @keydown.esc.prevent="requestClose"
          @keydown="onKeydown"
        >
          <header class="le-header">
            <h2 id="le-title" class="le-title">Request Leave Encashment</h2>
            <button type="button" class="le-close" aria-label="Close" @click="requestClose">
              <Icon name="lucide:x" class="le-close-icon" />
            </button>
          </header>

          <div class="le-body">
            <div class="le-field" style="margin-top:14px">
              <label class="le-label" for="le-type">Select available leave type for encashment</label>
              <div class="le-select-wrap">
                <button
                  id="le-type"
                  ref="firstRef"
                  type="button"
                  class="le-select"
                  :aria-expanded="openSelect ? 'true' : 'false'"
                  aria-haspopup="listbox"
                  @click="openSelect=!openSelect"
                >
                  <span :class="selectedType ? 'le-select-value' : 'le-select-placeholder'">{{ selectedType ? selectedTypeLabel : 'Select Leave Type' }}</span>
                  <Icon name="lucide:chevron-down" class="le-chev" />
                </button>
                <div v-if="openSelect" class="le-dd" role="listbox">
                  <button
                    v-for="opt in leaveTypeOptions"
                    :key="opt.id"
                    type="button"
                    class="le-dd-item"
                    :class="{ disabled: opt.disabled, active: opt.id===form.leaveTypeId }"
                    :disabled="opt.disabled"
                    @click="chooseType(opt)"
                  >
                    <span>{{ opt.name }}</span>
                    <span v-if="opt.meta" class="le-dd-meta">{{ opt.meta }}</span>
                  </button>
                </div>
              </div>
              <p v-if="errors.leaveTypeId" class="le-error">{{ errors.leaveTypeId }}</p>
            </div>

            <div class="le-field" style="margin-top:34px">
              <div class="le-label">How many leaves do you want to encash?</div>
              <div class="le-radio-row" role="radiogroup" aria-label="Encashment count mode">
                <label class="le-radio le-radio-all">
                  <input ref="allRadioRef" type="radio" name="le-mode" value="all" :checked="form.encashAll" @change="setAll" @keydown="onRadioKeydown" />
                  <span class="le-radio-ui" aria-hidden="true"><span class="le-radio-dot"></span></span>
                  <span class="le-radio-text">All</span>
                </label>
                <label class="le-radio le-radio-specific">
                  <input ref="specificRadioRef" type="radio" name="le-mode" value="specific" :checked="!form.encashAll" aria-label="Specific number of leaves" @change="setSpecific" @keydown="onRadioKeydown" />
                  <span class="le-radio-ui" aria-hidden="true"><span class="le-radio-dot"></span></span>
                </label>
                <input
                  ref="countRef"
                  v-model="form.daysInput"
                  type="number"
                  min="0.5"
                  step="0.5"
                  class="le-count"
                  :disabled="form.encashAll"
                  aria-label="Number of leaves to encash"
                  @focus="onCountFocus"
                  @input="onCountInput" @keydown.enter.prevent
                />
              </div>
              <p v-if="errors.days" class="le-error">{{ errors.days }}</p>
            </div>

            <div class="le-field" style="margin-top:34px">
              <label class="le-label" for="le-note">Note</label>
              <textarea
                id="le-note"
                v-model="form.note"
                class="le-textarea"
                maxlength="500"
                @input="dirty=true"
              ></textarea>
              <div v-if="(form.note||'').length > 400" class="le-counter">{{ (form.note||'').length }}/500</div>
            </div>
          </div>

          <footer class="le-footer">
            <button type="button" class="le-btn le-btn-cancel" @click="requestClose">Cancel</button>
            <button type="button" class="le-btn le-btn-submit" :disabled="!canSubmit || submitting" @click="submit">
              <Icon v-if="submitting" name="lucide:loader-2" class="le-spin" />
              <span>Request</span>
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  employeeId: { type: String, default: '' },
  organizationId: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'submitted'])

const nuxt = useNuxtApp()
const toast = useToast?.() || nuxt.$toast
const dialogRef = ref(null)
const firstRef = ref(null)
const allRadioRef = ref(null)
const specificRadioRef = ref(null)
const countRef = ref(null)
const openSelect = ref(false)
const submitting = ref(false)
const dirty = ref(false)
const leaveTypes = ref([])
const errors = reactive({ leaveTypeId: '', days: '' })
const form = reactive({ leaveTypeId: '', encashAll: true, daysInput: '', note: '' })

const mockTypes = [
  { id: 'el', name: 'Earned Leave', encashable: 12 },
  { id: 'pl', name: 'Privilege Leave', encashable: 5 },
]

const selectedType = computed(() => leaveTypes.value.find(t => t.id === form.leaveTypeId) || null)
const selectedTypeLabel = computed(() => selectedType.value ? `${selectedType.value.name} · ${selectedType.value.encashable} days available` : '')
const leaveTypeOptions = computed(() => {
  if (!leaveTypes.value.length) return [{ id: '__none', name: 'No leave types available for encashment', disabled: true, meta: '' }]
  return leaveTypes.value.map(t => ({ ...t, disabled: false, meta: `${t.encashable} days available` }))
})

const effectiveDays = computed(() => form.encashAll ? Number(selectedType.value?.encashable || 0) : Number(form.daysInput))
const canSubmit = computed(() => {
  if (!form.leaveTypeId || !selectedType.value) return false
  if (form.encashAll) return selectedType.value.encashable > 0
  const n = Number(form.daysInput)
  return Number.isFinite(n) && n > 0 && n <= selectedType.value.encashable
})

function reset() {
  form.leaveTypeId = ''; form.encashAll = true; form.daysInput = ''; form.note = ''
  errors.leaveTypeId = ''; errors.days = ''; dirty.value = false; openSelect.value = false
}

async function loadTypes() {
  try {
    const params = { employee_id: props.employeeId || undefined, organization_id: props.organizationId || undefined }
    const res = await nuxt.$api.get('/api/leave/encashment-eligible-types', { params }).catch(async () => nuxt.$api.get('/leave/encashment/eligible-types', { params }))
    const list = res?.data?.leaveTypes || res?.data?.leave_types || res?.data?.data || []
    leaveTypes.value = list.length ? list.map(t => ({ id: t.id, name: t.name || t.leave_type_name || 'Leave', encashable: Number(t.encashable ?? t.available ?? t.balance ?? 0) })) : mockTypes
  } catch {
    leaveTypes.value = mockTypes
  }
}

watch(() => props.modelValue, async (v) => {
  if (v) {
    reset()
    await loadTypes()
    await nextTick()
    firstRef.value?.focus?.()
    document.addEventListener('focusin', keepFocus, true)
  } else {
    document.removeEventListener('focusin', keepFocus, true)
  }
})
onBeforeUnmount(() => document.removeEventListener('focusin', keepFocus, true))

function keepFocus(e) {
  if (props.modelValue && dialogRef.value && !dialogRef.value.contains(e.target)) firstRef.value?.focus?.()
}

function onKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); submit(); return }
  if (e.key !== 'Tab') return
  const focusables = dialogRef.value?.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
  if (!focusables?.length) return
  const list = Array.from(focusables)
  const first = list[0], last = list[list.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}

function requestClose() {
  if (dirty.value && !window.confirm('Discard changes?')) return
  emit('update:modelValue', false)
}
function onBackdrop() { requestClose() }

function chooseType(opt) {
  if (opt.disabled) return
  form.leaveTypeId = opt.id
  form.encashAll = true
  form.daysInput = ''
  errors.leaveTypeId = ''; errors.days = ''
  openSelect.value = false
  dirty.value = true
}
function setAll() { form.encashAll = true; form.daysInput = ''; errors.days = ''; dirty.value = true }
function setSpecific() { form.encashAll = false; dirty.value = true; nextTick(() => countRef.value?.focus?.()) }
function onCountFocus() { if (form.encashAll) form.encashAll = false }
function onCountInput() { dirty.value = true; validateDays() }
function onRadioKeydown(e) {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (form.encashAll) { setSpecific(); specificRadioRef.value?.focus?.() }
    else { setAll(); allRadioRef.value?.focus?.() }
  }
}

function validateDays() {
  errors.days = ''
  if (!form.leaveTypeId) return true
  const max = Number(selectedType.value?.encashable || 0)
  if (form.encashAll) return true
  const n = Number(form.daysInput)
  if (!Number.isFinite(n) || n <= 0) { errors.days = `Enter between 1 and ${max} days`; return false }
  if (n > max) { errors.days = `Enter between 1 and ${max} days`; return false }
  return true
}

async function submit() {
  errors.leaveTypeId = ''
  if (!form.leaveTypeId) { errors.leaveTypeId = 'Please select a leave type'; return }
  if (!validateDays()) return
  if (submitting.value) return
  submitting.value = true
  try {
    const payload = { leaveTypeId: form.leaveTypeId, encashAll: form.encashAll, days: form.encashAll ? null : Number(form.daysInput), note: form.note?.trim() || '' }
    await nuxt.$api.post('/api/leave/encashment-requests', payload).catch(async (e) => {
      if (e?.response?.status === 404) return nuxt.$api.post('/leave/encashment-requests', payload)
      throw e
    })
    toast?.success?.({ title: 'Leave encashment request submitted', message: '', timeout: 2500 }) || toast?.success?.('Leave encashment request submitted')
    dirty.value = false
    emit('submitted')
    emit('update:modelValue', false)
  } catch (e) {
    const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to submit request'
    if (/pending.*encashment|already exists/i.test(msg)) errors.leaveTypeId = 'A pending encashment request already exists for this leave type'
    toast?.error?.({ title: 'Request failed', message: msg, timeout: 3500 }) || toast?.error?.(msg)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.le-backdrop{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.6);backdrop-filter:blur(1px);display:flex;justify-content:center;align-items:flex-start;padding:24px 16px;overflow:auto;}
.le-modal{--modal-bg:#101e2c;--field-bg:#0c1824;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--accent:#3ad967;--btn:#4aff7a;--btn-text:#0b1520;--error:#e5534b;width:800px;max-width:calc(100vw - 32px);min-height:394px;background:var(--modal-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);}
.le-header{height:45px;padding:0 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;}
.le-title{margin:0;font-size:18px;font-weight:400;color:#fff;line-height:1;}
.le-close{width:28px;height:28px;margin-right:-4px;border:0;background:transparent;color:var(--text);display:inline-flex;align-items:center;justify-content:center;border-radius:999px;cursor:pointer;}
.le-close:hover{background:rgba(255,255,255,.08);}
.le-close:focus-visible,.le-select:focus-visible,.le-radio input:focus-visible + .le-radio-ui,.le-count:focus-visible,.le-textarea:focus-visible,.le-btn:focus-visible,.le-dd-item:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
.le-close-icon{width:20px;height:20px;stroke-width:1.5;}
.le-body{padding:20px;display:flex;flex-direction:column;gap:0;}
.le-label{display:block;font-size:14px;color:var(--text);margin:0;}
.le-select-wrap{position:relative;width:399px;max-width:100%;margin-top:14px;}
.le-select{width:100%;height:45px;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;padding:0 10px 0 9px;display:flex;align-items:center;justify-content:space-between;color:var(--text);font-size:15px;cursor:pointer;}
.le-select-value,.le-select-placeholder{color:var(--text);font-size:15px;}
.le-chev{width:16px;height:16px;color:var(--muted);flex-shrink:0;}
.le-dd{position:absolute;top:calc(100% + 4px);left:0;right:0;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;z-index:20;max-height:220px;overflow:auto;box-shadow:0 12px 24px rgba(0,0,0,.35);}
.le-dd-item{width:100%;padding:10px 12px;border:0;background:none;color:var(--text);font-size:14px;display:flex;justify-content:space-between;gap:12px;text-align:left;cursor:pointer;}
.le-dd-item:hover:not(.disabled),.le-dd-item.active{background:rgba(45,107,201,.15);}
.le-dd-item.disabled{opacity:.55;cursor:not-allowed;}
.le-dd-meta{color:var(--muted);font-size:12px;}
.le-radio-row{display:flex;align-items:center;gap:0;margin-top:14px;}
.le-radio{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:15px;color:var(--text);} .le-radio-all{margin-right:40px;} .le-radio-specific{margin-right:0;}
.le-radio input{position:absolute;opacity:0;width:1px;height:1px;}
.le-radio-ui{width:16px;height:16px;border-radius:999px;border:1.5px solid var(--muted);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
.le-radio-dot{width:8px;height:8px;border-radius:999px;background:transparent;}
.le-radio input:checked + .le-radio-ui{border:2px solid var(--accent);}
.le-radio input:checked + .le-radio-ui .le-radio-dot{background:var(--accent);}
.le-count{width:80px;height:31px;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-size:15px;padding:0 8px;margin-left:16px;}
.le-count:disabled{opacity:.45;cursor:not-allowed;}
.le-textarea{width:100%;max-width:759px;min-height:61px;resize:vertical;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-size:15px;padding:10px;line-height:1.4;margin-top:14px;}
.le-counter{margin-top:6px;font-size:12px;color:var(--muted);text-align:right;}
.le-error{margin:8px 0 0;font-size:12px;color:var(--error);}
.le-footer{border-top:1px solid var(--border);margin-top:21px;padding:0 20px 24px;display:flex;justify-content:flex-end;gap:40px;}
.le-btn{height:40px;border-radius:3px;font-size:15px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;}
.le-btn-cancel{width:76px;background:transparent;border:1px solid var(--border);color:#fff;}
.le-btn-submit{width:82px;background:var(--btn);color:var(--btn-text);border:0;font-weight:500;}
.le-btn-submit:disabled{opacity:.5;cursor:not-allowed;}
.le-spin{width:16px;height:16px;animation:le-spin 1s linear infinite;}
@keyframes le-spin{to{transform:rotate(360deg)}}
.le-fade-enter-active,.le-fade-leave-active{transition:opacity .15s ease;}
.le-fade-enter-active .le-modal,.le-fade-leave-active .le-modal{transition:transform .15s ease,opacity .15s ease;}
.le-fade-enter-from,.le-fade-leave-to{opacity:0;}
.le-fade-enter-from .le-modal,.le-fade-leave-to .le-modal{opacity:0;transform:translateY(-8px);}
@media (max-width:640px){.le-select-wrap{width:100%;}.le-radio-row{flex-wrap:wrap;gap:16px;}.le-footer{gap:12px;}}
</style>
