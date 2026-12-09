<template>
  <Teleport to="body">
    <Transition name="co-fade">
      <div v-if="modelValue" class="co-backdrop" @click.self="requestClose">
        <div ref="dialogRef" class="co-modal" role="dialog" aria-modal="true" aria-labelledby="co-title" tabindex="-1" @keydown.esc.prevent="onEsc" @keydown="onKeydown">
          <header class="co-header">
            <h2 id="co-title" class="co-title">Request Credit for Compensatory Off</h2>
            <button type="button" class="co-close" aria-label="Close" @click="requestClose"><Icon name="lucide:x" class="co-close-icon" /></button>
          </header>

          <div class="co-body">
            <p class="co-help">Choose the date on which you have worked for to avail Compensatory Off. You can choose to apply for half day Compensatory off too.</p>

            <div class="co-field">
              <label class="co-label" for="co-date">Compensatory off dates</label>
              <div class="co-date-wrap">
                <button id="co-date" ref="firstRef" type="button" class="co-date-field" aria-haspopup="dialog" aria-label="Compensatory off dates" @click="pickerOpen=!pickerOpen">
                  <span class="co-date-text">{{ displayDates || '' }}</span>
                  <Icon name="lucide:calendar" class="co-cal" />
                </button>
                <div v-if="pickerOpen" class="co-popover" role="dialog" aria-label="Select eligible dates">
                  <div class="co-pop-head">
                    <button type="button" class="co-nav" @click="shiftMonth(-1)" aria-label="Previous month"><Icon name="lucide:chevron-left" class="w-4 h-4" /></button>
                    <span>{{ monthLabel }}</span>
                    <button type="button" class="co-nav" @click="shiftMonth(1)" aria-label="Next month"><Icon name="lucide:chevron-right" class="w-4 h-4" /></button>
                  </div>
                  <div class="co-weekdays"><span v-for="d in weekdays" :key="d">{{ d }}</span></div>
                  <div class="co-days">
                    <button v-for="cell in calendarCells" :key="cell.key" type="button" class="co-day" :class="{empty:!cell.date, selected:cell.date && selectedSet.has(cell.date), disabled:cell.disabled}" :disabled="!cell.date || cell.disabled" :title="cell.reason||''" @click="toggleDate(cell)">{{ cell.label }}</button>
                  </div>
                </div>
              </div>
              <p v-if="selectedDates.length" class="co-summary">Total credit: {{ totalCredit }} day{{ totalCredit===1?'':'s' }}</p>
              <p v-if="errors.dates" class="co-error" aria-live="polite">{{ errors.dates }}</p>
            </div>

            <label class="co-check-row" :title="halfDayDisabledReason">
              <input type="checkbox" class="co-check-input" :checked="halfDay" :disabled="halfDayDisabled" @change="onHalfDayChange" />
              <span class="co-check-ui" aria-hidden="true"><Icon v-if="halfDay" name="lucide:check" class="w-3.5 h-3.5 text-white" /></span>
              <span class="co-check-label">Request Half Day</span>
            </label>

            <div class="co-field">
              <label class="co-label" for="co-note">Note</label>
              <textarea id="co-note" v-model="note" class="co-textarea" maxlength="500" @input="dirty=true"></textarea>
              <div v-if="note.length>400" class="co-counter">{{ note.length }}/500</div>
            </div>

            <div class="co-upload-row">
              <button type="button" class="co-upload-link" @click="fileInput?.click()"><Icon name="lucide:paperclip" class="w-5 h-5" /><span>Upload Files</span></button>
              <button type="button" class="co-info" aria-label="File upload rules" aria-describedby="co-file-tip"><span>i</span></button>
              <div id="co-file-tip" class="co-tooltip" role="tooltip">Allowed: PDF, JPG, PNG. Max 5 MB per file, up to 3 files.</div>
              <input ref="fileInput" type="file" class="hidden" multiple accept=".pdf,.jpg,.jpeg,.png" @change="onFiles" />
            </div>
            <div v-if="files.length" class="co-chips">
              <div v-for="(f,i) in files" :key="f.name+i" class="co-chip">
                <Icon name="lucide:file" class="w-3.5 h-3.5" />
                <span class="co-chip-name" :title="f.name">{{ f.name }}</span>
                <span class="co-chip-size">{{ fmtSize(f.size) }}</span>
                <button type="button" class="co-chip-x" :aria-label="`Remove ${f.name}`" @click="removeFile(i)"><Icon name="lucide:x" class="w-3.5 h-3.5" /></button>
              </div>
            </div>
            <p v-if="errors.files" class="co-error" aria-live="polite">{{ errors.files }}</p>

            <div class="co-divider"></div>
          </div>

          <footer class="co-footer">
            <button type="button" class="co-btn co-btn-cancel" @click="requestClose">Cancel</button>
            <button type="button" class="co-btn co-btn-confirm" :disabled="!canSubmit || submitting" @click="submit">
              <Icon v-if="submitting" name="lucide:loader-2" class="co-spin" />
              <span>Confirm</span>
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'
const props = defineProps({ modelValue:Boolean, employeeId:{type:String,default:''}, organizationId:{type:String,default:''} })
const emit = defineEmits(['update:modelValue','submitted'])
const nuxt = useNuxtApp(); const toast = useToast?.() || nuxt.$toast
const dialogRef=ref(null), firstRef=ref(null), fileInput=ref(null)
const pickerOpen=ref(false), submitting=ref(false), dirty=ref(false), halfDay=ref(false), note=ref('')
const selectedDates=ref([]), files=ref([]), eligible=ref([]), monthCursor=ref(new Date())
const errors=reactive({dates:'',files:''})
const weekdays=['Su','Mo','Tu','We','Th','Fr','Sa']

const selectedSet = computed(()=>new Set(selectedDates.value))
const displayDates = computed(()=>{
  const labels = selectedDates.value.slice().sort().map(d=>fmtDate(d))
  if (labels.length<=2) return labels.join(', ')
  return `${labels.slice(0,2).join(', ')} +${labels.length-2} more`
})
const totalCredit = computed(()=> selectedDates.value.length * (halfDay.value ? 0.5 : 1))
const halfDayDisabled = computed(()=> selectedDates.value.length>1)
const halfDayDisabledReason = computed(()=> halfDayDisabled.value ? 'Half day can be requested for a single date' : '')
const canSubmit = computed(()=> selectedDates.value.length>0 && !errors.files)

function fmtDate(d){ const dt=new Date(d+'T00:00:00'); return isNaN(dt)?d:dt.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).replace('Sep','Sept') }
function fmtSize(n){ return n>1048576 ? (n/1048576).toFixed(1)+' MB' : Math.max(1,Math.round(n/1024))+' KB' }
function mockEligible(){
  const out=[]; const today=new Date(); today.setHours(0,0,0,0)
  for(let i=1;i<45 && out.length<4;i++){ const d=new Date(today); d.setDate(today.getDate()-i); if(d.getDay()===0||d.getDay()===6) out.push({date:d.toLocaleDateString('en-CA'), eligible:true}) }
  return out
}
async function loadEligible(){
  try {
    const params={ employee_id: props.employeeId||undefined, organization_id: props.organizationId||undefined }
    const res = await nuxt.$api.get('/api/leave/comp-off/eligible-dates',{params}).catch(async()=>nuxt.$api.get('/leave/comp-off/eligible-dates',{params}))
    const list = res?.data?.dates || res?.data?.eligibleDates || res?.data?.data || []
    eligible.value = list.length ? list.map(x=>typeof x==='string'?{date:x,eligible:true}:{date:x.date, eligible:x.eligible!==false, reason:x.reason||x.disabled_reason||''}) : mockEligible()
  } catch { eligible.value = mockEligible() }
}
const eligibleMap = computed(()=>{ const m=new Map(); eligible.value.forEach(e=>m.set(e.date,e)); return m })
const monthLabel = computed(()=> monthCursor.value.toLocaleDateString('en-US',{month:'long',year:'numeric'}))
const calendarCells = computed(()=>{
  const cur=new Date(monthCursor.value.getFullYear(), monthCursor.value.getMonth(),1)
  const firstDay=cur.getDay(); const daysInMonth=new Date(cur.getFullYear(), cur.getMonth()+1,0).getDate()
  const cells=[]; for(let i=0;i<firstDay;i++) cells.push({key:'e'+i,label:'',empty:true})
  const today=new Date().toLocaleDateString('en-CA')
  for(let d=1; d<=daysInMonth; d++){
    const date=new Date(cur.getFullYear(),cur.getMonth(),d).toLocaleDateString('en-CA')
    const info=eligibleMap.value.get(date)
    let disabled=true, reason='Not a weekly off/holiday'
    if(date>today){ reason='Future date not allowed' }
    else if(info){ disabled=!info.eligible; reason=info.reason || (info.eligible?'':'Credit already requested') }
    cells.push({key:date,date,label:String(d),disabled,reason})
  }
  return cells
})

function shiftMonth(n){ const d=new Date(monthCursor.value); d.setMonth(d.getMonth()+n); monthCursor.value=d }
function toggleDate(cell){ if(!cell.date||cell.disabled) return; const i=selectedDates.value.indexOf(cell.date); if(i>=0) selectedDates.value.splice(i,1); else selectedDates.value.push(cell.date); if(selectedDates.value.length>1) halfDay.value=false; dirty.value=true; errors.dates='' }
function onHalfDayChange(e){ if(halfDayDisabled.value) return; halfDay.value=e.target.checked; dirty.value=true }
function onFiles(e){
  const incoming=Array.from(e.target.files||[]); errors.files=''
  for(const f of incoming){
    if(files.value.length>=3){ errors.files='Up to 3 files allowed'; break }
    if(!/(pdf|jpg|jpeg|png)$/i.test(f.name)){ errors.files='Allowed: PDF, JPG, PNG'; continue }
    if(f.size>5*1024*1024){ errors.files='Max 5 MB per file'; continue }
    files.value.push(f)
  }
  e.target.value=''; dirty.value=true
}
function removeFile(i){ files.value.splice(i,1); errors.files='' }
function reset(){ selectedDates.value=[]; files.value=[]; halfDay.value=false; note.value=''; errors.dates=''; errors.files=''; pickerOpen.value=false; dirty.value=false; monthCursor.value=new Date() }
function requestClose(){ if(dirty.value && !window.confirm('Discard changes?')) return; emit('update:modelValue',false) }
function onEsc(){ if(pickerOpen.value){ pickerOpen.value=false; return } requestClose() }
function keepFocus(e){ if(props.modelValue && dialogRef.value && !dialogRef.value.contains(e.target)) firstRef.value?.focus?.() }
function onKeydown(e){
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); submit(); return }
  if(e.key!=='Tab') return
  const f=dialogRef.value?.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
  if(!f?.length) return; const list=[...f]; const first=list[0], last=list[list.length-1]
  if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus() }
  else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus() }
}

watch(()=>props.modelValue, async v=>{ if(v){ reset(); await loadEligible(); await nextTick(); firstRef.value?.focus?.(); document.addEventListener('focusin',keepFocus,true) } else { document.removeEventListener('focusin',keepFocus,true) } })
onBeforeUnmount(()=>document.removeEventListener('focusin',keepFocus,true))

async function submit(){
  errors.dates=''; if(!selectedDates.value.length){ errors.dates='Select at least one eligible date'; return }
  if(submitting.value) return; submitting.value=true
  try {
    const fd=new FormData()
    selectedDates.value.slice().sort().forEach(d=>fd.append('dates[]', d))
    fd.append('halfDay', halfDay.value ? 'true' : 'false')
    fd.append('note', note.value.trim())
    files.value.forEach(f=>fd.append('files[]', f, f.name))
    await nuxt.$api.post('/api/leave/comp-off/credit-requests', fd).catch(async (e)=>{ if(e?.response?.status===404) return nuxt.$api.post('/comp-off/requests', { employee_id: props.employeeId, worked_date: selectedDates.value[0], requested_date: selectedDates.value[0], days: totalCredit.value, reason: note.value.trim() }); throw e })
    toast?.success?.({title:'Compensatory off request submitted', timeout:2500}) || toast?.success?.('Compensatory off request submitted')
    dirty.value=false; emit('submitted'); emit('update:modelValue',false)
  } catch(e){ const msg=e?.response?.data?.error||e?.response?.data?.message||e?.message||'Failed to submit request'; toast?.error?.({title:'Request failed', message:msg, timeout:3500}) || toast?.error?.(msg) }
  finally{ submitting.value=false }
}
</script>

<style scoped>
.co-backdrop{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.6);backdrop-filter:blur(1px);display:flex;justify-content:center;align-items:flex-start;padding:24px 16px;overflow:auto;}
.co-modal{--modal-bg:#0f1d2c;--field-bg:#0b1520;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--accent:#3ad967;--link:#4aff7a;--btn:#4aff7a;--btn-text:#0b1520;--error:#e5534b;width:800px;max-width:calc(100vw - 32px);background:var(--modal-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);}
.co-header{height:48px;padding:0 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;}
.co-title{margin:0;font-size:18px;font-weight:400;color:#fff;}
.co-close{width:28px;height:28px;border:0;background:none;color:#fff;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}
.co-close:hover{background:rgba(255,255,255,.08);}
.co-close-icon{width:20px;height:20px;stroke-width:1.5;}
.co-body{padding:20px;display:flex;flex-direction:column;gap:20px;}
.co-help{margin:0;font-size:14px;color:var(--text);line-height:1.5;}
.co-label{display:block;font-size:14px;color:var(--text);margin-bottom:8px;}
.co-date-wrap{position:relative;width:316px;max-width:100%;}
.co-date-field{width:100%;height:40px;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;color:var(--text);font-size:14px;cursor:pointer;}
.co-date-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:8px;}
.co-cal{width:20px;height:20px;color:var(--muted);flex-shrink:0;}
.co-popover{position:absolute;top:calc(100% + 4px);left:0;width:316px;max-width:100%;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;padding:10px;z-index:20;box-shadow:0 12px 24px rgba(0,0,0,.35);}
.co-pop-head{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:var(--text);margin-bottom:8px;}
.co-nav{width:28px;height:28px;border:0;background:none;color:var(--muted);border-radius:4px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}
.co-nav:hover{background:rgba(255,255,255,.06);color:var(--text);}
.co-weekdays,.co-days{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;}
.co-weekdays span{font-size:11px;color:var(--muted);text-align:center;padding:4px 0;}
.co-day{height:34px;border:0;background:none;color:var(--text);font-size:12px;border-radius:3px;cursor:pointer;}
.co-day:hover:not(.disabled):not(.empty){background:rgba(45,107,201,.15);}
.co-day.selected{background:var(--accent);color:#fff;}
.co-day.disabled{color:#5f738a;cursor:not-allowed;}
.co-day.empty{cursor:default;}
.co-summary{margin:8px 0 0;font-size:12px;color:var(--muted);}
.co-check-row{display:inline-flex;align-items:center;gap:12px;cursor:pointer;width:fit-content;}
.co-check-input{position:absolute;opacity:0;width:1px;height:1px;}
.co-check-ui{width:20px;height:20px;border:1.5px solid var(--muted);border-radius:3px;background:transparent;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
.co-check-input:checked + .co-check-ui{background:var(--accent);border-color:var(--accent);}
.co-check-input:disabled + .co-check-ui{opacity:.45;cursor:not-allowed;}
.co-check-label{font-size:15px;color:var(--text);}
.co-textarea{width:100%;min-height:61px;resize:vertical;background:var(--field-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-size:15px;padding:10px;}
.co-counter{margin-top:6px;font-size:12px;color:var(--muted);text-align:right;}
.co-upload-row{position:relative;display:flex;align-items:center;gap:12px;width:fit-content;}
.co-upload-link{display:inline-flex;align-items:center;gap:8px;border:0;background:none;color:var(--link);font-size:15px;padding:0;cursor:pointer;}
.co-info{width:18px;height:18px;border-radius:999px;border:1px solid var(--muted);color:var(--muted);font-size:11px;background:none;display:inline-flex;align-items:center;justify-content:center;cursor:help;}
.co-tooltip{display:none;position:absolute;left:0;top:calc(100% + 8px);width:280px;background:#10243a;border:1px solid var(--border);color:var(--text);font-size:12px;padding:8px 10px;border-radius:3px;z-index:30;}
.co-info:hover + .co-tooltip,.co-info:focus + .co-tooltip,.co-info:focus-visible + .co-tooltip{display:block;}
.co-chips{display:flex;flex-wrap:wrap;gap:8px;}
.co-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:6px 8px;background:rgba(255,255,255,.04);border:1px solid var(--border);border-radius:3px;font-size:12px;color:var(--text);}
.co-chip-name{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.co-chip-size{color:var(--muted);}
.co-chip-x{border:0;background:none;color:var(--muted);cursor:pointer;padding:0;display:inline-flex;}
.co-divider{height:1px;background:var(--border);margin:0 -20px;}
.co-footer{padding:20px;display:flex;justify-content:flex-end;gap:16px;}
.co-btn{height:40px;border-radius:3px;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;}
.co-btn-cancel{width:76px;background:transparent;border:1px solid var(--border);color:#fff;}
.co-btn-confirm{width:80px;background:var(--btn);color:var(--btn-text);border:0;font-weight:500;}
.co-btn:disabled{opacity:.5;cursor:not-allowed;}
.co-error{margin:8px 0 0;font-size:12px;color:var(--error);}
.co-spin{width:16px;height:16px;animation:co-spin 1s linear infinite;}
@keyframes co-spin{to{transform:rotate(360deg)}}
.co-close:focus-visible,.co-date-field:focus-visible,.co-day:focus-visible,.co-check-input:focus-visible + .co-check-ui,.co-textarea:focus-visible,.co-upload-link:focus-visible,.co-info:focus-visible,.co-btn:focus-visible,.co-nav:focus-visible,.co-chip-x:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
.co-fade-enter-active,.co-fade-leave-active{transition:opacity .15s ease;}
.co-fade-enter-active .co-modal,.co-fade-leave-active .co-modal{transition:transform .15s ease,opacity .15s ease;}
.co-fade-enter-from,.co-fade-leave-to{opacity:0;}
.co-fade-enter-from .co-modal,.co-fade-leave-to .co-modal{opacity:0;transform:translateY(-8px);}
@media (max-width:640px){.co-date-wrap{width:100%;}.co-footer{gap:12px;}}
</style>
