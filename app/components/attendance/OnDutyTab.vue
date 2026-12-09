<template>
  <div class="flex flex-col gap-2" data-testid="on-duty-tab">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">On-Duty Requests</h2>
      <div class="flex-1" />
      <div class="w-44">
        <select v-model="statusFilter" class="h-9 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#4aff7a]">
          <option value="">All statuses</option>
          <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>
      <div class="w-56">
        <input v-model="search" type="text" placeholder="Search employee / reason" class="h-9 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-[#4aff7a]" />
      </div>
      <UiButton color="#fff" text="Reload" prepend-icon="ion:refresh" size="sm" :loading="loading" @click="load" />
    </div>

    <div v-if="error" class="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{{ error }}</div>

    <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
      <div v-if="loading" class="px-4 py-10 text-center text-sm text-white/50">
        <Icon name="lucide:loader-2" class="mx-auto mb-2 h-5 w-5 animate-spin" />
        Loading On-Duty requests…
      </div>
      <div v-else-if="!filtered.length" class="px-4 py-10 text-center text-sm text-white/50">
        No On-Duty requests found.
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[1040px] text-sm">
          <thead>
            <tr class="border-b border-white/10 bg-white/5 text-[11px] uppercase tracking-wider text-white/55">
              <th class="px-3 py-2.5 text-left font-medium">Employee</th>
              <th class="px-3 py-2.5 text-left font-medium">Department</th>
              <th class="px-3 py-2.5 text-left font-medium">Date</th>
              <th class="px-3 py-2.5 text-left font-medium">Duration</th>
              <th class="px-3 py-2.5 text-left font-medium">Reason</th>
              <th class="px-3 py-2.5 text-left font-medium">Purpose / Location</th>
              <th class="px-3 py-2.5 text-left font-medium">Status</th>
              <th class="px-3 py-2.5 text-left font-medium">Requested On</th>
              <th class="px-3 py-2.5 text-right font-medium w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filtered" :key="row.id" class="border-b border-white/5 transition-colors hover:bg-white/5">
              <td class="px-3 py-2.5">
                <div class="text-xs font-medium text-white/85">{{ row.employee_name || '—' }}</div>
                <div class="text-[10px] text-white/40">{{ row.employee_code || '—' }}</div>
              </td>
              <td class="px-3 py-2.5 text-xs text-white/70">{{ row.department_name || '—' }}</td>
              <td class="px-3 py-2.5 text-xs text-white/80 whitespace-nowrap">{{ dateLabel(row) }}</td>
              <td class="px-3 py-2.5 text-xs text-white/70 whitespace-nowrap">{{ durationLabel(row) }}</td>
              <td class="max-w-[180px] truncate px-3 py-2.5 text-xs text-white/60" :title="row.reason">{{ row.reason || '—' }}</td>
              <td class="max-w-[180px] px-3 py-2.5 text-xs text-white/60">
                <div class="truncate" :title="row.purpose">{{ row.purpose || '—' }}</div>
                <div class="truncate text-[10px] text-white/40" :title="row.location">{{ row.location || '' }}</div>
              </td>
              <td class="px-3 py-2.5">
                <span class="inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase" :class="statusClass(row.status)">{{ row.status }}</span>
              </td>
              <td class="px-3 py-2.5 text-xs text-white/60 whitespace-nowrap">{{ requestedLabel(row) }}</td>
              <td class="px-3 py-2.5">
                <div class="flex items-center justify-end gap-1">
                  <button v-if="row.status === 'PENDING'" type="button" title="Approve" aria-label="Approve" class="rounded p-1 text-emerald-400 transition-colors hover:bg-emerald-500/20 disabled:opacity-40" :disabled="busyId === row.id" @click="act(row, 'approve')"><Icon name="ion:checkmark-circle" class="h-4 w-4" /></button>
                  <button v-if="row.status === 'PENDING'" type="button" title="Reject" aria-label="Reject" class="rounded p-1 text-red-400 transition-colors hover:bg-red-500/20 disabled:opacity-40" :disabled="busyId === row.id" @click="act(row, 'reject')"><Icon name="ion:close-circle" class="h-4 w-4" /></button>
                  <button v-if="row.status === 'PENDING'" type="button" title="Cancel" aria-label="Cancel" class="rounded p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40" :disabled="busyId === row.id" @click="act(row, 'cancel')"><Icon name="lucide:slash" class="h-4 w-4" /></button>
                  <span v-if="row.status !== 'PENDING'" class="text-[10px] text-white/30">—</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <p class="text-right text-[11px] text-white/40">Total: {{ filtered.length }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

const { $api } = useNuxtApp()
const toast = useToast()
const rows = ref([])
const loading = ref(false)
const error = ref('')
const statusFilter = ref('')
const search = ref('')
const busyId = ref('')
const statuses = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return rows.value.filter((row) => {
    if (statusFilter.value && String(row.status).toUpperCase() !== statusFilter.value) return false
    if (q) {
      const hay = [row.employee_name, row.employee_code, row.reason, row.purpose, row.location, row.department_name].join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

function dateLabel(row) {
  const start = row.start_date
  const end = row.end_date
  if (!start) return '—'
  const fmt = (v) => new Date(`${v}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  return end && end !== start ? `${fmt(start)} – ${fmt(end)}` : fmt(start)
}

function durationLabel(row) {
  const duration = String(row.duration || 'FULL_DAY').toUpperCase()
  if (duration === 'HALF_DAY') {
    const session = String(row.half_day_session || '').toUpperCase()
    return `Half day${session ? ` (${session === 'SECOND_HALF' ? '2nd half' : '1st half'})` : ''}`
  }
  if (duration === 'HOURLY') {
    const fmt = (v) => {
      if (!v) return ''
      const d = new Date(v)
      return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()
    }
    return `Hourly ${fmt(row.start_time)}${row.end_time ? `–${fmt(row.end_time)}` : ''}`
  }
  return 'Full day'
}

function requestedLabel(row) {
  if (!row.created_at) return '—'
  const d = new Date(row.created_at)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function statusClass(status) {
  const value = String(status || '').toUpperCase()
  if (value === 'APPROVED') return 'bg-emerald-500/20 text-emerald-300'
  if (value === 'REJECTED') return 'bg-rose-500/20 text-rose-300'
  if (value === 'CANCELLED') return 'bg-white/10 text-white/60'
  return 'bg-amber-500/20 text-amber-300'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await $api.get('/attendance/on-duty', { params: { limit: 500 } })
    rows.value = data?.on_duty_requests || []
  } catch (err) {
    error.value = err?.response?.data?.error || err?.message || 'Failed to load On-Duty requests'
    rows.value = []
  } finally {
    loading.value = false
  }
}

async function act(row, action) {
  if (busyId.value) return
  let remarks = ''
  if (action === 'reject') {
    remarks = window.prompt('Rejection reason') || ''
    if (!remarks.trim()) return
  } else if (action === 'cancel') {
    remarks = window.prompt('Cancellation reason') || ''
    if (!remarks.trim()) return
  }
  busyId.value = row.id
  try {
    const payload = action === 'cancel' ? { reason: remarks } : { remarks }
    await $api.post(`/attendance/on-duty/${row.id}/${action}`, payload)
    toast.success({ title: `Request ${action}d`, message: `${row.employee_name}'s On-Duty request updated.`, timeout: 2500 })
    await load()
  } catch (err) {
    const message = err?.response?.data?.error || err?.message || `Failed to ${action} request`
    toast.error({ title: 'Action failed', message, timeout: 3000 })
  } finally {
    busyId.value = ''
  }
}

onMounted(load)
</script>
