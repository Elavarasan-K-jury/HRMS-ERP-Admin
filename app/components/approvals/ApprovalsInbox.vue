<template>
  <div class="flex flex-col gap-3">
    <!-- Entity tabs -->
    <div class="flex gap-1 overflow-x-auto border-b border-white/10 pb-px">
      <button v-for="tab in entityTabs" :key="tab.value" type="button"
        class="relative shrink-0 px-3 py-2 text-xs font-medium border-b-2 transition-colors"
        :class="activeEntity === tab.value ? 'text-white border-[#7bbcff]' : 'text-white/50 border-transparent hover:text-white/80'"
        @click="setEntity(tab.value)">
        {{ tab.label }}
        <span v-if="tab.value === 'REGULARISATION' && regularisationTotal > 0"
          class="ml-1 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-lg bg-red-500/80 text-white text-[10px] align-middle">
          {{ regularisationTotal }}
        </span>
        <span v-else-if="tab.value === 'LEAVE' && leaveTotal > 0"
          class="ml-1 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-lg bg-red-500/80 text-white text-[10px] align-middle">
          {{ leaveTotal }}
        </span>
        <span v-else-if="tab.value === 'COMP_OFF' && compOffTotal > 0"
          class="ml-1 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-lg bg-red-500/80 text-white text-[10px] align-middle">
          {{ compOffTotal }}
        </span>
      </button>
    </div>

    <!-- Page heading -->
    <div class="flex items-center justify-between gap-3 flex-wrap">
      <h1 class="text-lg font-semibold text-white/90">
        {{ pageTitle }}
        <span v-if="!loading && activeTotal > 0"
          class="ml-2 text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full align-middle">
          {{ activeTotal }}
        </span>
      </h1>
      <div class="flex items-center gap-2">
        <UiButton v-if="activeEntity === 'COMP_OFF'" color="#5b4bb5" text="Request Comp Off" prepend-icon="lucide:plus" size="sm" @click="openCompOffModal" />
        <UiButton color="#fff" text="Reload" prepend-icon="ion:refresh" size="sm"
          :loading="loading" @click="load" />
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="w-40">
        <FormSelect v-model="filters.department" :options="departmentOptions" placeholder="Department" size="sm" color="#fff" clearable />
      </div>
      <div v-if="locationOptions.length" class="w-40">
        <FormSelect v-model="filters.location" :options="locationOptions" placeholder="Location" size="sm" color="#fff" clearable />
      </div>
      <div v-if="activeEntity === 'LEAVE'" class="w-40">
        <FormSelect v-model="filters.leaveType" :options="leaveTypeOptions" placeholder="Leave Type" size="sm" color="#fff" clearable />
      </div>
      <div v-if="activeEntity === 'REGULARISATION'" class="w-44">
        <FormSelect v-model="filters.requestType" :options="requestTypeOptions" placeholder="Request Type" size="sm" color="#fff" clearable />
      </div>
      <div class="w-36">
        <FormSelect v-model="filters.status" :options="statusOptions" :placeholder="activeEntity === 'LEAVE' ? 'Leave Status' : 'Request Status'" size="sm" color="#fff" clearable />
      </div>
      <div class="flex items-center gap-1">
        <div class="w-36">
          <input v-model="filters.dateFrom" type="date" :aria-label="activeEntity === 'LEAVE' ? 'Duration from' : 'Requested from'"
            class="w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white/80 [color-scheme:dark] focus:outline-none focus:border-white/30" />
        </div>
        <span class="text-white/40 text-xs">–</span>
        <div class="w-36 relative">
          <input v-model="filters.dateTo" type="date" :aria-label="activeEntity === 'LEAVE' ? 'Duration to' : 'Requested to'"
            class="w-full rounded-2xl border border-white/15 bg-white/10 px-3 py-1.5 pr-8 text-xs text-white/80 [color-scheme:dark] focus:outline-none focus:border-white/30" />
          <Icon name="ion:calendar-outline" class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 text-sm" />
        </div>
      </div>
      <div class="flex-1 min-w-[10rem] max-w-xs ml-auto">
        <FormInput v-model="filters.search" placeholder="Search employee…" size="sm" color="#fff" prepend-icon="lucide:search" clearable />
      </div>
    </div>

    <!-- 3. Action row -->
    <div class="flex items-center gap-3 flex-wrap">
      <label class="flex items-center gap-2 text-xs text-white/60 select-none cursor-pointer">
        <input type="checkbox" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected"
          @change="toggleAllOnPage" class="accent-[#5b4bb5]" />
        <span>Select all</span>
      </label>
      <UiButton color="#5b4bb5" text="Approve" size="sm" prepend-icon="ion:checkmark-circle"
        :disabled="!selectedIds.length" :loading="bulkLoading" @click="bulkApprove" />
      <UiButton color="#ff4a4a" text="Reject" size="sm" prepend-icon="ion:close-circle"
        :disabled="!selectedIds.length" :loading="bulkLoading" @click="openBulkReject" />
      <div class="flex-1" />
      <span class="text-xs text-white/50">Total: {{ activeTotal }}</span>
      <!-- Column options -->
      <div class="relative">
        <button type="button" aria-label="Column options"
          class="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          @click="showColumnMenu = !showColumnMenu">
          <Icon name="lucide:columns-3" class="w-4 h-4" />
        </button>
        <div v-if="showColumnMenu"
          class="absolute right-0 z-30 mt-1 w-52 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.85)] backdrop-blur-xl shadow-xl p-2">
          <label v-for="col in optionalColumns" :key="col.key"
            class="flex items-center gap-2 px-2 py-1.5 rounded text-xs text-white/70 hover:bg-white/5 cursor-pointer">
            <input type="checkbox" :checked="visibleColumns[col.key]" @change="visibleColumns[col.key] = !visibleColumns[col.key]"
              class="accent-[#5b4bb5]" />
            {{ col.label }}
          </label>
        </div>
      </div>
    </div>

    <!-- Loading state -->
    <div v-if="loading && !rows.length" class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl py-12 text-center">
      <Icon name="lucide:loader-2" class="w-6 h-6 text-white/40 animate-spin mx-auto mb-2" />
      <p class="text-sm text-white/50">Loading pending {{ activeTabLabel.toLowerCase() }} approvals…</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="!activeItems.length" class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl py-12 text-center">
      <Icon name="ion:checkmark-circle-outline" class="w-8 h-8 text-emerald-400/70 mx-auto mb-2" />
      <p class="text-sm text-white/60">No pending {{ activeTabLabel.toLowerCase() }} approvals</p>
      <p class="text-xs text-white/40 mt-1">New requests awaiting review will appear here.</p>
    </div>

    <div v-else-if="!filteredRows.length" class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl py-12 text-center">
      <Icon name="lucide:search-x" class="w-8 h-8 text-white/40 mx-auto mb-2" />
      <p class="text-sm text-white/60">No requests match these filters</p>
      <button type="button" class="mt-2 text-xs text-[#7bbcff] hover:underline" @click="resetFilters">Clear filters</button>
    </div>

    <!-- 4. Table -->
    <div v-else-if="activeEntity === 'REGULARISATION'" class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
      <div class="flex">
        <!-- FROZEN LEFT -->
        <div class="flex-1 min-w-0 overflow-hidden">
          <div class="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <table class="w-full min-w-[980px] border-separate border-spacing-0">
              <thead>
                <tr class="bg-white/5 text-[11px] uppercase tracking-wider text-white/55 h-11">
                  <th class="px-3 py-2.5 text-left w-10 border-b border-white/10"><input type="checkbox" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" @change="toggleAllOnPage" class="accent-[#5b4bb5]" aria-label="Select page" /></th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[220px]">Employee</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[130px]">Employee Number</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[140px]">Department</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[120px]">Location</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[150px]">Business Unit</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[150px]">Legal Entity</th>
                  <th class="px-3 py-2.5 text-left font-medium border-b border-white/10 min-w-[160px]">Attendance Date</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.id" class="h-[72px] border-b border-white/5 transition-colors" :class="hoveredRowId===row.id ? 'bg-white/5' : ''" @mouseenter="hoveredRowId=row.id" @mouseleave="hoveredRowId=null">
                  <td class="px-3 py-2.5 border-b border-white/5"><input type="checkbox" :checked="selectedIds.includes(row.id)" @change="toggleSelect(row.id)" class="accent-[#5b4bb5]" :aria-label="`Select ${row.employeeName}`" /></td>
                  <td class="px-3 py-2.5 border-b border-white/5">
                    <NuxtLink :to="employeeLink(row)" class="text-[#7bbcff] hover:underline text-xs font-medium leading-tight block">{{ row.employeeName }}</NuxtLink>
                    <span class="text-white/40 text-[10px]">{{ row.role || '—' }}</span>
                  </td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/70 text-xs whitespace-nowrap">{{ row.employeeNumber || '—' }}</td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/70 text-xs"><div class="truncate" :title="row.department">{{ row.department || '—' }}</div></td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/70 text-xs whitespace-nowrap">{{ row.location || '—' }}</td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/70 text-xs"><div class="truncate" :title="row.businessUnit">{{ row.businessUnit || '—' }}</div></td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/70 text-xs"><div class="truncate" :title="row.legalEntity">{{ row.legalEntity || '—' }}</div></td>
                  <td class="px-3 py-2.5 border-b border-white/5 text-white/80 text-xs whitespace-nowrap">
                    <div class="flex items-center gap-2"><span>{{ row.attendanceDateLabel }}</span><Icon name="lucide:arrow-left-right" class="w-3.5 h-3.5 text-sky-400" /></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- SCROLL WINDOW -->
        <div class="relative w-[140px] sm:w-[45%] md:w-[180px] shrink-0 border-l border-r border-white/10 shadow-[4px_0_6px_-3px_rgba(0,0,0,.35),-4px_0_6px_-3px_rgba(0,0,0,.35)]">
          <div ref="regScrollRef" @scroll="syncRegThumb" class="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div class="min-w-max">
              <div class="flex h-11 bg-white/5 text-[11px] uppercase tracking-wider text-white/55 border-b border-white/10">
                <div v-for="col in regDetailColumns" :key="col.key" class="shrink-0 px-3 py-2.5 font-medium border-r border-white/5 last:border-r-0" :style="{ width: col.width + 'px' }">{{ col.label }}</div>
              </div>
              <div v-for="row in rows" :key="row.id" class="flex h-[72px] border-b border-white/5 transition-colors text-xs text-white/75" :class="hoveredRowId===row.id ? 'bg-white/5' : ''" @mouseenter="hoveredRowId=row.id" @mouseleave="hoveredRowId=null">
                <div v-for="col in regDetailColumns" :key="col.key" class="shrink-0 px-3 py-2.5 border-r border-white/5 last:border-r-0 overflow-hidden" :style="{ width: col.width + 'px' }">
                  <div v-if="col.key === 'requestedOn'" class="h-full flex flex-col justify-center overflow-hidden">
                    <span class="whitespace-nowrap text-white/80">{{ row.requestedOn || '—' }}</span>
                    <span class="whitespace-nowrap text-[10px] text-white/40">by {{ row.requestedBy || row.employeeName || '—' }}</span>
                  </div>
                  <div v-else-if="col.key === 'log'" class="h-full flex flex-col justify-center overflow-hidden">
                    <span class="whitespace-nowrap flex items-center gap-1">
                      <template v-if="row.logUpdated">Updated Entry : {{ row.logUpdated }} <Icon name="lucide:arrow-up-right" class="w-3 h-3 text-red-400" /></template>
                      <template v-else>—</template>
                    </span>
                    <span v-if="row.logFrom" class="whitespace-nowrap text-[10px] text-white/40">From {{ row.logFrom }}</span>
                  </div>
                  <div v-else class="h-full flex items-center overflow-hidden">
                    <span class="whitespace-nowrap" :class="col.muted ? 'text-white/55' : ''" :title="String(row[col.key] || '')">{{ row[col.key] || '—' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- STICKY ACTIONS -->
        <div class="w-[160px] shrink-0 shadow-[-4px_0_6px_-3px_rgba(0,0,0,.35)]">
          <div class="h-11 px-3 py-2.5 bg-white/5 text-[11px] uppercase tracking-wider text-white/55 font-medium border-b border-white/10 text-center">Actions</div>
          <div v-for="row in rows" :key="row.id" class="h-[72px] px-3 border-b border-white/5 transition-colors flex items-center justify-center gap-2" :class="hoveredRowId===row.id ? 'bg-white/5' : ''" @mouseenter="hoveredRowId=row.id" @mouseleave="hoveredRowId=null">
            <button type="button" title="Approve" aria-label="Approve" class="w-9 h-9 rounded-xl border border-emerald-400/50 text-emerald-400 hover:bg-emerald-500/15 flex items-center justify-center transition-colors" :disabled="row.busy" @click="approveRow(row)"><Icon name="ion:checkmark" class="w-4 h-4" /></button>
            <button type="button" title="Reject" aria-label="Reject" class="w-9 h-9 rounded-xl border border-red-400/50 text-red-400 hover:bg-red-500/15 flex items-center justify-center transition-colors" :disabled="row.busy" @click="openReject(row)"><Icon name="ion:close" class="w-4 h-4" /></button>
            <button type="button" title="Comment" aria-label="Comment" class="w-9 h-9 rounded-xl border border-white/20 text-white/60 hover:bg-white/10 flex items-center justify-center transition-colors" @click="openComment(row)"><Icon name="ion:chatbubble-outline" class="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      <!-- Custom scrollbar aligned to scroll window -->
      <div class="flex h-[26px] bg-white/5 border-t border-white/10">
        <div class="flex-1 min-w-0"></div>
        <div class="relative w-[140px] sm:w-[45%] md:w-[180px] shrink-0 border-l border-r border-white/10">
          <div
            v-if="regCanScroll"
            class="absolute top-1/2 -translate-y-1/2 h-4 rounded-full cursor-pointer transition-colors"
            :class="regDragging ? 'bg-white/50' : 'bg-white/30 hover:bg-white/45'"
            :style="{ left: regThumbLeft + 'px', width: regThumbWidth + 'px' }"
            @mousedown.prevent="onRegThumbDown"
          />
        </div>
        <div class="w-[160px] shrink-0"></div>
      </div>
    </div>

    <div v-else-if="activeEntity === 'COMP_OFF'" class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm min-w-[960px]">
          <thead>
            <tr class="bg-white/5 border-b border-white/10 text-[11px] uppercase tracking-wider text-white/55">
              <th class="px-3 py-2.5 text-left w-10"><input type="checkbox" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" @change="toggleAllOnPage" class="accent-[#5b4bb5]" aria-label="Select page" /></th>
              <th class="px-3 py-2.5 text-left font-medium">Employee</th>
              <th class="px-3 py-2.5 text-left font-medium">Department</th>
              <th class="px-3 py-2.5 text-left font-medium">Worked Date</th>
              <th class="px-3 py-2.5 text-left font-medium">Requested Date</th>
              <th class="px-3 py-2.5 text-left font-medium">Days</th>
              <th class="px-3 py-2.5 text-left font-medium">Reason</th>
              <th class="px-3 py-2.5 text-left font-medium">Status</th>
              <th class="px-3 py-2.5 text-left font-medium">Next Approver</th>
              <th class="px-3 py-2.5 text-right font-medium w-28">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id" class="border-b border-white/5 hover:bg-white/5 transition-colors group">
              <td class="px-3 py-2.5"><input type="checkbox" :checked="selectedIds.includes(row.id)" @change="toggleSelect(row.id)" class="accent-[#5b4bb5]" :aria-label="`Select ${row.employeeName}`" /></td>
              <td class="px-3 py-2.5">
                <NuxtLink :to="employeeLink(row)" class="text-[#7bbcff] hover:underline text-xs font-medium leading-tight block">{{ row.employeeName }}</NuxtLink>
                <span class="text-white/40 text-[10px]">{{ row.role || '—' }}</span>
              </td>
              <td class="px-3 py-2.5 text-white/70 text-xs">{{ row.department || '—' }}</td>
              <td class="px-3 py-2.5 text-white/80 text-xs">{{ row.workedDateLabel }}</td>
              <td class="px-3 py-2.5 text-white/70 text-xs">{{ row.requestedDateLabel }}</td>
              <td class="px-3 py-2.5 text-white/70 text-xs">{{ row.days }}</td>
              <td class="px-3 py-2.5 text-white/60 text-xs max-w-[180px] truncate" :title="row.reason">{{ row.reason || '—' }}</td>
              <td class="px-3 py-2.5"><span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase" :class="statusBadgeClass(row.requestStatus)">{{ row.requestStatus }}</span></td>
              <td class="px-3 py-2.5 text-white/70 text-xs">{{ row.nextApprover || '—' }}</td>
              <td class="px-3 py-2.5">
                <div class="flex items-center justify-end gap-1">
                  <button type="button" title="Approve" aria-label="Approve" class="p-1 rounded text-emerald-400 hover:bg-emerald-500/20 transition-colors" :disabled="row.busy" @click="approveRow(row)"><Icon name="ion:checkmark-circle" class="w-4 h-4" /></button>
                  <button type="button" title="Reject" aria-label="Reject" class="p-1 rounded text-red-400 hover:bg-red-500/20 transition-colors" :disabled="row.busy" @click="openReject(row)"><Icon name="ion:close-circle" class="w-4 h-4" /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm min-w-[960px]">
          <thead>
            <tr class="bg-white/5 border-b border-white/10 text-[11px] uppercase tracking-wider text-white/55">
              <th class="px-3 py-2.5 text-left w-10"><input type="checkbox" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" @change="toggleAllOnPage" class="accent-[#5b4bb5]" aria-label="Select page" /></th>
              <th class="px-3 py-2.5 text-left font-medium">Employee</th>
              <th v-if="visibleColumns.employeeNumber" class="px-3 py-2.5 text-left font-medium">Employee Number</th>
              <th class="px-3 py-2.5 text-left font-medium">Department</th>
              <th v-if="visibleColumns.location" class="px-3 py-2.5 text-left font-medium">Location</th>
              <th class="px-3 py-2.5 text-left font-medium">Leave Dates</th>
              <th class="px-3 py-2.5 text-left font-medium">Leave Type</th>
              <th class="px-3 py-2.5 text-left font-medium">Request Status</th>
              <th v-if="visibleColumns.lastAction" class="px-3 py-2.5 text-left font-medium">Last Action By</th>
              <th v-if="visibleColumns.nextApprovers" class="px-3 py-2.5 text-left font-medium">Next Approvers</th>
              <th v-if="visibleColumns.leaveNote" class="px-3 py-2.5 text-left font-medium">Leave Note</th>
              <th class="px-3 py-2.5 text-right font-medium w-28">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id" class="border-b border-white/5 hover:bg-white/5 transition-colors group">
              <td class="px-3 py-2.5"><input type="checkbox" :checked="selectedIds.includes(row.id)" @change="toggleSelect(row.id)" class="accent-[#5b4bb5]" :aria-label="`Select ${row.employeeName}`" /></td>
              <td class="px-3 py-2.5">
                <NuxtLink :to="employeeLink(row)" class="text-[#7bbcff] hover:underline text-xs font-medium leading-tight block">{{ row.employeeName }}</NuxtLink>
                <span class="text-white/40 text-[10px]">{{ row.role || '—' }}</span>
              </td>
              <td v-if="visibleColumns.employeeNumber" class="px-3 py-2.5 text-white/70 text-xs">{{ row.employeeNumber || '—' }}</td>
              <td class="px-3 py-2.5 text-white/70 text-xs">{{ row.department || '—' }}</td>
              <td v-if="visibleColumns.location" class="px-3 py-2.5 text-white/70 text-xs">{{ row.location || '—' }}</td>
              <td class="px-3 py-2.5">
                <div class="text-white/80 text-xs">{{ row.dateLabel }}</div>
                <div class="text-white/40 text-[10px]">{{ row.dayCount }} day{{ row.dayCount === 1 ? '' : 's' }}</div>
              </td>
              <td class="px-3 py-2.5">
                <div class="text-white/80 text-xs">{{ row.leaveType || '—' }}</div>
                <div class="text-white/40 text-[10px]">Requested on {{ row.requestedOn }}</div>
              </td>
              <td class="px-3 py-2.5">
                <span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase" :class="statusBadgeClass(row.leaveStatus)">{{ row.leaveStatus || row.instanceStatus }}</span>
              </td>
              <td v-if="visibleColumns.lastAction" class="px-3 py-2.5 text-white/70 text-xs">{{ row.lastActionBy || '—' }}</td>
              <td v-if="visibleColumns.nextApprovers" class="px-3 py-2.5 text-white/70 text-xs max-w-[140px]">{{ row.nextApprovers || '—' }}</td>
              <td v-if="visibleColumns.leaveNote" class="px-3 py-2.5 text-white/50 text-xs max-w-[160px] truncate" :title="row.note">{{ row.note || '—' }}</td>
              <td class="px-3 py-2.5">
                <div class="flex items-center justify-end gap-1 relative">
                  <button type="button" title="Approve" aria-label="Approve" class="p-1 rounded text-emerald-400 hover:bg-emerald-500/20 transition-colors" :disabled="row.busy" @click="approveRow(row)"><Icon name="ion:checkmark-circle" class="w-4 h-4" /></button>
                  <button type="button" title="Reject" aria-label="Reject" class="p-1 rounded text-red-400 hover:bg-red-500/20 transition-colors" :disabled="row.busy" @click="openReject(row)"><Icon name="ion:close-circle" class="w-4 h-4" /></button>
                  <button type="button" title="More actions" aria-label="More actions" class="p-1 rounded text-white/50 hover:text-white hover:bg-white/10 transition-colors" @click.stop="toggleRowMenu(row.id)"><Icon name="ion:ellipsis-horizontal" class="w-4 h-4" /></button>
                  <div v-if="rowMenuId === row.id" class="absolute right-0 top-7 z-30 w-48 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.85)] backdrop-blur-xl shadow-xl py-1">
                    <button type="button" class="w-full text-left px-3 py-2 text-xs text-white/80 hover:bg-white/5" @click="openMenuAction(row, 'comment')">Add Comment</button>
                    <button type="button" class="w-full text-left px-3 py-2 text-xs text-white/80 hover:bg-white/5" @click="openMenuAction(row, 'type')">Change Leave Type</button>
                    <button type="button" class="w-full text-left px-3 py-2 text-xs text-white/80 hover:bg-white/5" @click="openMenuAction(row, 'dates')">Change Leave Dates</button>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. Pagination bottom-right -->
    <div v-if="filteredRows.length" class="flex items-center justify-end gap-3 text-xs text-white/50">
      <span>{{ rangeStart }} to {{ rangeEnd }} of {{ filteredRows.length }} · Page {{ page }} of {{ totalPages }}</span>
      <div class="flex items-center gap-1">
        <button type="button" class="p-1 rounded bg-white/10 hover:bg-white/20 transition-colors" :disabled="page <= 1" aria-label="First page" @click="goPage(1)"><Icon name="lucide:chevrons-left" class="w-3.5 h-3.5" /></button>
        <button type="button" class="p-1 rounded bg-white/10 hover:bg-white/20 transition-colors" :disabled="page <= 1" aria-label="Previous page" @click="goPage(page - 1)"><Icon name="lucide:chevron-left" class="w-3.5 h-3.5" /></button>
        <button type="button" class="p-1 rounded bg-white/10 hover:bg-white/20 transition-colors" :disabled="page >= totalPages" aria-label="Next page" @click="goPage(page + 1)"><Icon name="lucide:chevron-right" class="w-3.5 h-3.5" /></button>
        <button type="button" class="p-1 rounded bg-white/10 hover:bg-white/20 transition-colors" :disabled="page >= totalPages" aria-label="Last page" @click="goPage(totalPages)"><Icon name="lucide:chevrons-right" class="w-3.5 h-3.5" /></button>
      </div>
    </div>

    <!-- Reject (single) -->
    <UiModal v-model="rejectModal" title="Reject request" size="sm">
      <template #default>
        <p class="text-xs text-white/60 mb-2">
          Rejecting <strong class="text-white/80">{{ rejectTarget?.employeeName }}</strong>'s
          {{ activeEntity === 'REGULARISATION' ? 'regularization' : 'leave' }}
          ({{ rejectTarget?.requestTypeLabel || rejectTarget?.leaveType || '—' }} · {{ rejectTarget?.attendanceDateLabel || rejectTarget?.dateLabel || '—' }}).
        </p>
        <FormInputArea v-model="rejectReason" placeholder="Reason (required)" color="#fff" :rows="3" />
      </template>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="rejectModal = false" />
        <UiButton color="#ff4a4a" text="Reject" size="sm" :loading="actionLoading" @click="confirmReject" />
      </template>
    </UiModal>

    <!-- Bulk reject -->
    <UiModal v-model="bulkRejectModal" title="Reject selected requests" size="sm">
      <template #default>
        <p class="text-xs text-white/60 mb-2">Reject {{ selectedIds.length }} selected request(s).</p>
        <FormInputArea v-model="rejectReason" placeholder="Reason (required)" color="#fff" :rows="3" />
      </template>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="bulkRejectModal = false" />
        <UiButton color="#ff4a4a" text="Reject all" size="sm" :loading="bulkLoading" @click="confirmBulkReject" />
      </template>
    </UiModal>

    <UiModal v-model="compOffModal" title="Request Comp Off" size="md">
      <template #default>
        <div class="space-y-4">
          <div>
            <label class="block text-xs text-white/60 mb-1">Employee *</label>
            <input v-model="compOffEmployeeSearch" type="text" placeholder="Search employee..." class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white mb-2" @input="searchCompOffEmployees" />
            <div class="max-h-40 overflow-y-auto rounded-lg border border-white/10 bg-white/5">
              <div v-if="compOffEmployeeLoading" class="px-3 py-2 text-xs text-white/50">Loading employees...</div>
              <button v-for="emp in compOffEmployees" :key="emp.id" type="button" class="w-full text-left px-3 py-2 text-sm hover:bg-white/10 border-b border-white/5 last:border-b-0"
                :class="compOffForm.employee_id === emp.id ? 'bg-[#5b4bb5]/20 text-white' : 'text-white/80'" @click="compOffForm.employee_id = emp.id">
                <div class="font-medium">{{ emp.name }}</div>
                <div v-if="emp.code" class="text-[10px] text-white/40">{{ emp.code }}</div>
              </button>
              <div v-if="!compOffEmployeeLoading && !compOffEmployees.length" class="px-3 py-2 text-xs text-white/40">No employees found</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-white/60 mb-1">Worked Date *</label>
              <input v-model="compOffForm.worked_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" />
            </div>
            <div>
              <label class="block text-xs text-white/60 mb-1">Requested Leave Date</label>
              <input v-model="compOffForm.requested_date" type="date" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" />
            </div>
          </div>
          <div>
            <label class="block text-xs text-white/60 mb-1">Days</label>
            <input v-model.number="compOffForm.days" type="number" min="0.5" max="1" step="0.5" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white [color-scheme:dark]" />
          </div>
          <div>
            <label class="block text-xs text-white/60 mb-1">Reason *</label>
            <textarea v-model="compOffForm.reason" rows="3" class="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white resize-y" placeholder="Why is comp off being requested?"></textarea>
          </div>
          <p v-if="compOffError" class="text-xs text-red-400">{{ compOffError }}</p>
        </div>
      </template>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="compOffModal = false" />
        <UiButton color="#5b4bb5" text="Submit Request" size="sm" :loading="compOffSubmitting" @click="submitCompOffRequest" />
      </template>
    </UiModal>

    <!-- ⋯ menu actions (comment / type / dates) — existing PATCH /leave/requests/:id -->
    <UiModal v-model="editModal" :title="editTitle" size="md">
      <template #default>
        <div class="space-y-3">
          <p class="text-xs text-white/50">
            {{ editTarget?.employeeName }} · {{ editTarget?.leaveType }}
          </p>

          <template v-if="editMode === 'comment'">
            <label class="block text-xs font-medium text-white/60 mb-1">Comment</label>
            <FormInputArea v-model="editForm.reason" placeholder="Add a comment on this leave request" color="#fff" :rows="3" />
          </template>

          <template v-else-if="editMode === 'type'">
            <label class="block text-xs font-medium text-white/60 mb-1">Leave Type</label>
            <FormSelect v-model="editForm.leave_type_id" :options="leaveTypeSelectOptions"
              placeholder="Select leave type" color="#fff" clearable />
          </template>

          <template v-else-if="editMode === 'dates'">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-white/60 mb-1">Start Date</label>
                <input v-model="editForm.start_date" type="date"
                  class="h-9 w-full rounded-2xl border border-white/15 bg-white/10 px-3 text-xs text-white/80 [color-scheme:dark] focus:outline-none focus:border-white/30" />
              </div>
              <div>
                <label class="block text-xs font-medium text-white/60 mb-1">End Date</label>
                <input v-model="editForm.end_date" type="date"
                  class="h-9 w-full rounded-2xl border border-white/15 bg-white/10 px-3 text-xs text-white/80 [color-scheme:dark] focus:outline-none focus:border-white/30" />
              </div>
            </div>
          </template>
        </div>
      </template>
      <template #footer>
        <UiButton color="#fff" text="Cancel" size="sm" @click="editModal = false" />
        <UiButton color="#5b4bb5" text="Save" size="sm" :loading="actionLoading" @click="saveEdit" />
      </template>
    </UiModal>

    <!-- Click-away for popovers -->
    <div v-if="showColumnMenu || rowMenuId" class="fixed inset-0 z-20" @click="closePopovers" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useApprovalStore } from '~/stores/organization/approval.store'
import { useLeaveRequestStore } from '~/stores/organization/leaveRequest.store'
import { useLeaveTypeStore } from '~/stores/organization/leaveType.store'
import { useAuthStore } from '~/stores/shared/auth.store'

const emit = defineEmits(['refresh'])

const approvalStore = useApprovalStore()
const leaveStore = useLeaveRequestStore()
const leaveTypeStore = useLeaveTypeStore()
const authStore = useAuthStore()
const toast = useToast()
const route = useRoute()
const router = useRouter()

const entityTabs = [
  { label: 'Leave', value: 'LEAVE' },
  { label: 'Leave Encashment', value: 'LEAVE_ENCASHMENT' },
  { label: 'Comp Offs', value: 'COMP_OFF' },
  { label: 'Regularizations', value: 'REGULARISATION' },
  { label: 'WFH/OD', value: 'WFH_OD' },
  { label: 'Remote Clock-in', value: 'REMOTE_CLOCK_IN' },
  { label: 'Partial Day', value: 'PARTIAL_DAY' },
  { label: 'Overtime', value: 'OVERTIME' },
  { label: 'Shift & Weekly off', value: 'SHIFT_WEEKLY_OFF' },
]

const activeEntity = ref(String(route.query.entity || 'REGULARISATION').toUpperCase())
const loading = ref(false)
const actionLoading = ref(false)
const bulkLoading = ref(false)

const leaveApprovals = ref([])
const regularisationApprovals = ref([])
const compOffApprovals = ref([])
const empEnrich = ref(new Map())

const selectedIds = ref([])
const page = ref(1)
const pageSize = 10

const filters = reactive({
  department: '',
  location: '',
  leaveType: '',
  requestType: '',
  status: '',
  dateFrom: '',
  dateTo: '',
  search: '',
})

const optionalColumns = [
  { key: 'employeeNumber', label: 'Employee Number' },
  { key: 'location', label: 'Location' },
  { key: 'lastAction', label: 'Last Action By' },
  { key: 'nextApprovers', label: 'Next Approvers' },
  { key: 'leaveNote', label: 'Leave Note' },
]
const visibleColumns = reactive({
  employeeNumber: true,
  location: true,
  lastAction: true,
  nextApprovers: true,
  leaveNote: true,
})
const showColumnMenu = ref(false)
const rowMenuId = ref(null)
const hoveredRowId = ref(null)

// Split-pane scroll (Regularization)
const regScrollRef = ref(null)
const regThumbLeft = ref(0)
const regThumbWidth = ref(52)
const regDragging = ref(false)
let regDragStartX = 0
let regDragStartLeft = 0

const regCanScroll = ref(false)

function syncRegThumb() {
  const el = regScrollRef.value
  if (!el) return
  const maxScroll = el.scrollWidth - el.clientWidth
  regCanScroll.value = maxScroll > 1
  const track = el.clientWidth
  const thumbW = Math.max(36, Math.min(52, (el.clientWidth / el.scrollWidth) * track || 52))
  regThumbWidth.value = thumbW
  regThumbLeft.value = maxScroll > 0 ? (el.scrollLeft / maxScroll) * Math.max(0, track - thumbW) : 0
}

function onRegThumbDown(e) {
  regDragging.value = true
  regDragStartX = e.clientX
  regDragStartLeft = regThumbLeft.value
  window.addEventListener('mousemove', onRegThumbMove)
  window.addEventListener('mouseup', onRegThumbUp)
}

function onRegThumbMove(e) {
  if (!regDragging.value || !regScrollRef.value) return
  const el = regScrollRef.value
  const track = el.clientWidth
  const thumbW = regThumbWidth.value
  const maxLeft = Math.max(0, track - thumbW)
  const nextLeft = Math.min(maxLeft, Math.max(0, regDragStartLeft + (e.clientX - regDragStartX)))
  const maxScroll = el.scrollWidth - el.clientWidth
  el.scrollLeft = maxScroll > 0 ? (nextLeft / maxLeft) * maxScroll : 0
  syncRegThumb()
}

function onRegThumbUp() {
  regDragging.value = false
  window.removeEventListener('mousemove', onRegThumbMove)
  window.removeEventListener('mouseup', onRegThumbUp)
}

const rejectModal = ref(false)
const bulkRejectModal = ref(false)
const rejectTarget = ref(null)
const rejectReason = ref('')

const compOffModal = ref(false)
const compOffSubmitting = ref(false)
const compOffError = ref('')
const compOffEmployeeSearch = ref('')
const compOffEmployees = ref([])
const compOffEmployeeLoading = ref(false)
const compOffForm = reactive({ employee_id: '', worked_date: '', requested_date: '', days: 1, reason: '' })

const editModal = ref(false)
const editMode = ref('') // comment | type | dates
const editTarget = ref(null)
const editForm = reactive({ reason: '', leave_type_id: '', start_date: '', end_date: '' })

const approverId = computed(() => authStore.admin?.id || authStore.user?.id || authStore.employee?.id || authStore.employee || '')
const organizationId = computed(() =>
  String(route.params.organization || '') || authStore.admin?.organization_id || authStore.organization || ''
)

const editTitle = computed(() => ({
  comment: 'Add Comment',
  type: 'Change Leave Type',
  dates: 'Change Leave Dates',
}[editMode.value] || 'Edit Request'))

/* ---------- entity / options ---------- */
const activeTabLabel = computed(() => entityTabs.find((t) => t.value === activeEntity.value)?.label || activeEntity.value)
const pageTitle = computed(() => activeEntity.value === 'REGULARISATION'
  ? 'Pending attendance regularization approvals'
  : `Pending ${activeTabLabel.value.toLowerCase()} approvals`)

const leaveTotal = computed(() => leaveApprovals.value.length)
const regularisationTotal = computed(() => regularisationApprovals.value.length)
const compOffTotal = computed(() => compOffApprovals.value.length)
const activeItems = computed(() => {
  if (activeEntity.value === 'REGULARISATION') return regularisationApprovals.value
  if (activeEntity.value === 'LEAVE') return leaveApprovals.value
  if (activeEntity.value === 'COMP_OFF') return compOffApprovals.value
  return []
})
const activeTotal = computed(() => activeItems.value.length)

const requestTypeOptions = computed(() => {
  const seen = new Map()
  for (const row of regularisationApprovals.value) {
    if (row.requestType && !seen.has(row.requestType)) seen.set(row.requestType, row.requestTypeLabel || row.requestType)
  }
  return [...seen.entries()].map(([value, label]) => ({ label, value }))
})

const departmentOptions = computed(() => [...new Set(activeItems.value.map(r => r.department).filter(Boolean))].sort().map(d => ({ label: d, value: d })))
const locationOptions = computed(() => [...new Set(activeItems.value.map(r => r.location).filter(Boolean))].sort().map(d => ({ label: d, value: d })))
const leaveTypeOptions = computed(() => [...new Set(leaveApprovals.value.map(r => r.leaveType).filter(Boolean))].sort().map(d => ({ label: d, value: d })))
const statusOptions = computed(() => [...new Set(activeItems.value.map(r => r.requestStatus || r.leaveStatus || r.instanceStatus).filter(Boolean))].sort().map(d => ({ label: d, value: d })))
const leaveTypeSelectOptions = computed(() => (leaveTypeStore.leaveTypes || []).map(lt => ({ label: lt.name, value: lt.id })))

function setEntity(value) {
  if (activeEntity.value === value) return
  activeEntity.value = value
  selectedIds.value = []
  page.value = 1
  router.replace({ query: { ...route.query, entity: value } })
}

watch(() => route.query.entity, (entity) => {
  const next = String(entity || 'REGULARISATION').toUpperCase()
  if (entityTabs.some(t => t.value === next) && activeEntity.value !== next) {
    activeEntity.value = next
    selectedIds.value = []
    page.value = 1
  }
})

/* ---------- filter + paginate ---------- */
const filteredRows = computed(() => {
  const q = filters.search.trim().toLowerCase()
  const from = filters.dateFrom ? new Date(filters.dateFrom + 'T00:00:00') : null
  const to = filters.dateTo ? new Date(filters.dateTo + 'T23:59:59') : null

  return activeItems.value.filter((row) => {
    if (filters.department && row.department !== filters.department) return false
    if (filters.location && row.location !== filters.location) return false
    if (activeEntity.value === 'LEAVE' && filters.leaveType && row.leaveType !== filters.leaveType) return false
    if (activeEntity.value === 'REGULARISATION' && filters.requestType && row.requestType !== filters.requestType) return false
    if (filters.status && (row.requestStatus || row.leaveStatus || row.instanceStatus) !== filters.status) return false

    if (from || to) {
      const start = new Date(row.startRaw || row.attendanceDateRaw || 0)
      const end = new Date(row.endRaw || row.attendanceDateRaw || 0)
      if (from && end < from) return false
      if (to && start > to) return false
    }

    if (q) {
      const hay = [row.employeeName, row.employeeNumber, row.note, row.leaveType, row.department, row.location, row.businessUnit, row.legalEntity, row.requestTypeLabel]
        .join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const rows = computed(() => filteredRows.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const rangeStart = computed(() => filteredRows.value.length ? (page.value - 1) * pageSize + 1 : 0)
const rangeEnd = computed(() => Math.min(page.value * pageSize, filteredRows.value.length))
const allOnPageSelected = computed(() => rows.value.length > 0 && rows.value.every(r => selectedIds.value.includes(r.id)))
const someOnPageSelected = computed(() => rows.value.some(r => selectedIds.value.includes(r.id)) && !allOnPageSelected.value)

watch(
  () => [filters.department, filters.location, filters.leaveType, filters.requestType, filters.status, filters.dateFrom, filters.dateTo, filters.search, activeEntity.value],
  () => { page.value = 1; selectedIds.value = [] }
)

watch([rows, activeEntity], async () => {
  if (activeEntity.value !== 'REGULARISATION') return
  await nextTick()
  syncRegThumb()
})

/* ---------- helpers ---------- */
function formatDay(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch { return String(d).slice(0, 10) }
}

function dayCountBetween(start, end) {
  if (!start || !end) return 0
  const s = new Date(start)
  const e = new Date(end)
  const ms = e.setHours(0, 0, 0, 0) - s.setHours(0, 0, 0, 0)
  return Math.floor(ms / 86400000) + 1
}

function statusBadgeClass(status) {
  const map = {
    PENDING: 'bg-amber-500/20 text-amber-400',
    IN_PROGRESS: 'bg-blue-500/20 text-blue-400',
    APPROVED: 'bg-emerald-500/20 text-emerald-400',
    COMPLETED: 'bg-emerald-500/20 text-emerald-400',
    REJECTED: 'bg-red-500/20 text-red-400',
    CANCELLED: 'bg-white/10 text-white/50',
  }
  return map[status] || 'bg-white/10 text-white/60'
}

function formatApproverRole(role) {
  if (!role) return ''
  const map = { MANAGER: 'Reporting Manager', HR: 'HR', ADMIN: 'Admin', FINANCE: 'Finance' }
  return map[String(role).toUpperCase()] || String(role).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function nextApproversFor(item) {
  const flow = approvalStore.flows.find(f => f.id === item.flow_id)
  if (!flow) return ''
  const level = (flow.levels || []).find(l => l.level === (item.current_level || 1))
  if (!level?.approvers?.length) return ''
  const requesterId = item.employee?.id || item.leave?.employee_id || item.regularisation?.employee_id || item.regularization?.employee_id
  return level.approvers
    .map((a) => {
      const name = a.employee?.full_name || ''
      const role = formatApproverRole(a.role)
      if (a.user_id && requesterId && a.user_id === requesterId) return role || name || '—'
      if (name && role) return `${name} (${role})`
      return name || role || ''
    })
    .filter(Boolean)
    .join(', ')
}

function lastActionBy(item) {
  const logs = item.logs || []
  const acted = [...logs].reverse().find(l => l.action && l.action !== 'INITIATED')
  if (!acted) return ''
  return acted.approver?.full_name || acted.approver_id || acted.action
}

function mapRow(item) {
  const leave = item.leave || {}
  const empId = leave.employee_id || item.employee?.id || ''
  const enrich = empEnrich.value.get(empId) || {}
  const start = leave.start_date
  const end = leave.end_date
  return {
    id: item.id,
    entityType: 'LEAVE',
    leaveId: leave.id,
    employeeId: empId,
    employeeName: item.employee?.full_name || '—',
    role: item.employee?.designation_name || '',
    employeeNumber: enrich.employee_code || '',
    department: item.employee?.department_name || '',
    location: enrich.location_name || '',
    businessUnit: enrich.business_unit || '',
    legalEntity: enrich.legal_entity || '',
    leaveType: leave.leave_type_name || '',
    leaveTypeId: leave.leave_type_id || '',
    leaveStatus: leave.status || '',
    instanceStatus: item.status || '',
    requestStatus: item.status || '',
    startRaw: start,
    endRaw: end,
    dateLabel: start ? (start.slice(0, 10) === end?.slice(0, 10) ? formatDay(start) : `${formatDay(start)} – ${formatDay(end)}`) : '—',
    dayCount: dayCountBetween(start, end),
    requestedOn: formatDay(item.created_at),
    note: leave.reason || '',
    lastActionBy: lastActionBy(item),
    nextApprovers: nextApproversFor(item),
    flowId: item.flow_id,
    busy: false,
  }
}

function formatDateTime(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return String(d) }
}

function formatTime(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  } catch { return '' }
}

const regDetailColumns = [
  { key: 'requestTypeLabel', label: 'Request Type', width: 170 },
  { key: 'requestedOn', label: 'Requested On', width: 190 },
  { key: 'attendanceNote', label: 'Attendance Note', width: 170, muted: true },
  { key: 'reason', label: 'Reason', width: 150, muted: true },
  { key: 'requestStatus', label: 'Status', width: 120 },
  { key: 'lastActionBy', label: 'Last Action By', width: 150, muted: true },
  { key: 'nextApprover', label: 'Next Approver', width: 180 },
  { key: 'log', label: 'Log', width: 200 },
]

function mapRegularisationRow(item) {
  const reg = item.regularisation || item.regularization || {}
  const empId = reg.employee_id || item.employee?.id || ''
  const enrich = empEnrich.value.get(empId) || {}
  const date = reg.date || reg.attendance_date || ''
  const type = String(reg.type || '').toUpperCase()
  const inTime = reg.requested_in_time || reg.requestedInTime || ''
  const outTime = reg.requested_out_time || reg.requestedOutTime || ''
  const attendanceNote = reg.attendance_note || reg.attendanceNote || reg.note || item.note || ''
  const reason = reg.reason || ''
  const lastAction = lastActionBy(item)
  const nextApprover = nextApproversFor(item)
  return {
    id: item.id,
    entityType: 'REGULARISATION',
    regularisationId: reg.id,
    employeeId: empId,
    employeeName: item.employee?.full_name || '—',
    requestedBy: reg.requested_by_name || reg.requestedByName || item.employee?.full_name || '—',
    role: item.employee?.designation_name || '',
    employeeNumber: enrich.employee_code || item.employee?.employee_code || '—',
    department: item.employee?.department_name || '—',
    location: enrich.location_name || '—',
    businessUnit: enrich.business_unit || '—',
    legalEntity: enrich.legal_entity || '—',
    attendanceDateRaw: date,
    attendanceDateLabel: date ? formatDay(date) : '—',
    requestType: type,
    requestTypeLabel: type === 'EXEMPT_PENALTY' ? 'Exempt Penalty' : type === 'ADJUST_LOGS' ? 'Attendance Adjustment' : (type || '—'),
    requestedOn: formatDateTime(item.created_at) || formatDay(item.created_at),
    attendanceNote: attendanceNote || '—',
    reason: reason || '—',
    requestStatus: item.status || reg.status || 'Pending',
    lastActionBy: lastAction || 'Not Available',
    nextApprover: nextApprover || '—',
    nextApprovers: nextApprover || '—',
    logUpdated: outTime ? formatTime(outTime) : (inTime ? formatTime(inTime) : ''),
    logFrom: inTime && outTime ? formatTime(inTime) : '',
    note: reason,
    flowId: item.flow_id,
    busy: false,
  }
}

function mapCompOffRow(item) {
  const co = item.comp_off || item.compOff || {}
  const empId = co.employee_id || item.employee?.id || ''
  const enrich = empEnrich.value.get(empId) || {}
  const worked = co.worked_date || co.workedDate || ''
  const requested = co.requested_date || co.requestedDate || ''
  const lastAction = lastActionBy(item)
  const nextApprover = nextApproversFor(item)
  return {
    id: item.id,
    entityType: 'COMP_OFF',
    compOffId: co.id,
    employeeId: empId,
    employeeName: item.employee?.full_name || '—',
    role: item.employee?.designation_name || '',
    employeeNumber: enrich.employee_code || item.employee?.employee_code || '—',
    department: item.employee?.department_name || '—',
    location: enrich.location_name || '—',
    businessUnit: enrich.business_unit || '—',
    legalEntity: enrich.legal_entity || '—',
    workedDateRaw: worked,
    workedDateLabel: worked ? formatDay(worked) : '—',
    requestedDateLabel: requested ? formatDay(requested) : '—',
    days: Number(co.days || 1),
    reason: co.reason || '—',
    requestedOn: formatDateTime(item.created_at) || formatDay(item.created_at),
    requestStatus: item.status || co.status || 'Pending',
    lastActionBy: lastAction || 'Not Available',
    nextApprover: nextApprover || '—',
    nextApprovers: nextApprover || '—',
    note: co.reason || '',
    flowId: item.flow_id,
    busy: false,
  }
}

function employeeLink(row) {
  return `/organization/${organizationId.value}/organization/employees?employee_id=${row.employeeId}`
}

function resetFilters() {
  filters.department = ''
  filters.location = ''
  filters.leaveType = ''
  filters.requestType = ''
  filters.status = ''
  filters.dateFrom = ''
  filters.dateTo = ''
  filters.search = ''
}

function goPage(p) {
  const clamped = Math.min(Math.max(1, p), totalPages.value)
  page.value = clamped
}

function toggleSelect(id) {
  const i = selectedIds.value.indexOf(id)
  if (i === -1) selectedIds.value.push(id)
  else selectedIds.value.splice(i, 1)
}

function toggleAllOnPage() {
  if (allOnPageSelected.value) {
    const pageIds = new Set(rows.value.map(r => r.id))
    selectedIds.value = selectedIds.value.filter(id => !pageIds.has(id))
  } else {
    const set = new Set(selectedIds.value)
    rows.value.forEach(r => set.add(r.id))
    selectedIds.value = [...set]
  }
}

function closePopovers() {
  showColumnMenu.value = false
  rowMenuId.value = null
}

function toggleRowMenu(id) {
  rowMenuId.value = rowMenuId.value === id ? null : id
  showColumnMenu.value = false
}

/* ---------- load ---------- */
async function load() {
  loading.value = true
  selectedIds.value = []
  page.value = 1
  const { $api } = useNuxtApp()
  try {
    const all = []
    let p = 1
    let totalPagesServer = 1
    do {
      const { data } = await $api.get('/approval/instances/pending', {
        params: { organization_id: organizationId.value, page: String(p), limit: '50' },
      })
      all.push(...(data.approvals || []))
      totalPagesServer = data.total_pages || 1
      p += 1
    } while (p <= totalPagesServer && p <= 20)

    await Promise.all([
      enrichEmployees($api).catch((e) => console.warn('[ApprovalsInbox] enrich failed', e)),
      leaveTypeStore.fetchLeaveTypes().catch(() => {}),
      approvalStore.fetchFlows('LEAVE').catch(() => {}),
      approvalStore.fetchFlows('REGULARISATION').catch(() => {}),
      approvalStore.fetchFlows('COMP_OFF').catch(() => {}),
    ])

    const entityTypeOf = (a) => String(a?.entity_type || a?.entityType || '').toUpperCase()
    leaveApprovals.value = all.filter(a => entityTypeOf(a) === 'LEAVE').map(mapRow)
    regularisationApprovals.value = all.filter(a => entityTypeOf(a) === 'REGULARISATION').map(mapRegularisationRow)
    compOffApprovals.value = all.filter(a => entityTypeOf(a) === 'COMP_OFF').map(mapCompOffRow)
    console.debug('[ApprovalsInbox] loaded', { total: all.length, leave: leaveApprovals.value.length, reg: regularisationApprovals.value.length, compOff: compOffApprovals.value.length })
    emit('refresh')
    await nextTick()
    syncRegThumb()
  } catch (e) {
    console.error('[ApprovalsInbox] load failed:', e)
    toast.error({ title: 'Failed to load', message: e?.message || 'Could not load approvals', timeout: 3000 })
    leaveApprovals.value = []
    regularisationApprovals.value = []
    compOffApprovals.value = []
  } finally {
    loading.value = false
  }
}

async function enrichEmployees($api) {
  const { data } = await $api.get('/employees/all', { params: { organization_id: organizationId.value } })
  const map = new Map()
  for (const e of data?.employees || []) {
    map.set(e.id, {
      employee_code: e.employee_code || '',
      location_name: e.location_name || e.location || '',
      business_unit: e.business_unit_name || e.business_unit || e.businessUnit || '',
      legal_entity: e.legal_entity_name || e.legal_entity || e.legalEntity || '',
    })
  }
  empEnrich.value = map
  const enrichRow = (r) => {
    const en = map.get(r.employeeId)
    if (!en) return r
    return { ...r, employeeNumber: en.employee_code || r.employeeNumber, location: en.location_name || r.location, businessUnit: en.business_unit || r.businessUnit || '—', legalEntity: en.legal_entity || r.legalEntity || '—' }
  }
  leaveApprovals.value = leaveApprovals.value.map(enrichRow)
  regularisationApprovals.value = regularisationApprovals.value.map(enrichRow)
}

/* ---------- actions ---------- */
function removeRows(ids) {
  const gone = new Set(ids)
  leaveApprovals.value = leaveApprovals.value.filter(r => !gone.has(r.id))
  regularisationApprovals.value = regularisationApprovals.value.filter(r => !gone.has(r.id))
  compOffApprovals.value = compOffApprovals.value.filter(r => !gone.has(r.id))
  selectedIds.value = selectedIds.value.filter(id => !gone.has(id))
}

async function approveRow(row) {
  if (!approverId.value) {
    toast.error({ title: 'Approve failed', message: 'Unable to resolve approver identity', timeout: 3000 })
    return
  }
  row.busy = true
  try {
    const res = await approvalStore.approve(row.id, approverId.value, row._remark || '')
    if (res?.success) {
      toast.success({ title: 'Approved', message: `Request for ${row.employeeName} approved`, timeout: 2000 })
      await load()
      emit('refresh')
    } else {
      toast.error({ title: 'Approve failed', message: res?.message || 'Unknown error', timeout: 3000 })
    }
  } finally {
    row.busy = false
  }
}

function openReject(row) {
  rejectTarget.value = row
  rejectReason.value = ''
  rejectModal.value = true
}

function openComment(row) {
  editTarget.value = row
  editMode.value = 'comment'
  editForm.reason = row.note || ''
  editModal.value = true
}

async function searchCompOffEmployees() {
  const q = compOffEmployeeSearch.value.trim()
  compOffEmployeeLoading.value = true
  try {
    const { $api } = useNuxtApp()
    const { data } = await $api.get('/employees/all', { params: { organization_id: organizationId.value, search: q || undefined } }).catch(async () => {
      const r = await $api.get('/employees', { params: { organization_id: organizationId.value, search: q || undefined, limit: 20 } })
      return r
    })
    const list = data?.employees || data?.data || []
    compOffEmployees.value = list.map(e => ({
      id: e.id,
      name: `${e.firstName || e.first_name || ''} ${e.lastName || e.last_name || ''}`.trim() || e.name || e.employee_code || e.id,
      code: e.employee_code || e.employeeCode || '',
    }))
  } catch (e) {
    console.error('[ApprovalsInbox] employee search failed', e)
    compOffEmployees.value = []
  } finally {
    compOffEmployeeLoading.value = false
  }
}

function openCompOffModal() {
  compOffForm.employee_id = ''
  compOffForm.worked_date = ''
  compOffForm.requested_date = ''
  compOffForm.days = 1
  compOffForm.reason = ''
  compOffEmployeeSearch.value = ''
  compOffError.value = ''
  compOffModal.value = true
  searchCompOffEmployees()
}

async function submitCompOffRequest() {
  compOffError.value = ''
  if (!compOffForm.employee_id) { compOffError.value = 'Select an employee'; return }
  if (!compOffForm.worked_date) { compOffError.value = 'Worked date is required'; return }
  if (!compOffForm.reason.trim()) { compOffError.value = 'Reason is required'; return }
  compOffSubmitting.value = true
  try {
    const { $api } = useNuxtApp()
    await $api.post('/comp-off/requests', {
      employee_id: compOffForm.employee_id,
      worked_date: compOffForm.worked_date,
      requested_date: compOffForm.requested_date || '',
      days: Number(compOffForm.days || 1),
      reason: compOffForm.reason.trim(),
    })
    toast.success({ title: 'Comp off requested', message: 'Comp off request submitted for approval', timeout: 2500 })
    compOffModal.value = false
    await load()
  } catch (e) {
    compOffError.value = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Failed to submit comp off request'
  } finally {
    compOffSubmitting.value = false
  }
}

async function confirmReject() {
  if (!rejectReason.value.trim()) {
    toast.error({ title: 'Reason required', message: 'Please enter a rejection reason', timeout: 2500 })
    return
  }
  if (!approverId.value) {
    toast.error({ title: 'Reject failed', message: 'Unable to resolve approver identity', timeout: 3000 })
    return
  }
  actionLoading.value = true
  try {
    const res = await approvalStore.reject(rejectTarget.value.id, approverId.value, rejectReason.value.trim())
    if (res?.success) {
      toast.success({ title: 'Rejected', message: `Request for ${rejectTarget.value.employeeName} rejected`, timeout: 2000 })
      rejectModal.value = false
      await load()
      emit('refresh')
    } else {
      toast.error({ title: 'Reject failed', message: res?.message || 'Unknown error', timeout: 3000 })
    }
  } finally {
    actionLoading.value = false
  }
}

function openBulkReject() {
  rejectReason.value = ''
  bulkRejectModal.value = true
}

async function confirmBulkReject() {
  if (!rejectReason.value.trim()) {
    toast.error({ title: 'Reason required', message: 'Please enter a rejection reason', timeout: 2500 })
    return
  }
  if (!approverId.value) {
    toast.error({ title: 'Reject failed', message: 'Unable to resolve approver identity', timeout: 3000 })
    return
  }
  bulkLoading.value = true
  try {
    const res = await approvalStore.bulkAction(selectedIds.value, 'REJECT', approverId.value, rejectReason.value.trim())
    if (res?.success) {
      bulkRejectModal.value = false
      toast.success({ title: 'Rejected', message: 'Selected requests rejected', timeout: 2000 })
      await load()
      emit('refresh')
    } else {
      toast.error({ title: 'Reject failed', message: res?.message || 'Unknown error', timeout: 3000 })
    }
  } finally {
    bulkLoading.value = false
  }
}

async function bulkApprove() {
  if (!approverId.value) {
    toast.error({ title: 'Approve failed', message: 'Unable to resolve approver identity', timeout: 3000 })
    return
  }
  bulkLoading.value = true
  try {
    const res = await approvalStore.bulkAction(selectedIds.value, 'APPROVE', approverId.value, '')
    if (res?.success) {
      toast.success({ title: 'Approved', message: 'Selected requests approved', timeout: 2000 })
      await load()
      emit('refresh')
    } else {
      toast.error({ title: 'Approve failed', message: res?.message || 'Unknown error', timeout: 3000 })
    }
  } finally {
    bulkLoading.value = false
  }
}

function openMenuAction(row, mode) {
  editTarget.value = row
  editMode.value = mode
  editForm.reason = mode === 'comment' ? (row.note || '') : ''
  editForm.leave_type_id = mode === 'type' ? (row.leaveTypeId || '') : ''
  editForm.start_date = mode === 'dates' && row.startRaw ? row.startRaw.slice(0, 10) : ''
  editForm.end_date = mode === 'dates' && row.endRaw ? row.endRaw.slice(0, 10) : ''
  rowMenuId.value = null
  editModal.value = true
}

async function saveEdit() {
  if (!editTarget.value) return
  actionLoading.value = true
  try {
    if (editTarget.value.entityType === 'REGULARISATION') {
      // Approval instances don't have a separate comment endpoint; store remark for next action.
      editTarget.value.note = editForm.reason?.trim() || editTarget.value.note
      editTarget.value._remark = editForm.reason?.trim() || ''
      toast.success({ title: 'Saved', message: 'Remark saved. It will be sent with approve/reject.', timeout: 2500 })
      editModal.value = false
      return
    }

    const payload = { employee_id: editTarget.value.employeeId }
    if (editMode.value === 'comment') {
      if (!editForm.reason.trim()) {
        toast.error({ title: 'Required', message: 'Comment cannot be empty', timeout: 2500 })
        return
      }
      payload.reason = editForm.reason.trim()
    } else if (editMode.value === 'type') {
      if (!editForm.leave_type_id) {
        toast.error({ title: 'Required', message: 'Select a leave type', timeout: 2500 })
        return
      }
      payload.leave_type_id = editForm.leave_type_id
    } else if (editMode.value === 'dates') {
      if (!editForm.start_date || !editForm.end_date) {
        toast.error({ title: 'Required', message: 'Both dates are required', timeout: 2500 })
        return
      }
      payload.start_date = editForm.start_date
      payload.end_date = editForm.end_date
    }

    const res = await leaveStore.edit(editTarget.value.leaveId, payload)
    if (res.success) {
      toast.success({ title: 'Updated', message: 'Leave request updated', timeout: 2000 })
      editModal.value = false
      await load()
    } else {
      toast.error({ title: 'Update failed', message: res.error || 'Could not update leave', timeout: 3000 })
    }
  } finally {
    actionLoading.value = false
  }
}

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onRegThumbMove)
  window.removeEventListener('mouseup', onRegThumbUp)
  window.removeEventListener('resize', syncRegThumb)
})

onMounted(() => {
  window.addEventListener('resize', syncRegThumb)
  load()
})
</script>
