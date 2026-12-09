<template>
  <div class="ap-filter-card">
    <div class="ap-filter-row">
      <div v-for="f in row1" :key="f.key" class="ap-filter-cell ap-dd-cell" ref="cellRefs">
        <button type="button" class="ap-filter-btn" @click.stop="toggle(f.key)" :aria-expanded="openKey===f.key">
          <span class="ap-filter-label" :class="{filled: hasValue(f.key)}">{{ summary(f) }}</span>
          <Icon name="lucide:chevron-down" class="ap-chev" />
        </button>
        <div v-if="openKey===f.key" class="ap-dd" @click.stop>
          <input v-if="f.searchable!==false" v-model="queries[f.key]" class="ap-dd-search" placeholder="Search..." />
          <div class="ap-dd-list">
            <label v-for="opt in filteredOptions(f)" :key="String(opt.value)" class="ap-dd-opt">
              <input type="checkbox" :checked="isChecked(f.key,opt.value)" @change="toggleOpt(f.key,opt.value)" />
              <span>{{ opt.label }}</span>
            </label>
            <div v-if="!filteredOptions(f).length" class="ap-dd-empty">No options</div>
          </div>
        </div>
      </div>
      <div class="ap-filter-cell ap-empty-cell"></div>
    </div>
    <div class="ap-filter-row">
      <div class="ap-filter-cell ap-date-cell">
        <span class="ap-filter-label" :class="{filled: modelValue.leaveFrom || modelValue.leaveTo}">Leave Duration</span>
        <div class="ap-date-inputs">
          <input type="date" class="ap-date" :value="modelValue.leaveFrom" aria-label="Leave from" @change="update('leaveFrom',$event.target.value)" />
          <span class="ap-date-sep">–</span>
          <input type="date" class="ap-date" :value="modelValue.leaveTo" aria-label="Leave to" @change="update('leaveTo',$event.target.value)" />
          <Icon name="lucide:calendar" class="ap-cal-icon" />
        </div>
      </div>
      <div class="ap-filter-cell ap-search-cell">
        <Icon name="lucide:search" class="ap-search-icon" />
        <input class="ap-search-input" :value="modelValue.search" placeholder="Search" aria-label="Search employee" @input="onSearch($event.target.value)" />
      </div>
    </div>
  </div>
</template>
<script setup>
const props = defineProps({ modelValue: { type:Object, default:()=>({}) }, fields: { type:Array, default:()=>[] } })
const emit = defineEmits(['update:modelValue'])
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
const openKey = ref(null)
const queries = reactive({})
const row1 = computed(() => props.fields)
let searchTimer
function update(key, val){ emit('update:modelValue', { ...props.modelValue, [key]: val }) }
function onSearch(val){ clearTimeout(searchTimer); searchTimer=setTimeout(()=>update('search', val), 300) }
function toggle(key){ openKey.value = openKey.value===key ? null : key }
function hasValue(key){ const v=props.modelValue[key]; return Array.isArray(v)?v.length>0:!!v }
function summary(f){ const v=props.modelValue[f.key]; if(Array.isArray(v)&&v.length) return v.length===1 ? (f.options.find(o=>o.value===v[0])?.label||v[0]) : `${f.label} (${v.length})`; return f.label }
function filteredOptions(f){ const q=(queries[f.key]||'').toLowerCase(); return (f.options||[]).filter(o=>!q || String(o.label).toLowerCase().includes(q)) }
function isChecked(key,val){ const v=props.modelValue[key]; return Array.isArray(v)?v.includes(val):v===val }
function toggleOpt(key,val){ const cur=Array.isArray(props.modelValue[key])?[...props.modelValue[key]]:[]; const i=cur.indexOf(val); if(i>=0) cur.splice(i,1); else cur.push(val); update(key,cur) }
function onDoc(){ openKey.value=null }
onMounted(()=>document.addEventListener('click',onDoc))
onBeforeUnmount(()=>{document.removeEventListener('click',onDoc); clearTimeout(searchTimer)})
</script>
<style scoped>
.ap-filter-card{background:var(--card,#0f1c2b);border:1px solid var(--border,#1e3550);border-radius:3px;overflow:visible;}
.ap-filter-row{display:grid;grid-template-columns:repeat(6,193px) 1fr;min-height:47px;}
.ap-filter-row + .ap-filter-row{border-top:1px solid var(--border,#1e3550);}
.ap-filter-cell{height:47px;border-right:1px solid var(--border,#1e3550);display:flex;align-items:center;padding:0 16px;position:relative;background:var(--card,#0f1c2b);}
.ap-filter-cell:last-child{border-right:0;}
.ap-dd-cell{padding:0;}
.ap-filter-btn{width:100%;height:47px;border:0;background:none;display:flex;align-items:center;justify-content:space-between;padding:0 16px;cursor:pointer;font:inherit;}
.ap-filter-btn:focus-visible,.ap-search-input:focus-visible,.ap-date:focus-visible{outline:2px solid var(--focus,#3b82f6);outline-offset:-2px;border-radius:3px;}
.ap-filter-label{font-size:13px;color:var(--muted,#9fb0c3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ap-filter-label.filled{color:var(--text,#e8eef6);}
.ap-chev{width:14px;height:14px;color:var(--muted,#9fb0c3);flex-shrink:0;}
.ap-dd{position:absolute;top:100%;left:-1px;right:-1px;z-index:40;background:var(--card,#0f1c2b);border:1px solid var(--border,#1e3550);box-shadow:0 8px 24px rgba(0,0,0,.35);}
.ap-dd-search{width:100%;height:36px;border:0;border-bottom:1px solid var(--border,#1e3550);padding:0 12px;font-size:13px;background:var(--card,#0f1c2b);color:var(--text,#e8eef6);outline:none;}
.ap-dd-list{max-height:220px;overflow:auto;padding:4px 0;}
.ap-dd-opt{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:13px;color:var(--text,#e8eef6);cursor:pointer;}
.ap-dd-opt:hover{background:rgba(255,255,255,.04);}
.ap-dd-empty{padding:10px 12px;font-size:12px;color:var(--muted);}
.ap-date-cell{gap:8px;}
.ap-date-inputs{display:flex;align-items:center;gap:4px;margin-left:auto;}
.ap-date{width:96px;height:28px;border:1px solid var(--border,#1e3550);border-radius:3px;padding:0 4px;font-size:12px;color:var(--text,#e8eef6);background:var(--card,#0f1c2b);color-scheme:dark;}
.ap-date-sep{color:var(--muted);font-size:12px;}
.ap-cal-icon{width:16px;height:16px;color:var(--muted,#9fb0c3);flex-shrink:0;}
.ap-search-cell{grid-column:span 6;gap:12px;padding:0 16px;}
.ap-search-icon{width:18px;height:18px;color:var(--muted,#9fb0c3);flex-shrink:0;}
.ap-search-input{flex:1;height:100%;border:0;outline:none;font-size:14px;color:var(--text,#e8eef6);background:transparent;}
.ap-search-input::placeholder{color:var(--muted,#9fb0c3);}
@media (max-width:1400px){.ap-filter-row{grid-template-columns:repeat(6,minmax(120px,1fr)) minmax(60px,1fr);}}
@media (max-width:1100px){.ap-filter-row{grid-template-columns:repeat(3,1fr) 1fr;} .ap-search-cell{grid-column:span 3;}}
@media (max-width:700px){.ap-filter-row{grid-template-columns:repeat(2,1fr);} .ap-empty-cell{display:none;} .ap-search-cell,.ap-date-cell{grid-column:span 2;}}
</style>
