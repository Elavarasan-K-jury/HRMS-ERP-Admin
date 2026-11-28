<template>
  <div class="ap-pagination">
    <span class="ap-page-info">{{ rangeStart }} to {{ rangeEnd }} of {{ total }}</span>
    <div class="ap-page-controls">
      <button type="button" class="ap-page-btn" :disabled="page<=1" aria-label="First page" @click="$emit('update:page',1)"><Icon name="lucide:chevrons-left" class="w-4 h-4" /></button>
      <button type="button" class="ap-page-btn" :disabled="page<=1" aria-label="Previous page" @click="$emit('update:page',page-1)"><Icon name="lucide:chevron-left" class="w-4 h-4" /></button>
      <span class="ap-page-current">Page {{ page }} of {{ totalPages }}</span>
      <button type="button" class="ap-page-btn" :disabled="page>=totalPages" aria-label="Next page" @click="$emit('update:page',page+1)"><Icon name="lucide:chevron-right" class="w-4 h-4" /></button>
      <button type="button" class="ap-page-btn" :disabled="page>=totalPages" aria-label="Last page" @click="$emit('update:page',totalPages)"><Icon name="lucide:chevrons-right" class="w-4 h-4" /></button>
      <select class="ap-page-size" :value="pageSize" aria-label="Page size" @change="$emit('update:pageSize', Number($event.target.value))">
        <option v-for="s in [10,25,50]" :key="s" :value="s">{{ s }} / page</option>
      </select>
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue'
const props = defineProps({ page:{type:Number,default:1}, pageSize:{type:Number,default:10}, total:{type:Number,default:0} })
defineEmits(['update:page','update:pageSize'])
const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize || 1)))
const rangeStart = computed(() => props.total ? (props.page-1)*props.pageSize+1 : 0)
const rangeEnd = computed(() => Math.min(props.page*props.pageSize, props.total))
</script>
<style scoped>
.ap-pagination{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:16px 24px;border-top:1px solid var(--ap-border);font-size:14px;color:var(--ap-muted);background:var(--ap-card,#0f1c2b);}
.ap-page-controls{display:flex;align-items:center;gap:8px;}
.ap-page-btn{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border:0;background:none;color:var(--ap-muted,#9fb0c3);cursor:pointer;border-radius:4px;}
.ap-page-btn:hover:not(:disabled){background:var(--ap-hover);}
.ap-page-btn:disabled{color:#3a4c63;cursor:default;}
.ap-page-btn:focus-visible,.ap-page-size:focus-visible{outline:2px solid #2563eb;outline-offset:2px;}
.ap-page-current{color:var(--ap-text);margin:0 4px;}
.ap-page-size{height:28px;border:1px solid var(--ap-border);border-radius:4px;background:var(--ap-card,#0f1c2b);color:var(--ap-text);font-size:12px;padding:0 4px;}
</style>
