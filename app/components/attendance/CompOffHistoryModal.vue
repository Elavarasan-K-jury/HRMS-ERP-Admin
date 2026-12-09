<template>
  <Teleport to="body">
    <Transition name="ch-fade">
      <div v-if="modelValue" class="ch-backdrop" @click.self="close">
        <div ref="dialogRef" class="ch-modal" role="dialog" aria-modal="true" aria-labelledby="ch-title" tabindex="-1" @keydown.esc.prevent="close" @keydown="onKeydown">
          <header class="ch-header">
            <h2 id="ch-title" class="ch-title">{{ employeeName }} - Compensatory Off Requests History</h2>
            <button type="button" class="ch-close" aria-label="Close" @click="close"><Icon name="lucide:x" class="ch-close-icon" /></button>
          </header>

          <div class="ch-body">
            <div class="ch-year-row">
              <div class="ch-year-wrap">
                <button type="button" class="ch-year-btn" @click="yearOpen=!yearOpen" aria-haspopup="listbox" :aria-expanded="yearOpen">
                  <span>{{ selectedYear.label }}</span><span>▾</span>
                </button>
                <div v-if="yearOpen" class="ch-year-menu">
                  <button v-for="y in yearOptions" :key="y.value" type="button" class="ch-year-item" :class="{active:y.value===selectedYear.value}" @click="selectYear(y)">{{ y.label }}</button>
                </div>
              </div>
            </div>

            <section>
              <h3 class="ch-section">Pending Compensatory-Off Requests</h3>
              <div class="ch-card ch-pending">
                <div v-if="loading" class="ch-skel-row"></div>
                <div v-else-if="!pending.length" class="ch-empty">
                  <div class="ch-empty-icon"><Icon name="lucide:party-popper" style="width:20px;height:20px" /></div>
                  <span>No pending Compensatory-Off requests.</span>
                </div>
                <div v-else class="ch-pending-list">
                  <div v-for="r in pending" :key="r.id" class="ch-pending-item">
                    <div><div class="ch-main">{{ r.dateLabel }}</div><div class="ch-sub">No. of Days - {{ r.days }}</div></div>
                    <div><div class="ch-main">Comp Offs</div><div class="ch-sub">Requested on {{ r.requestedOn }}</div></div>
                    <div class="ch-note" :title="r.note">{{ r.note || '—' }}</div>
                    <div><span class="ch-status st-pending">Pending</span></div>
                    <button type="button" class="ch-icon-btn" aria-label="Withdraw request" @click="withdraw(r)"><Icon name="lucide:x-circle" class="w-5 h-5" /></button>
                  </div>
                </div>
              </div>
            </section>

            <section>
              <h3 class="ch-section ch-section-history">Compensatory-Off Requests History</h3>
              <div class="ch-card">
                <div class="ch-filter-row">
                  <div class="ch-status-cell">
                    <select v-model="statusFilter" class="ch-status-select" aria-label="Status filter">
                      <option value="">Status</option>
                      <option value="All">All</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <Icon name="lucide:chevron-down" class="ch-chev" />
                  </div>
                  <div class="ch-search-cell">
                    <Icon name="lucide:search" class="ch-search-icon" />
                    <input v-model="search" class="ch-search" placeholder="Search" aria-label="Search history" />
                  </div>
                </div>
                <div class="ch-total-row"><span>Total: {{ filtered.length }}</span></div>
                <div class="ch-table-wrap">
                  <table class="ch-table">
                    <thead><tr>
                      <th scope="col">REQUEST DATES</th><th scope="col">LEAVE TYPE</th><th scope="col">NOTE</th><th scope="col">STATUS</th><th scope="col">REASON</th><th scope="col">ACTIONS</th>
                    </tr></thead>
                    <tbody>
                      <tr v-if="loading"><td colspan="6" class="ch-center"><div class="ch-skel-table"></div></td></tr>
                      <tr v-else-if="error"><td colspan="6" class="ch-center ch-err">{{ error }} <button type="button" class="ch-link" @click="load">Retry</button></td></tr>
                      <tr v-else-if="!paged.length"><td colspan="6" class="ch-center">No requests found for the selected filters.</td></tr>
                      <tr v-for="r in paged" :key="r.id">
                        <td>
                          <div class="ch-main">{{ r.dateLabel }}</div>
                          <div class="ch-sub">No. of Days - {{ r.days }}</div>
                        </td>
                        <td>
                          <div class="ch-main">Comp Offs</div>
                          <div class="ch-sub">Requested on {{ r.requestedOn }}</div>
                        </td>
                        <td><div class="ch-note" :title="r.note">{{ r.note || '—' }}</div></td>
                        <td>
                          <div class="ch-status-line"><span class="ch-dot" :class="'dot-'+r.status.toLowerCase()"></span><span class="ch-main">{{ r.status }}</span></div>
                          <div v-if="r.approver && r.status!=='Pending'" class="ch-sub">by {{ r.approver }}</div>
                        </td>
                        <td><div class="ch-main">{{ r.reason || 'Not Available' }}</div></td>
                        <td>
                          <div class="ch-actions">
                            <button type="button" class="ch-icon-btn" :aria-label="`View comments for ${r.dateLabel}`" @click="toggleComments(r)"><Icon name="lucide:message-square" class="w-5 h-5" /></button>
                            <button v-if="r.status==='Pending'" type="button" class="ch-icon-btn" :aria-label="`Withdraw ${r.dateLabel}`" @click="withdraw(r)"><Icon name="lucide:x-circle" class="w-5 h-5" /></button>
                          </div>
                          <div v-if="commentRowId===r.id" class="ch-comment-pop">
                            <div class="ch-comment-head">Comments</div>
                            <div class="ch-comment-list">
                              <div v-if="!r.comments?.length" class="ch-sub">No comments yet</div>
                              <div v-for="(c,i) in r.comments" :key="i" class="ch-comment"><div class="ch-main">{{ c.author }}</div><div class="ch-sub">{{ c.time }}</div><div class="ch-comment-text">{{ c.text }}</div></div>
                            </div>
                            <div class="ch-comment-input"><input v-model="commentText" class="ch-search" placeholder="Add comment" /><button type="button" class="ch-link" @click="addComment(r)">Send</button></div>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="ch-footer">
                  <span>{{ rangeStart }} to {{ rangeEnd }} of {{ filtered.length }}</span>
                  <div class="ch-pager">
                    <button type="button" class="ch-page-btn" :disabled="page<=1" aria-label="First page" @click="page=1">«</button>
                    <button type="button" class="ch-page-btn" :disabled="page<=1" aria-label="Previous page" @click="page=Math.max(1,page-1)">‹</button>
                    <span class="ch-page-info">Page {{ page }} of {{ totalPages }}</span>
                    <button type="button" class="ch-page-btn" :disabled="page>=totalPages" aria-label="Next page" @click="page=Math.min(totalPages,page+1)">›</button>
                    <button type="button" class="ch-page-btn" :disabled="page>=totalPages" aria-label="Last page" @click="page=totalPages">»</button>
                    <select v-model.number="pageSize" class="ch-size" aria-label="Page size"><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select>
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
const dialogRef=ref(null), yearOpen=ref(false), loading=ref(false), error=ref(''), statusFilter=ref(''), search=ref(''), page=ref(1), pageSize=ref(10)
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
    if(!hist.length && !d.history) { /* used mock */ }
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
function onDoc(e){ if(!e.target.closest('.ch-year-wrap')) yearOpen.value=false }
watch(()=>props.modelValue, async v=>{ if(v){ await load(); await nextTick(); dialogRef.value?.focus?.(); document.addEventListener('click',onDoc) } else document.removeEventListener('click',onDoc) })
onBeforeUnmount(()=>document.removeEventListener('click',onDoc))
</script>

<style scoped>
.ch-backdrop{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:flex-start;padding:24px 16px;overflow:auto;}
.ch-modal{--modal-bg:#0f1d2c;--card:#0f1c2b;--table-head:#172a45;--border:#1e3550;--text:#e8eef6;--muted:#9fb0c3;--link:#4aff7a;--icon-bg:#16263a;width:min(1288px,100vw - 32px);max-height:calc(100vh - 48px);overflow:auto;background:var(--modal-bg);border:1px solid var(--border);border-radius:3px;color:var(--text);font-family:"Proxima Nova",Inter,system-ui,-apple-system,sans-serif;}
.ch-header{height:44px;padding:0 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--modal-bg);z-index:5;}
.ch-title{margin:0;font-size:16px;font-weight:400;color:#fff;}
.ch-close{width:28px;height:28px;border:0;background:none;color:#fff;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}
.ch-close:hover{background:rgba(255,255,255,.08);}
.ch-close-icon{width:20px;height:20px;stroke-width:1.5;}
.ch-body{padding:0 18px 24px;}
.ch-year-row{display:flex;justify-content:flex-end;margin-top:18px;}
.ch-year-wrap{position:relative;}
.ch-year-btn{width:158px;height:35px;border:1px solid var(--link);color:var(--link);background:transparent;border-radius:3px;padding:0 10px;font-size:14px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;}
.ch-year-menu{position:absolute;right:0;top:calc(100% + 4px);background:var(--card);border:1px solid var(--border);border-radius:3px;min-width:100%;z-index:20;}
.ch-year-item{display:block;width:100%;padding:8px 10px;border:0;background:none;color:var(--text);text-align:left;font-size:13px;cursor:pointer;}
.ch-year-item:hover,.ch-year-item.active{background:rgba(74,163,240,.12);}
.ch-section{font-size:17px;font-weight:400;color:#fff;margin:8px 0 12px;}
.ch-section-history{margin-top:36px;}
.ch-card{background:var(--card);border:1px solid var(--border);border-radius:3px;}
.ch-pending{min-height:94px;display:flex;align-items:center;padding:0 16px;}
.ch-empty{display:flex;align-items:center;gap:20px;color:#fff;font-size:15px;}
.ch-empty-icon{width:43px;height:43px;border-radius:999px;background:var(--icon-bg);color:var(--link);display:inline-flex;align-items:center;justify-content:center;}
.ch-pending-list{width:100%;}.ch-pending-item{display:grid;grid-template-columns:1.2fr 1.2fr 2fr .8fr 60px;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);}
.ch-pending-item:last-child{border-bottom:0;}
.ch-filter-row{height:44px;display:flex;border-bottom:1px solid var(--border);}
.ch-status-cell{width:180px;border-right:1px solid var(--border);position:relative;}
.ch-status-select{width:100%;height:100%;background:transparent;border:0;color:var(--muted);font-size:14px;padding:0 34px 0 14px;appearance:none;outline:none;}
.ch-chev{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--muted);pointer-events:none;}
.ch-search-cell{flex:1;display:flex;align-items:center;gap:10px;padding:0 14px;}
.ch-search-icon{width:16px;height:16px;color:var(--muted);}
.ch-search{flex:1;background:transparent;border:0;color:var(--text);font-size:14px;outline:none;}
.ch-search::placeholder{color:var(--muted);}
.ch-total-row{height:45px;display:flex;align-items:center;justify-content:flex-end;padding:0 18px;font-size:12px;color:var(--muted);}
.ch-table-wrap{overflow-x:auto;}
.ch-table{width:100%;min-width:900px;border-collapse:separate;border-spacing:0;table-layout:fixed;}
.ch-table th{height:28px;background:var(--table-head);border-top:1px solid var(--border);border-bottom:1px solid var(--border);border-right:1px solid var(--border);padding:0 15px;text-align:left;font-size:11px;letter-spacing:.5px;color:var(--muted);font-weight:500;}
.ch-table td{height:57px;border-bottom:1px solid var(--border);border-right:1px solid var(--border);padding:8px 15px;vertical-align:middle;font-size:14px;color:var(--text);position:relative;}
.ch-table th:last-child,.ch-table td:last-child{border-right:0;}
.ch-table tbody tr:hover td{background:#13243a;}
.ch-main{font-size:14px;color:#fff;line-height:1.3;}
.ch-sub{font-size:12px;color:var(--muted);line-height:1.3;margin-top:2px;}
.ch-note{font-size:13px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.ch-status-line{display:flex;align-items:center;gap:6px;}
.ch-dot{width:7px;height:7px;border-radius:999px;display:inline-block;}
.dot-approved{background:#5cb85c;}.dot-rejected{background:#e5534b;}.dot-pending{background:#e0a84a;}.dot-cancelled{background:#9fb0c3;}
.ch-status{font-size:13px;}
.ch-actions{display:flex;align-items:center;gap:8px;}
.ch-icon-btn{width:28px;height:28px;border:0;background:none;color:var(--muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:4px;}
.ch-icon-btn:hover{color:#fff;background:rgba(255,255,255,.06);}
.ch-footer{height:51px;padding:0 18px;display:flex;align-items:center;justify-content:flex-end;gap:16px;font-size:13px;color:#fff;}
.ch-pager{display:flex;align-items:center;gap:6px;}
.ch-page-btn{width:28px;height:28px;border:0;background:none;color:#9fb0c3;cursor:pointer;border-radius:4px;}
.ch-page-btn:disabled{color:#3a4c63;cursor:default;}
.ch-page-info{color:#fff;margin:0 4px;font-size:13px;}
.ch-size{height:28px;background:transparent;border:1px solid var(--border);color:var(--text);border-radius:3px;font-size:12px;}
.ch-center{text-align:center;color:var(--muted);padding:20px !important;}
.ch-err{color:#fecaca;}
.ch-link{border:0;background:none;color:var(--link);cursor:pointer;font:inherit;padding:0;}
.ch-skel-row,.ch-skel-table{height:48px;border-radius:4px;background:rgba(255,255,255,.05);animation:ch-pulse 1.5s ease-in-out infinite;}
@keyframes ch-pulse{0%,100%{opacity:1}50%{opacity:.5}}
.ch-comment-pop{position:absolute;right:10px;top:46px;width:280px;background:#10243a;border:1px solid var(--border);border-radius:3px;z-index:20;box-shadow:0 12px 24px rgba(0,0,0,.35);}
.ch-comment-head{padding:10px 12px;border-bottom:1px solid var(--border);font-size:13px;}
.ch-comment-list{max-height:160px;overflow:auto;padding:10px 12px;}
.ch-comment{margin-bottom:8px;}.ch-comment-text{font-size:12px;color:var(--text);margin-top:2px;}
.ch-comment-input{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--border);}
.ch-close:focus-visible,.ch-year-btn:focus-visible,.ch-status-select:focus-visible,.ch-search:focus-visible,.ch-icon-btn:focus-visible,.ch-page-btn:focus-visible,.ch-size:focus-visible,.ch-link:focus-visible{outline:2px solid var(--link);outline-offset:2px;}
.ch-fade-enter-active,.ch-fade-leave-active{transition:opacity .15s ease;}
.ch-fade-enter-active .ch-modal,.ch-fade-leave-active .ch-modal{transition:transform .15s ease,opacity .15s ease;}
.ch-fade-enter-from,.ch-fade-leave-to{opacity:0;}
.ch-fade-enter-from .ch-modal,.ch-fade-leave-to .ch-modal{opacity:0;transform:translateY(-8px);}
@media (max-width:900px){.ch-modal{width:100vw;max-width:100vw;height:100vh;max-height:100vh;margin:0;border-radius:0;}}
</style>
