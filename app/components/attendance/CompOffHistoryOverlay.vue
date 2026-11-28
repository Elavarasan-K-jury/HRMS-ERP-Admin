<template>
  <Teleport to="body">
    <Transition name="cho-fade">
      <div v-if="modelValue" class="cho-overlay" role="dialog" aria-modal="true" aria-labelledby="cho-title" @keydown.esc.prevent="onEsc">
        <div ref="dialogRef" class="cho-shell" tabindex="-1" @keydown="onKeydown">
          <header class="cho-header">
            <h2 id="cho-title" class="cho-title">{{ employeeName }} - Compensatory Off Requests History</h2>
            <button ref="closeRef" type="button" class="cho-close" aria-label="Close" @click="close"><Icon name="lucide:x" class="cho-close-icon" /></button>
          </header>

          <div class="cho-body">
            <div class="cho-year-row">
              <div class="cho-year-wrap">
                <button type="button" class="cho-year-btn" @click="yearOpen=!yearOpen" aria-haspopup="listbox" :aria-expanded="yearOpen">
                  <span>{{ selectedYear.label }}</span><span class="cho-caret">▾</span>
                </button>
                <div v-if="yearOpen" class="cho-year-menu">
                  <button v-for="y in yearOptions" :key="y.value" type="button" class="cho-year-item" :class="{active:y.value===selectedYear.value}" @click="selectYear(y)">{{ y.label }}</button>
                </div>
              </div>
            </div>

            <section class="cho-pending-section">
              <h3 class="cho-section">Pending Compensatory-Off Requests</h3>
              <div class="cho-card cho-pending-card">
                <div v-if="loading" class="cho-skel-row"></div>
                <div v-else-if="!pending.length" class="cho-empty">
                  <div class="cho-empty-icon"><Icon name="lucide:party-popper" style="width:20px;height:20px" /></div>
                  <span>No pending Compensatory-Off requests.</span>
                </div>
                <div v-else class="cho-pending-list">
                  <div v-for="r in pending" :key="r.id" class="cho-pending-item">
                    <div><div class="cho-main">{{ r.dateLabel }}</div><div class="cho-sub">No. of Days - {{ r.days }}</div></div>
                    <div><div class="cho-main">Comp Offs</div><div class="cho-sub">Requested on {{ r.requestedOn }}</div></div>
                    <div class="cho-note" :title="r.note">{{ r.note || '—' }}</div>
                    <div><span class="cho-status-text st-pending">Pending</span></div>
                    <button type="button" class="cho-icon-btn" :aria-label="`Withdraw ${r.dateLabel}`" @click="withdraw(r)"><Icon name="lucide:x-circle" class="w-[22px] h-[22px]" /></button>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 class="cho-section cho-section-history">Compensatory-Off Requests History</h3>
              <div class="cho-card">
                <div class="cho-filter-row">
                  <div class="cho-status-cell">
                    <select v-model="statusFilter" class="cho-status-select" aria-label="Status filter">
                      <option value="">Status</option>
                      <option value="All">All</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <Icon name="lucide:chevron-down" class="cho-chev" />
                  </div>
                  <div class="cho-search-cell">
                    <Icon name="lucide:search" class="cho-search-icon" />
                    <input v-model="search" class="cho-search" placeholder="Search" aria-label="Search history" />
                  </div>
                </div>
                <div class="cho-total-row"><span>Total: {{ filtered.length }}</span></div>
                <div class="cho-table-wrap">
                  <table class="cho-table">
                    <thead><tr>
                      <th scope="col">REQUEST DATES</th><th scope="col">LEAVE TYPE</th><th scope="col">NOTE</th><th scope="col">STATUS</th><th scope="col">REASON</th><th scope="col">ACTIONS</th>
                    </tr></thead>
                    <tbody>
                      <tr v-if="loading"><td colspan="6" class="cho-center"><div class="cho-skel-table"></div></td></tr>
                      <tr v-else-if="error"><td colspan="6" class="cho-center cho-err">{{ error }} <button type="button" class="cho-link" @click="load">Retry</button></td></tr>
                      <tr v-else-if="!paged.length"><td colspan="6" class="cho-center">No requests found for the selected filters.</td></tr>
                      <tr v-for="r in paged" :key="r.id">
                        <td>
                          <div class="cho-main">{{ r.dateLabel }}</div>
                          <div class="cho-sub">No. of Days - {{ r.days }}</div>
                        </td>
                        <td>
                          <div class="cho-main">Comp Offs</div>
                          <div class="cho-sub">Requested on {{ r.requestedOn }}</div>
                        </td>
                        <td><div class="cho-note" :title="r.note">{{ r.note || '—' }}</div></td>
                        <td>
                          <div class="cho-status-line"><span class="cho-main" :class="'st-'+r.status.toLowerCase()">{{ r.status }}</span></div>
                          <div v-if="r.approver && r.status!=='Pending'" class="cho-sub">by {{ r.approver }}</div>
                        </td>
                        <td><div class="cho-main">{{ r.reason || 'Not Available' }}</div></td>
                        <td class="cho-actions-cell">
                          <div class="cho-actions">
                            <button type="button" class="cho-icon-btn" :aria-label="`View comments for ${r.dateLabel}`" @click="toggleComments(r)"><Icon name="lucide:message-square" class="w-[22px] h-[22px]" /></button>
                            <button v-if="r.status==='Pending'" type="button" class="cho-icon-btn" :aria-label="`Withdraw ${r.dateLabel}`" @click="withdraw(r)"><Icon name="lucide:x-circle" class="w-[22px] h-[22px]" /></button>
                          </div>
                          <div v-if="commentRowId===r.id" class="cho-comment-pop">
                            <div class="cho-comment-head">Comments</div>
                            <div class="cho-comment-list">
                              <div v-if="!r.comments?.length" class="cho-sub">No comments yet</div>
                              <div v-for="(c,i) in r.comments" :key="i" class="cho-comment"><div class="cho-main">{{ c.author }}</div><div class="cho-sub">{{ c.time }}</div><div class="cho-comment-text">{{ c.text }}</div></div>
                            </div>
                            <div class="cho-comment-input"><input v-model="commentText" class="cho-search" placeholder="Add comment" @keydown.enter.prevent="addComment(r)" /><button type="button" class="cho-link" @click="addComment(r)">Send</button></div>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="cho-footer">
                  <span>{{ rangeStart }} to {{ rangeEnd }} of {{ filtered.length }}</span>
                  <div class="cho-pager">
                    <button type="button" class="cho-page-btn" :disabled="page<=1" aria-label="First page" @click="page=1">«</button>
                    <button type="button" class="cho-page-btn" :disabled="page<=1" aria-label="Previous page" @click="page=Math.max(1,page-1)">‹</button>
                    <span class="cho-page-info">Page {{ page }} of {{ totalPages }}</span>
                    <button type="button" class="cho-page-btn" :disabled="page>=totalPages" aria-label="Next page" @click="page=Math.min(totalPages,page+1)">›</button>
                    <button type="button" class="cho-page-btn" :disabled="page>=totalPages" aria-label="Last page" @click="page=totalPages">»</button>
                    <select v-model.number="pageSize" class="cho-size" aria-label="Page size"><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
const props = defineProps({ modelValue:Boolean, employeeId:{type:String,default:''}, organizationId:{type:String,default:''}, employeeName:{type:String,default:'Employee'} })
const emit = defineEmits(['update:modelValue','changed'])
const nuxt = useNuxtApp(); const toast = useToast?.() || nuxt.$toast
const dialogRef=ref(null), closeRef=ref(null), yearOpen=ref(false), loading=ref(false), error=ref(''), statusFilter=ref(''), search=ref(''), page=ref(1), pageSize=ref(10)
const pending=ref([]), history=ref([]), commentRowId=ref(null), commentText=ref('')
const yearOptions=[{label:'Jan 2026 - Dec 2026',value:'2026',from:'2026-01-01',to:'2026-12-31'},{label:'Jan 2025 - Dec 2025',value:'2025',from:'2025-01-01',to:'2025-12-31'}]
const selectedYear=ref(yearOptions[0])

function fmtDate(d){ const dt=new Date(d+'T00:00:00'); return isNaN(dt)?d:dt.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}).replace('Sep','Sept') }
function normalize(r){
  const dates = r.dates || [r.worked_date || r.workedDate].filter(Boolean)
  return { id:r.id, dates, dateLabel: dates.length?fmtDate(dates[0]):'—', days:r.days ?? 1, leaveType:'Comp Offs', requestedOn:fmtDate(r.requestedOn||r.requested_on||r.created_at), note:r.note||r.reason||'', status:r.status||'Pending', approver:r.approver||r.approved_by_name||'', reason:r.approverReason||r.rejection_reason||r.reason_text||null, comments:r.comments||[] }
}
const mock = { pending:[], history:[{id:'h1',dates:['2026-02-07'],days:1,requestedOn:'2026-02-10',note:"I'm requesting a comp-off credit for working on Saturday, Feb 7th, as per the project deadline.",status:'Approved',approver:'Santhosh BS',reason:null,comments:[]}] }

async function load(){
  loading.value=true; error.value=''
  try {
    const params={ from:selectedYear.value.from, to:selectedYear.value.to, status:statusFilter.value||undefined, search:search.value||undefined, page:1, pageSize:100, employee_id:props.employeeId||undefined }
    const res = await nuxt.$api.get('/api/leave/comp-off/requests',{params}).catch(async()=>nuxt.$api.get('/comp-off/requests',{params:{employee_id:props.employeeId, organization_id:props.organizationId}}))
    const d=res?.data||{}
    const hist=d.history || d.requests || d.data || []
    const pend=d.pending || hist.filter(x=>String(x.status).toUpperCase()==='PENDING')
    history.value=(hist.length?hist:mock.history).map(normalize)
    pending.value=(pend.length?pend:mock.pending).map(normalize).filter(x=>x.status==='Pending')
  } catch(e){ error.value=e?.response?.data?.message||e?.message||'Failed to load'; history.value=mock.history.map(normalize); pending.value=[] }
  finally{ loading.value=false }
}

const filtered = computed(()=>{
  const q=search.value.trim().toLowerCase()
  return history.value.filter(r=>{
    if(statusFilter.value && statusFilter.value!=='All' && r.status!==statusFilter.value) return false
    if(q && !`${r.note} ${r.leaveType} ${r.approver} ${r.dateLabel} ${r.status}`.toLowerCase().includes(q)) return false
    return true
  })
})
const totalPages = computed(()=>Math.max(1, Math.ceil(filtered.value.length/pageSize.value)))
const paged = computed(()=>filtered.value.slice((page.value-1)*pageSize.value, page.value*pageSize.value))
const rangeStart = computed(()=>filtered.value.length?(page.value-1)*pageSize.value+1:0)
const rangeEnd = computed(()=>Math.min(page.value*pageSize.value, filtered.value.length))
watch([statusFilter,search,pageSize],()=>{ page.value=1 })

function selectYear(y){ selectedYear.value=y; yearOpen.value=false; load() }
function close(){ emit('update:modelValue',false) }
function onEsc(){ if(commentRowId.value){ commentRowId.value=null; return } if(yearOpen.value){ yearOpen.value=false; return } close() }
function toggleComments(r){ commentRowId.value = commentRowId.value===r.id?null:r.id; commentText.value='' }
async function addComment(r){
  const text=commentText.value.trim(); if(!text) return
  try { await nuxt.$api.post(`/api/leave/comp-off/requests/${r.id}/comments`,{text}).catch(()=>null); r.comments.push({author:'You', time:new Date().toLocaleString(), text}); commentText.value='' }
  catch(e){ toast?.error?.({title:'Comment failed',message:e?.message||'Failed',timeout:2500}) }
}
async function withdraw(r){
  if(!window.confirm('Withdraw this compensatory off request?')) return
  try { await nuxt.$api.post(`/api/leave/comp-off/requests/${r.id}/withdraw`).catch(async()=>nuxt.$api.post('/comp-off/cancel',{request_id:r.id})); toast?.success?.({title:'Request withdrawn',timeout:2000}); await load(); emit('changed') }
  catch(e){ toast?.error?.({title:'Withdraw failed',message:e?.response?.data?.message||e?.message||'Failed',timeout:3000}) }
}
function onKeydown(e){
  if(e.key!=='Tab') return
  const f=dialogRef.value?.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
  if(!f?.length) return; const list=[...f]; if(e.shiftKey && document.activeElement===list[0]){e.preventDefault();list[list.length-1].focus()} else if(!e.shiftKey && document.activeElement===list[list.length-1]){e.preventDefault();list[0].focus()}
}
function onDoc(e){ if(!e.target.closest('.cho-year-wrap')) yearOpen.value=false }

let prevOverflow=''
watch(()=>props.modelValue, async v=>{
  if(v){
    prevOverflow=document.body.style.overflow; document.body.style.overflow='hidden'
    await load(); await nextTick(); closeRef.value?.focus?.(); document.addEventListener('click',onDoc)
  } else {
    document.body.style.overflow=prevOverflow; document.removeEventListener('click',onDoc); commentRowId.value=null; yearOpen.value=false
  }
})
onBeforeUnmount(()=>{ document.body.style.overflow=prevOverflow; document.removeEventListener('click',onDoc) })
</script>

<style scoped>
.cho-overlay{--overlay-bg:#0f1c2b;--card:#0f1c2b;--table-head:#172a45;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--link:#4aa3f0;--icon-bg:#16263a;--success:#6fbf73;--danger:#e5534b;--warn:#e0a84a;position:fixed;inset:0;z-index:400;background:var(--overlay-bg);color:var(--text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;overflow-y:auto;}
.cho-shell{min-height:100%;}
.cho-header{position:sticky;top:0;z-index:10;height:44px;padding:0 15px;border-bottom:1px solid var(--border);background:var(--overlay-bg);display:flex;align-items:center;justify-content:space-between;}
.cho-title{margin:0;font-size:16px;font-weight:400;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:12px;}
.cho-close{width:28px;height:28px;border:0;background:none;color:#fff;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;}
.cho-close:hover{background:rgba(255,255,255,.08);}
.cho-close-icon{width:22px;height:22px;stroke-width:1.5;}
.cho-body{padding:0 15px 40px;}
.cho-year-row{display:flex;justify-content:flex-end;margin-top:19px;}
.cho-year-wrap{position:relative;}
.cho-year-btn{width:159px;height:36px;border:1px solid var(--link);color:var(--link);background:transparent;border-radius:3px;padding:0 10px;font-size:14px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;}
.cho-caret{font-size:12px;}
.cho-year-menu{position:absolute;right:0;top:calc(100% + 4px);background:var(--card);border:1px solid var(--border);border-radius:3px;min-width:100%;z-index:20;}
.cho-year-item{display:block;width:100%;padding:8px 10px;border:0;background:none;color:var(--text);text-align:left;font-size:13px;cursor:pointer;}
.cho-year-item:hover,.cho-year-item.active{background:rgba(74,163,240,.12);}
.cho-pending-section{margin-top:-28px;}
.cho-section{font-size:17px;font-weight:400;color:#fff;margin:0 0 12px;line-height:36px;}
.cho-section-history{margin-top:31px;line-height:1.2;}
.cho-card{background:var(--card);border:1px solid var(--border);border-radius:3px;}
.cho-pending-card{min-height:95px;display:flex;align-items:center;padding:0 15px;}
.cho-empty{display:flex;align-items:center;gap:18px;color:#fff;font-size:15px;}
.cho-empty-icon{width:43px;height:43px;border-radius:999px;background:var(--icon-bg);color:var(--link);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}
.cho-pending-list{width:100%;}.cho-pending-item{display:grid;grid-template-columns:1.2fr 1.2fr 2fr .8fr 60px;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);}
.cho-pending-item:last-child{border-bottom:0;}
.cho-filter-row{height:44px;display:flex;border-bottom:1px solid var(--border);}
.cho-status-cell{width:180px;border-right:1px solid var(--border);position:relative;}
.cho-status-select{width:100%;height:100%;background:transparent;border:0;color:var(--muted);font-size:14px;padding:0 34px 0 14px;appearance:none;outline:none;}
.cho-status-select option{background:var(--card);color:var(--text);}
.cho-chev{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--muted);pointer-events:none;}
.cho-search-cell{flex:1;display:flex;align-items:center;gap:10px;padding:0 14px;}
.cho-search-icon{width:16px;height:16px;color:var(--muted);}
.cho-search{flex:1;background:transparent;border:0;color:var(--text);font-size:14px;outline:none;}
.cho-search::placeholder{color:var(--muted);}
.cho-total-row{height:45px;display:flex;align-items:center;justify-content:flex-end;padding:0 18px;font-size:12px;color:var(--muted);}
.cho-table-wrap{overflow-x:auto;}
.cho-table{width:100%;min-width:900px;border-collapse:separate;border-spacing:0;table-layout:fixed;}
.cho-table th{height:28px;background:var(--table-head);border-top:1px solid var(--border);border-bottom:1px solid var(--border);border-right:1px solid var(--border);padding:0 15px;text-align:left;font-size:11px;letter-spacing:.5px;color:rgba(232,238,246,.85);font-weight:500;}
.cho-table td{height:57px;border-bottom:1px solid var(--border);border-right:1px solid var(--border);padding:8px 15px;vertical-align:middle;font-size:14px;color:var(--text);position:relative;}
.cho-table th:last-child,.cho-table td:last-child{border-right:0;}
.cho-table tbody tr:hover td{background:#13243a;}
.cho-main{font-size:14px;color:#fff;line-height:1.3;}
.cho-sub{font-size:12px;color:var(--muted);line-height:1.3;margin-top:2px;}
.cho-note{font-size:13px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.cho-status-text.st-approved{color:var(--success);}
.cho-status-text.st-rejected{color:var(--danger);}
.cho-status-text.st-pending{color:var(--warn);}
.cho-status-text.st-cancelled{color:var(--muted);}
.cho-actions-cell{position:relative;}
.cho-actions{display:flex;align-items:center;gap:8px;}
.cho-icon-btn{width:28px;height:28px;border:0;background:none;color:var(--muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:4px;padding:0;}
.cho-icon-btn:hover{color:#fff;background:rgba(255,255,255,.06);}
.cho-footer{height:51px;padding:0 18px;display:flex;align-items:center;justify-content:flex-end;gap:16px;font-size:13px;color:#fff;border-top:1px solid var(--border);}
.cho-pager{display:flex;align-items:center;gap:6px;}
.cho-page-btn{width:28px;height:28px;border:0;background:none;color:#9fb0c3;cursor:pointer;border-radius:4px;font-size:14px;}
.cho-page-btn:disabled{color:#3a4c63;cursor:default;}
.cho-page-info{color:#fff;margin:0 4px;font-size:13px;}
.cho-size{height:28px;background:transparent;border:1px solid var(--border);color:var(--text);border-radius:3px;font-size:12px;padding:0 4px;}
.cho-center{text-align:center;color:var(--muted);padding:20px !important;}
.cho-err{color:#fecaca;}
.cho-link{border:0;background:none;color:var(--link);cursor:pointer;font:inherit;padding:0;}
.cho-skel-row,.cho-skel-table{height:48px;border-radius:4px;background:rgba(255,255,255,.05);animation:cho-pulse 1.5s ease-in-out infinite;}
@keyframes cho-pulse{0%,100%{opacity:1}50%{opacity:.5}}
.cho-comment-pop{position:absolute;right:10px;top:46px;width:280px;background:#10243a;border:1px solid var(--border);border-radius:3px;z-index:20;box-shadow:0 12px 24px rgba(0,0,0,.35);}
.cho-comment-head{padding:10px 12px;border-bottom:1px solid var(--border);font-size:13px;}
.cho-comment-list{max-height:160px;overflow:auto;padding:10px 12px;}
.cho-comment{margin-bottom:8px;}.cho-comment-text{font-size:12px;color:var(--text);margin-top:2px;}
.cho-comment-input{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--border);}
.cho-close:focus-visible,.cho-year-btn:focus-visible,.cho-status-select:focus-visible,.cho-search:focus-visible,.cho-icon-btn:focus-visible,.cho-page-btn:focus-visible,.cho-size:focus-visible,.cho-link:focus-visible{outline:2px solid var(--link);outline-offset:2px;}
.cho-fade-enter-active,.cho-fade-leave-active{transition:opacity .15s ease;}
.cho-fade-enter-from,.cho-fade-leave-to{opacity:0;}
@media (max-width:900px){.cho-title{font-size:14px;}}
</style>
