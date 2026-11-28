<template>
    <div class="flex flex-col gap-3 flex-1 min-h-0 mt-3" data-testid="biometric-root">
        <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
            <div>
                <h1 class="text-2xl md:text-3xl font-bold" data-testid="biometric-title">Biometric Attendance</h1>
                <p class="text-sm text-white/50 mt-1">
                    Register punch devices and record biometric check-in / check-out from the console.
                </p>
            </div>
            <div class="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 max-w-md">
                <p class="text-xs text-emerald-100/80 leading-relaxed">
                    Device punches require an <span class="font-semibold">ACTIVE</span> Time Tracking Policy with the
                    <span class="font-semibold">BIO_METRIC</span> source assigned to the employee (or set as the
                    organization default).
                </p>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 items-start">
            <!-- Devices -->
            <section class="rounded-xl border border-white/10 bg-white/5" data-testid="biometric-devices">
                <div class="px-4 py-3 border-b border-white/10">
                    <h2 class="text-base font-semibold">Registered Devices</h2>
                    <p class="text-xs text-white/50 mt-0.5">Devices authenticate with a per-device API key.</p>
                </div>

                <div class="p-4 flex flex-col gap-3">
                    <!-- Register form -->
                    <div class="rounded-lg border border-white/10 bg-white/[0.03] p-3 flex flex-col gap-2.5">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label class="block">
                                <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Device name</span>
                                <input v-model="form.name" type="text" placeholder="e.g. Main Gate"
                                    data-testid="biometric-device-name"
                                    class="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-emerald-400/50" />
                            </label>
                            <label class="block">
                                <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Device ID</span>
                                <input v-model="form.device_id" type="text" placeholder="DEV-XXXXXX"
                                    data-testid="biometric-device-id"
                                    class="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-emerald-400/50" />
                            </label>
                        </div>
                        <div class="flex justify-end">
                            <UiButton color="#4aff7a" text="Generate ID" size="sm" @click="generateDeviceId" />
                            <UiButton color="#4aff7a" text="Register Device" size="sm" class="ml-2"
                                :disabled="creating || !form.name.trim() || !form.device_id.trim()"
                                data-testid="biometric-device-create" @click="createDevice" />
                        </div>
                    </div>

                    <!-- One-time key -->
                    <div v-if="newKey" class="rounded-lg border border-emerald-400/40 bg-emerald-500/10 p-3 flex flex-col gap-2"
                        data-testid="biometric-new-key">
                        <div class="flex items-center gap-2">
                            <Icon name="ion:key-outline" class="text-emerald-300" />
                            <span class="text-sm font-semibold text-emerald-100">Copy this API key now — it is shown only once.</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <code class="flex-1 min-w-0 truncate rounded bg-black/30 px-2.5 py-2 text-xs text-emerald-200">{{ newKey }}</code>
                            <UiButton color="#fff" text="Copy" size="sm" @click="copyKey" />
                        </div>
                    </div>

                    <!-- List -->
                    <div class="flex flex-col gap-2" data-testid="biometric-device-list">
                        <div v-if="loadingDevices" class="p-4 text-center text-sm text-white/50">Loading devices...</div>
                        <div v-else-if="!devices.length" class="p-4 text-center text-sm text-white/50">
                            No devices registered yet.
                        </div>
                        <div v-for="device in devices" :key="device.id"
                            class="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div class="min-w-0">
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-semibold truncate">{{ device.name }}</span>
                                    <span class="rounded border px-1.5 py-0.5 text-[10px] font-bold"
                                        :class="device.is_active
                                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                                            : 'border-rose-400/40 bg-rose-500/15 text-rose-200'">
                                        {{ device.is_active ? 'ACTIVE' : 'REVOKED' }}
                                    </span>
                                </div>
                                <div class="text-xs text-white/45 mt-0.5 font-mono truncate">{{ device.device_id }}</div>
                                <div class="text-[11px] text-white/35 mt-0.5">
                                    Last punch: {{ device.last_seen_at ? formatDate(device.last_seen_at) : 'Never' }}
                                </div>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                <UiButton color="#fff" text="Rotate Key" size="sm" @click="rotateDevice(device)" />
                                <UiButton color="#ff6b81" text="Revoke" size="sm" :disabled="!device.is_active"
                                    @click="revokeDevice(device)" />
                            </div>
                        </div>
                    </div>

                    <!-- Device integration reference -->
                    <details class="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55">
                        <summary class="cursor-pointer select-none">Device integration request format</summary>
                        <pre class="mt-2 whitespace-pre-wrap font-mono text-[11px] text-white/70">POST /attendance/biometric/punch
x-device-id: &lt;device_id&gt;
x-device-key: &lt;api_key&gt;

{ "employee_code": "EMP001", "punch_type": "IN", "punch_time": "2026-11-20T09:15:00" }</pre>
                    </details>
                </div>
            </section>

            <!-- Manual punch console -->
            <section class="rounded-xl border border-white/10 bg-white/5" data-testid="biometric-manual">
                <div class="px-4 py-3 border-b border-white/10">
                    <h2 class="text-base font-semibold">Manual Biometric Punch</h2>
                    <p class="text-xs text-white/50 mt-0.5">Record a device-source punch without physical hardware.</p>
                </div>

                <div class="p-4 flex flex-col gap-3">
                    <label class="block">
                        <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Search employee</span>
                        <div class="flex gap-2 mt-1">
                            <input v-model="employeeSearch" type="text" placeholder="Name, code or email"
                                data-testid="biometric-employee-search"
                                class="flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
                                @keyup.enter="loadEmployees" />
                            <UiButton color="#fff" text="Search" size="sm" :disabled="loadingEmployees" @click="loadEmployees" />
                        </div>
                    </label>

                    <label class="block">
                        <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Employee</span>
                        <select v-model="manual.employee_id" data-testid="biometric-employee-select"
                            class="mt-1 w-full rounded-lg border border-white/15 bg-[#14161c] px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-400/50">
                            <option value="">Select an employee...</option>
                            <option v-for="emp in employees" :key="emp.id" :value="emp.id">
                                {{ emp.full_name || emp.fullName || emp.email || emp.id }}
                            </option>
                        </select>
                    </label>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label class="block">
                            <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Punch type</span>
                            <select v-model="manual.punch_type" data-testid="biometric-punch-type"
                                class="mt-1 w-full rounded-lg border border-white/15 bg-[#14161c] px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-400/50">
                                <option value="CHECK_IN">Check In</option>
                                <option value="CHECK_OUT">Check Out</option>
                            </select>
                        </label>
                        <label class="block">
                            <span class="text-[10px] font-semibold uppercase tracking-wider text-white/45">Punch time (optional)</span>
                            <input v-model="manual.punch_time" type="datetime-local" data-testid="biometric-punch-time"
                                class="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-400/50" />
                        </label>
                    </div>

                    <div class="flex justify-end">
                        <UiButton color="#4aff7a" text="Record Punch" :disabled="punching || !manual.employee_id"
                            data-testid="biometric-punch-submit" @click="submitPunch" />
                    </div>

                    <!-- Result -->
                    <div v-if="lastResult" class="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm"
                        data-testid="biometric-punch-result">
                        <div class="flex items-center justify-between">
                            <span class="font-semibold text-emerald-200">{{ lastResult.message }}</span>
                            <span class="text-xs text-white/45">{{ formatDate(lastResult.attendance?.date) }}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2 mt-2 text-xs">
                            <div>
                                <div class="text-white/45">Check in</div>
                                <div class="text-white/90">{{ formatTime(lastResult.attendance?.check_in) }}</div>
                            </div>
                            <div>
                                <div class="text-white/45">Check out</div>
                                <div class="text-white/90">{{ formatTime(lastResult.attendance?.check_out) }}</div>
                            </div>
                            <div>
                                <div class="text-white/45">Status</div>
                                <div class="text-white/90">{{ lastResult.attendance?.status || '—' }}</div>
                            </div>
                        </div>
                    </div>

                    <p class="text-[11px] text-white/40 leading-relaxed">
                        Repeated punches are idempotent: a second check-in on the same day returns “Already checked in”
                        without adding another log.
                    </p>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ttpErrorMessage } from '~/utils/timeTrackingPolicy'

const toast = useToast()
const route = useRoute()
const { $api } = useNuxtApp()

const devices = ref([])
const loadingDevices = ref(false)
const newKey = ref('')
const form = reactive({ name: '', device_id: '' })
const creating = ref(false)

const employees = ref([])
const employeeSearch = ref('')
const loadingEmployees = ref(false)
const manual = reactive({ employee_id: '', punch_type: 'CHECK_IN', punch_time: '' })
const punching = ref(false)
const lastResult = ref(null)

const generateDeviceId = () => {
    form.device_id = `DEV-${Date.now().toString(36).toUpperCase()}`
}

const loadDevices = async () => {
    loadingDevices.value = true
    try {
        const { data } = await $api.get('/attendance/biometric/devices')
        devices.value = data?.devices || []
    } catch (err) {
        console.error('[biometric] loadDevices:', err)
        toast.error({ title: 'Could not load devices', message: ttpErrorMessage(err, 'Request failed'), timeout: 5000 })
    } finally {
        loadingDevices.value = false
    }
}

const createDevice = async () => {
    creating.value = true
    try {
        const { data } = await $api.post('/attendance/biometric/devices', {
            name: form.name.trim(),
            device_id: form.device_id.trim(),
        })
        newKey.value = data?.api_key || ''
        form.name = ''
        form.device_id = ''
        await loadDevices()
        toast.success({ title: 'Device registered', message: 'Copy the API key now — it is not shown again.', timeout: 5000 })
    } catch (err) {
        toast.error({ title: 'Registration failed', message: ttpErrorMessage(err, 'Could not register device'), timeout: 6000 })
    } finally {
        creating.value = false
    }
}

const rotateDevice = async (device) => {
    try {
        const { data } = await $api.post(`/attendance/biometric/devices/${device.id}/rotate`)
        newKey.value = data?.api_key || ''
        await loadDevices()
        toast.success({ title: 'Key rotated', message: `A new key was issued for ${device.name}.`, timeout: 5000 })
    } catch (err) {
        toast.error({ title: 'Rotation failed', message: ttpErrorMessage(err, 'Could not rotate key'), timeout: 6000 })
    }
}

const revokeDevice = async (device) => {
    if (!window.confirm(`Revoke "${device.name}"? Its API key will stop working immediately.`)) return
    try {
        await $api.post(`/attendance/biometric/devices/${device.id}/revoke`)
        await loadDevices()
        toast.success({ title: 'Device revoked', message: `${device.name} can no longer punch.`, timeout: 4000 })
    } catch (err) {
        toast.error({ title: 'Revoke failed', message: ttpErrorMessage(err, 'Could not revoke device'), timeout: 6000 })
    }
}

const copyKey = async () => {
    try {
        await navigator.clipboard.writeText(newKey.value)
        toast.success({ title: 'Copied', message: 'API key copied to clipboard.', timeout: 2500 })
    } catch {
        toast.error({ title: 'Copy failed', message: 'Select the key and copy it manually.', timeout: 4000 })
    }
}

const loadEmployees = async () => {
    loadingEmployees.value = true
    try {
        const { data } = await $api.get('/employees', {
            params: {
                organization_id: route.params.organization,
                page: 1,
                limit: 100,
                search: employeeSearch.value || undefined,
            },
        })
        employees.value = data?.employees || []
    } catch (err) {
        console.error('[biometric] loadEmployees:', err)
        toast.error({ title: 'Could not load employees', message: ttpErrorMessage(err, 'Request failed'), timeout: 5000 })
    } finally {
        loadingEmployees.value = false
    }
}

const submitPunch = async () => {
    if (!manual.employee_id) return
    punching.value = true
    try {
        const body = {
            employee_id: manual.employee_id,
            punch_type: manual.punch_type,
        }
        if (manual.punch_time) body.punch_time = new Date(manual.punch_time).toISOString()
        const { data } = await $api.post('/attendance/biometric/manual-punch', body)
        lastResult.value = data
        toast.success({ title: 'Punch recorded', message: data?.message || 'Biometric punch saved.', timeout: 4000 })
    } catch (err) {
        toast.error({ title: 'Punch failed', message: ttpErrorMessage(err, 'Could not record biometric punch'), timeout: 7000 })
    } finally {
        punching.value = false
    }
}

const formatDate = (iso) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const formatTime = (iso) => {
    if (!iso) return '—'
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

onMounted(() => {
    loadDevices()
    loadEmployees()
})
</script>
