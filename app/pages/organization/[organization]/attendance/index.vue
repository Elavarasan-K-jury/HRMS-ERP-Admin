<template>
    <div class="p-2 h-[calc(100vh-4rem)] overflow-y-auto flex flex-col gap-2" data-testid="attendance-page">
        <!-- Header -->
        <div class="rounded-lg px-5 py-4 bg-white/10 border border-white/15 backdrop-blur-xl shadow-lg flex items-center justify-between shrink-0">
            <div>
                <h2 class="text-lg font-semibold uppercase text-white/90">Attendance</h2>
                <p class="text-xs text-white/55">Track employee attendance, penalization, time tracking and biometric punches.</p>
            </div>
        </div>

        <!-- Persistent parent tabs (query-driven, one stable URL per tab) -->
        <div class="overflow-x-auto shrink-0" data-testid="attendance-tabs">
            <UiTabs v-model="activeTab" :tabs="tabs" color="#4aff7a" />
        </div>

        <!-- Employee Attendance: reuses the existing Monthly Attendance Overview UI -->
        <AttendanceEmployeeAttendanceTab v-if="activeTab === 0" />

        <!-- Penalization Policy -->
        <AttendancePenalizationPolicyTab v-else-if="activeTab === 1" />

        <!-- Penalization Policy Allocation -->
        <AttendancePenalizationPolicyAllocationTab v-else-if="activeTab === 2" />

        <!-- Time Tracking Policy: master/detail listing wired to the Time Tracking Policy API -->
        <AttendanceTimeTrackingPolicyTab v-else-if="activeTab === 3" />

        <!-- Time Tracking Allocation: org-wide allocation list (Phase 3) -->
        <AttendanceTimeTrackingAllocation v-else-if="activeTab === 4" />

        <!-- Biometric: device registration + manual biometric punches -->
        <AttendanceBiometricTab v-else-if="activeTab === 5" />

    </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

import AttendanceEmployeeAttendanceTab from '~/components/attendance/EmployeeAttendanceTab.vue'
import AttendancePenalizationPolicyTab from '~/components/attendance/PenalizationPolicyTab.vue'
import AttendancePenalizationPolicyAllocationTab from '~/components/attendance/PenalizationPolicyAllocationTab.vue'
import AttendanceTimeTrackingPolicyTab from '~/components/attendance/TimeTrackingPolicyTab.vue'
import AttendanceTimeTrackingAllocation from '~/components/attendance/TimeTrackingAllocation.vue'
import AttendanceBiometricTab from '~/components/attendance/BiometricTab.vue'

definePageMeta({
    layout: 'organization',
    key: route => route.fullPath
})

const route = useRoute()
const router = useRouter()

const tabs = [
    { label: 'Employee Attendance', icon: 'ion:calendar-outline', testid: 'attendance-tab-employee' },
    { label: 'Penalization Policy', icon: 'ion:warning-outline', testid: 'attendance-tab-penalization-policy' },
    { label: 'Penalization Policy Allocation', icon: 'ion:shield-outline', testid: 'attendance-tab-penalization-allocation' },
    { label: 'Time Tracking Policy', icon: 'ion:time-outline', testid: 'attendance-tab-time-tracking-policy' },
    { label: 'Time Tracking Allocation', icon: 'ion:timer-outline', testid: 'attendance-tab-time-tracking-allocation' },
    { label: 'Biometric', icon: 'ion:finger-print', testid: 'attendance-tab-biometric' },
]

const validTabs = [
    'employee-attendance',
    'penalization-policy',
    'penalization-policy-allocation',
    'time-tracking-policy',
    'time-tracking-allocation',
    'biometric',
]
const tabIndexMap = Object.fromEntries(validTabs.map((t, i) => [t, i]))
const indexToTab = [...validTabs]

// Default tab: Employee Attendance (clean URL stays valid without ?tab=)
const initialTab = route.query.tab && validTabs.includes(route.query.tab)
    ? tabIndexMap[route.query.tab]
    : 0
const activeTab = ref(initialTab)

watch(activeTab, (idx) => {
    const tab = indexToTab[idx]
    if (route.query.tab !== tab) {
        router.replace({ query: { ...route.query, tab } })
    }
})

watch(() => route.query.tab, (v) => {
    if (validTabs.includes(v) && tabIndexMap[v] !== activeTab.value) {
        activeTab.value = tabIndexMap[v]
    }
})

onMounted(() => {
    // Normalize an invalid ?tab= value back to the default tab
    if (route.query.tab && !validTabs.includes(route.query.tab)) {
        router.replace({ query: { ...route.query, tab: indexToTab[activeTab.value] } })
    }
})
</script>
