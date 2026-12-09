<template>
  <div class="p-3 md:p-4 lg:p-5 space-y-3 max-w-full overflow-x-clip" data-testid="penalties-regularize-page">
    <div>
      <h1 class="text-xl md:text-2xl font-semibold text-white">Regularize &amp; Cancel Penalties</h1>
    </div>

    <!-- Info banner -->
    <div class="flex items-start gap-3 rounded-xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-sm text-sky-100/90" role="status" aria-live="polite">
      <Icon name="lucide:info" class="w-4 h-4 mt-0.5 shrink-0 text-sky-300" />
      <p>All penalty statuses are shown by default. Use the filters or search to narrow the list.</p>
    </div>

    <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-visible">
      <!-- Filter bar -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 border-b border-white/10">
        <!-- DATE RANGE -->
        <div class="xl:col-span-3 min-h-[64px] border-b md:border-r border-white/10 px-3 py-2 flex flex-col justify-center relative" ref="dateWrap">
          <div class="text-[10px] uppercase tracking-[0.12em] text-white/45 font-medium">DATE RANGE</div>
          <button type="button" class="mt-1 flex items-center justify-between gap-2 w-full text-left text-[13px] text-white/90 hover:text-white" @click.stop="showDateMenu=!showDateMenu" aria-haspopup="dialog" :aria-expanded="showDateMenu">
            <span class="whitespace-nowrap">{{ dateRangeLabel }}</span>
            <Icon name="ion:calendar-outline" class="w-4 h-4 text-white/55 shrink-0" />
          </button>
          <div v-if="showDateMenu" class="absolute left-2 top-full mt-1 z-40 w-[340px] rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl shadow-xl p-3" @click.stop>
            <div class="flex flex-wrap gap-1.5 mb-3">
              <button v-for="p in datePresets" :key="p.id" type="button" class="px-2.5 py-1 rounded-md text-xs border transition-colors" :class="activePreset===p.id ? 'bg-[#5b4bb5]/30 border-[#7b6cf6]/50 text-white' : 'border-white/15 text-white/70 hover:bg-white/10'" @click="applyPreset(p.id)">{{ p.label }}</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <label class="text-[11px] text-white/55">From<input v-model="filters.from" type="date" class="mt-1 w-full rounded-lg border border-white/15 bg-white/10 px-2 py-1.5 text-xs text-white [color-scheme:dark]" /></label>
              <label class="text-[11px] text-white/55">To<input v-model="filters.to" type="date" class="mt-1 w-full rounded-lg border border-white/15 bg-white/10 px-2 py-1.5 text-xs text-white [color-scheme:dark]" /></label>
            </div>
            <div class="mt-3 flex justify-end"><button type="button" class="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/80 hover:bg-white/10" @click="showDateMenu=false">Close</button></div>
          </div>
        </div>
        <!-- STATUS -->
        <div class="xl:col-span-1 min-h-[64px] border-b md:border-r border-white/10 px-3 py-2 flex flex-col justify-center relative" ref="statusWrap">
          <div class="text-[10px] uppercase tracking-[0.12em] text-white/45 font-medium">STATUS</div>
          <button type="button" class="mt-1 flex items-center justify-between gap-2 w-full text-left text-sm text-white/90 hover:text-white" @click.stop="toggleMenu('status')" :aria-expanded="showStatusMenu">
            <span class="truncate">{{ statusLabel }}</span>
            <Icon name="lucide:chevron-down" class="w-4 h-4 text-white/55 shrink-0" />
          </button>
          <div v-if="showStatusMenu" class="absolute left-2 top-full mt-1 z-40 w-44 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-1 shadow-xl">
            <button v-for="opt in statusOptions" :key="opt.value" type="button" class="w-full text-left px-3 py-2 rounded text-sm hover:bg-white/10" :class="filters.status===opt.value ? 'text-[#9ecaff]' : 'text-white/80'" @click="filters.status=opt.value; showStatusMenu=false">{{ opt.label }}</button>
          </div>
        </div>
        <!-- Attendance Discrepancy -->
        <div class="xl:col-span-2 min-h-[64px] border-b xl:border-r border-white/10 px-3 py-2 flex items-center relative" ref="discWrap">
          <button type="button" class="flex items-center justify-between gap-2 w-full text-left text-sm text-white/85 hover:text-white" @click.stop="toggleMenu('disc')" :aria-expanded="showDiscMenu">
            <span class="truncate">{{ discrepancyLabel }}</span>
            <Icon name="lucide:chevron-down" class="w-4 h-4 text-white/55 shrink-0" />
          </button>
          <div v-if="showDiscMenu" class="absolute left-2 top-full mt-1 z-40 w-64 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-2 shadow-xl">
            <label v-for="opt in discrepancyOptions" :key="opt.value" class="flex items-center gap-2 px-2 py-2 rounded hover:bg-white/5 text-sm text-white/80 cursor-pointer">
              <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="filters.discrepancy.includes(opt.value)" @change="onDiscrepancyChange(opt.value, $event.target.checked)" />
              <span>{{ opt.label }}</span>
            </label>
          </div>
        </div>
        <!-- Department -->
        <div class="xl:col-span-2 min-h-[64px] border-b xl:border-r border-white/10 px-3 py-2 flex items-center relative" ref="deptWrap">
          <button type="button" class="flex items-center justify-between gap-2 w-full text-left text-sm text-white/85 hover:text-white" @click.stop="toggleMenu('dept')" :aria-expanded="showDeptMenu">
            <span class="truncate">{{ departmentLabel }}</span>
            <Icon name="lucide:chevron-down" class="w-4 h-4 text-white/55 shrink-0" />
          </button>
          <div v-if="showDeptMenu" class="absolute left-2 top-full mt-1 z-40 w-80 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-2 shadow-xl" @click.stop>
            <input v-model="deptSearch" type="text" placeholder="Search department" class="w-full mb-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none" />
            <div class="max-h-64 overflow-y-auto">
              <label class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm cursor-pointer">
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="!filters.department.length" @change="filters.department = []" />
                <span class="text-white/85">All Departments</span>
              </label>
              <label v-for="opt in filteredDepartmentOptions" :key="opt.value" class="flex items-start gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm cursor-pointer" :style="{ paddingLeft: `${8 + (opt.depth||0)*16}px` }">
                <input type="checkbox" class="h-4 w-4 mt-0.5 accent-[#5b4bb5] shrink-0" :checked="filters.department.includes(opt.value)" @change="toggleFilterList('department', opt.value)" />
                <span class="min-w-0">
                  <span class="block truncate" :class="opt.hasChildren ? 'text-white font-medium' : 'text-white/85'">{{ opt.label }}</span>
                  <span v-if="opt.parentName" class="block text-[11px] text-white/40 truncate">{{ opt.parentName }} / {{ opt.label }}</span>
                </span>
              </label>
              <div v-if="!filteredDepartmentOptions.length" class="px-2 py-3 text-xs text-white/45">No departments found</div>
            </div>
          </div>
        </div>
        <!-- Location -->
        <div class="xl:col-span-2 min-h-[64px] border-b xl:border-r border-white/10 px-3 py-2 flex items-center relative" ref="locWrap">
          <button type="button" class="flex items-center justify-between gap-2 w-full text-left text-sm text-white/85 hover:text-white" @click.stop="toggleMenu('loc')" :aria-expanded="showLocMenu">
            <span class="truncate">{{ locationLabel }}</span>
            <Icon name="lucide:chevron-down" class="w-4 h-4 text-white/55 shrink-0" />
          </button>
          <div v-if="showLocMenu" class="absolute left-2 top-full mt-1 z-40 w-64 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-2 shadow-xl">
            <div class="max-h-56 overflow-y-auto">
              <label class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm text-white/80 cursor-pointer">
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="!filters.location.length" @change="filters.location = []" />
                <span class="truncate">All Locations</span>
              </label>
              <label v-for="opt in locationOptions" :key="opt.value" class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/5 text-sm text-white/80 cursor-pointer">
                <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="filters.location.includes(opt.value)" @change="toggleFilterList('location', opt.value)" />
                <span class="truncate">{{ opt.label }}</span>
              </label>
            </div>
          </div>
        </div>
        <!-- Search -->
        <div class="xl:col-span-2 min-h-[64px] px-3 py-2 flex items-center gap-2">
          <div class="flex items-center gap-2 flex-1 min-w-0 text-white/70">
            <Icon name="lucide:search" class="w-4 h-4 text-white/45 shrink-0" />
            <input v-model="filters.search" type="text" placeholder="Search" class="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none" />
          </div>
          <button type="button" class="p-2 rounded-lg text-white/55 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed" :disabled="isDefaultFilters" aria-label="Clear all filters" title="Clear all filters" @click="clearFilters">
            <Icon name="lucide:filter-x" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div class="flex items-center gap-2 relative" data-sort-wrap>
          <button type="button" class="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10" aria-label="Sort" :aria-expanded="showSort" @click.stop="toggleMenu('sort')">
            <Icon name="lucide:arrow-down-up" class="w-5 h-5" />
          </button>
          <div v-if="showSort" class="absolute left-0 top-full mt-1 z-30 w-56 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-2 shadow-xl">
            <button v-for="opt in sortOptions" :key="opt.key" type="button" class="w-full text-left px-3 py-2 rounded text-sm text-white/80 hover:bg-white/10 flex items-center justify-between" @click="setSort(opt.key)">
              <span>{{ opt.label }}</span>
              <Icon v-if="sort.key===opt.key" :name="sort.dir==='asc' ? 'lucide:arrow-up' : 'lucide:arrow-down'" class="w-3.5 h-3.5 text-[#7bbcff]" />
            </button>
          </div>
          <button type="button" class="h-9 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-[#5b4bb5] text-white hover:brightness-110" :disabled="!selectedActionable.length" @click="openRegularize(selectedActionable)">Regularize</button>
          <button type="button" class="h-9 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed border border-white/20 bg-white/10 text-white/90 hover:bg-white/15" :disabled="!selectedActionable.length" @click="openCancel(selectedActionable)">Cancel Penalty</button>
        </div>
        <div class="text-xs text-white/60">Total : {{ total }}</div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto overflow-y-visible rounded-b-xl">
        <table class="w-full min-w-[1150px] text-sm border-separate border-spacing-0">
          <thead>
            <tr class="bg-white/5 text-[11px] uppercase tracking-wider text-white/65">
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium min-w-[170px]">
                <div class="flex items-center gap-2">
                  <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5]" :checked="allOnPageSelected" :indeterminate.prop="someOnPageSelected" aria-label="Select all on this page" @change="toggleAllOnPage" />
                  <span>Employee ID</span>
                </div>
              </th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium min-w-[180px]">Employee Name</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium">Incident Date</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium">Penalized On</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium">Status</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium">Location</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium">Department</th>
              <th scope="col" class="px-3 py-2.5 border-b border-r border-white/10 text-left font-medium whitespace-normal leading-tight">Attendance Discrepancy</th>
              <th scope="col" class="px-3 py-2.5 border-b border-white/10 text-left font-medium w-[72px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="loading">
              <tr v-for="i in 6" :key="'sk-'+i" class="animate-pulse">
                <td v-for="j in 9" :key="j" class="px-3 py-3 border-b border-r last:border-r-0 border-white/10"><div class="h-4 rounded bg-white/10"></div></td>
              </tr>
            </template>
            <tr v-else-if="loadError">
              <td colspan="9" class="px-4 py-10 text-center border-b border-white/10">
                <p class="text-white/75 mb-1">Could not load penalties</p>
                <p v-if="loadErrorStatus" class="text-xs text-white/45 mb-3">HTTP {{ loadErrorStatus }}</p>
                <button type="button" class="px-4 py-2 rounded-lg bg-[#5b4bb5] text-sm font-medium text-white hover:brightness-110" @click="fetchRows">Retry</button>
              </td>
            </tr>
            <tr v-else-if="!rows.length">
              <td colspan="9" class="px-4 py-10 text-center border-b border-white/10">
                <p class="text-white/60 mb-3">No penalties found for the selected filters.</p>
                <button type="button" class="text-sm text-[#9ecaff] hover:underline disabled:opacity-40" :disabled="isDefaultFilters" @click="clearFilters">Clear filters</button>
              </td>
            </tr>
            <template v-else>
            <tr v-for="row in rows" :key="row.id" class="hover:bg-white/5 transition-colors group">
              <td class="px-3 py-3 border-b border-r border-white/10 align-middle">
                <div class="flex items-center gap-2">
                  <input type="checkbox" class="h-4 w-4 accent-[#5b4bb5] disabled:opacity-40 disabled:cursor-not-allowed" :checked="selectedIds.includes(row.id)" :disabled="!isActionable(row)" :aria-label="`Select penalty for ${row.employeeName} on ${formatDate(row.incidentDate)}`" :title="!isActionable(row) ? (row.status==='Regularised' ? 'Already regularised' : 'Already cancelled') : ''" @change="toggleRow(row)" />
                  <span class="text-white/85 whitespace-nowrap">{{ row.employeeId }}</span>
                </div>
              </td>
              <td class="px-3 py-3 border-b border-r border-white/10 align-middle min-w-[180px]">
                <NuxtLink :to="employeeLink(row)" class="text-[#9ecaff] hover:underline block truncate max-w-[220px]" :title="row.employeeName">{{ row.employeeName }}</NuxtLink>
                <div class="text-xs text-white/45 truncate max-w-[220px]" :title="row.designation">{{ row.designation || '—' }}</div>
              </td>
              <td class="px-3 py-3 border-b border-r border-white/10 text-white/80 align-middle whitespace-nowrap">{{ formatDate(row.incidentDate) }}</td>
              <td class="px-3 py-3 border-b border-r border-white/10 text-white/80 align-middle whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7bbcff]" tabindex="0">{{ formatDate(row.penalizedOn) }}</td>
              <td class="px-3 py-3 border-b border-r border-white/10 align-middle">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap" :class="statusClass(row.status)">{{ row.status }}</span>
              </td>
              <td class="px-3 py-3 border-b border-r border-white/10 text-white/75 align-middle"><div class="truncate max-w-[120px]" :title="row.location">{{ row.location || '—' }}</div></td>
              <td class="px-3 py-3 border-b border-r border-white/10 text-white/75 align-middle"><div class="truncate max-w-[150px]" :title="row.department">{{ row.department || '—' }}</div></td>
              <td class="px-3 py-3 border-b border-r border-white/10 align-middle">
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/15 text-sky-200 border border-sky-400/20 whitespace-nowrap">{{ row.discrepancy }}</span>
              </td>
              <td class="px-3 py-3 border-b border-white/10 align-middle relative">
                <button type="button" class="p-1.5 rounded-lg text-white/55 hover:text-white hover:bg-white/10" :aria-label="`Actions for ${row.employeeName}, ${formatDate(row.incidentDate)}`" :aria-expanded="menuRowId===row.id" @click.stop="menuRowId = menuRowId===row.id ? null : row.id">
                  <Icon name="lucide:more-vertical" class="w-4 h-4" />
                </button>
                <div v-if="menuRowId===row.id" class="absolute right-2 top-full mt-1 z-30 w-44 rounded-lg border border-white/15 bg-[rgba(20,20,30,0.96)] backdrop-blur-xl p-1 shadow-xl" @click.stop>
                  <button type="button" class="w-full text-left px-3 py-2 rounded text-sm text-white/80 hover:bg-white/10 disabled:opacity-40" :disabled="!isActionable(row)" @click="openRegularize([row]); menuRowId=null">Regularize</button>
                  <button type="button" class="w-full text-left px-3 py-2 rounded text-sm text-white/80 hover:bg-white/10 disabled:opacity-40" :disabled="!isActionable(row)" @click="openCancel([row]); menuRowId=null">Cancel penalty</button>
                  <button type="button" class="w-full text-left px-3 py-2 rounded text-sm text-white/80 hover:bg-white/10" @click="openDetails(row); menuRowId=null">View details</button>
                </div>
              </td>
            </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Footer pagination -->
      <div class="flex flex-wrap items-center justify-end gap-3 px-4 py-3 text-xs text-white/60 border-t border-white/10">
        <span>{{ rangeStart }} to {{ rangeEnd }} of {{ total }}</span>
        <div class="flex items-center gap-1">
          <button class="p-1.5 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page<=1" aria-label="First page" @click="goPage(1)"><Icon name="lucide:chevrons-left" class="w-4 h-4" /></button>
          <button class="p-1.5 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page<=1" aria-label="Previous page" @click="goPage(page-1)"><Icon name="lucide:chevron-left" class="w-4 h-4" /></button>
          <span class="px-2">Page {{ page }} of {{ totalPages }}</span>
          <button class="p-1.5 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page>=totalPages" aria-label="Next page" @click="goPage(page+1)"><Icon name="lucide:chevron-right" class="w-4 h-4" /></button>
          <button class="p-1.5 rounded hover:bg-white/10 disabled:text-white/30" :disabled="page>=totalPages" aria-label="Last page" @click="goPage(totalPages)"><Icon name="lucide:chevrons-right" class="w-4 h-4" /></button>
        </div>
        <select v-model.number="pageSize" class="rounded border border-white/15 bg-white/10 px-2 py-1 text-white/80 [color-scheme:dark]" aria-label="Page size">
          <option :value="10">10</option><option :value="25">25</option><option :value="50">50</option>
        </select>
      </div>
    </div>

    <!-- Regularize modal -->
    <UiModal v-model="regularizeModal" title="Regularize Penalties" size="sm">
      <div class="space-y-4">
        <p class="text-sm text-white/80">{{ actionRows.length }} penalties will be regularised.</p>
        <label class="block text-xs text-white/55">Remark (optional)
          <textarea v-model="remark" rows="3" class="mt-1 w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white/85 focus:outline-none focus:border-white/30"></textarea>
        </label>
        <p v-if="actionError" class="text-xs text-red-300">{{ actionError }}</p>
      </div>
      <template #footer>
        <button type="button" class="px-4 py-2 rounded-lg border border-white/15 bg-white/10 text-sm text-white/85 hover:bg-white/15" @click="regularizeModal=false">Cancel</button>
        <button type="button" class="px-4 py-2 rounded-lg bg-[#5b4bb5] text-sm font-medium text-white hover:brightness-110 disabled:opacity-50" :disabled="actionLoading" @click="confirmRegularize">{{ actionLoading ? 'Processing...' : 'Confirm' }}</button>
      </template>
    </UiModal>

    <!-- Cancel penalty modal -->
    <UiModal v-model="cancelModal" title="Cancel Penalty" size="sm">
      <div class="space-y-4">
        <p class="text-sm text-white/80">{{ actionRows.length }} penalties will be cancelled and the deducted leave restored.</p>
        <label class="block text-xs text-white/55">Reason <span class="text-red-300">*</span>
          <textarea v-model="cancelReason" rows="3" class="mt-1 w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white/85 focus:outline-none focus:border-white/30" aria-required="true"></textarea>
        </label>
        <p v-if="actionError" class="text-xs text-red-300">{{ actionError }}</p>
      </div>
      <template #footer>
        <button type="button" class="px-4 py-2 rounded-lg border border-white/15 bg-white/10 text-sm text-white/85 hover:bg-white/15" @click="cancelModal=false">Cancel</button>
        <button type="button" class="px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50" :disabled="actionLoading" @click="confirmCancel">{{ actionLoading ? 'Processing...' : 'Confirm' }}</button>
      </template>
    </UiModal>

    <!-- Details panel -->
    <UiSidebarModal v-model="detailsOpen" title="Penalty Details" width="560px" :show-footer="false">
      <template #subtitle><span class="text-xs text-white/45">Incident and audit details</span></template>
      <div v-if="detailsRow" class="space-y-4 text-sm">
        <div class="grid grid-cols-2 gap-3">
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Employee</div><div class="text-white/90">{{ detailsRow?.employeeName || '—' }}</div><div class="text-xs text-white/50">{{ detailsRow?.employeeId || '—' }} · {{ detailsRow?.designation || '—' }}</div></div>
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Status</div><span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border" :class="statusClass(detailsRow?.status)">{{ detailsRow?.status || '—' }}</span></div>
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Incident Date</div><div class="text-white/85">{{ formatDate(detailsRow?.incidentDate) }}</div></div>
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Penalized On</div><div class="text-white/85">{{ formatDate(detailsRow?.penalizedOn) }}</div></div>
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Discrepancy</div><div class="text-white/85">{{ detailsRow?.discrepancy || '—' }}</div></div>
          <div><div class="text-[11px] uppercase tracking-wider text-white/45">Location / Dept</div><div class="text-white/85">{{ detailsRow?.location || '—' }}</div><div class="text-xs text-white/50">{{ detailsRow?.department || '—' }}</div></div>
        </div>
        <div class="rounded-lg border border-white/10 bg-white/5 p-3">
          <div class="text-[11px] uppercase tracking-wider text-white/45 mb-2">Policy / Audit</div>
          <div class="text-white/70 text-xs leading-relaxed">Penalty rule, deduction, buffer period, and audit trail are shown here when provided by the backend. Current incident: {{ detailsRow?.discrepancy || '—' }} on {{ formatDate(detailsRow?.incidentDate) }}.</div>
        </div>
      </div>
    </UiSidebarModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useDepartmentStore } from '~/stores/organization/department.store'
import { useLocationStore } from '~/stores/organization/location.store'
import { useAuthStore } from '~/stores/shared/auth.store'

definePageMeta({ layout: 'organization' })

const route = useRoute()
const authStore = useAuthStore()
const departmentStore = useDepartmentStore()
const locationStore = useLocationStore()
const toast = useToast()
const { $api } = useNuxtApp()

const DEFAULT_DATE_RANGE_PRESET = 'this_month' // config: today | previous_month | this_month | last_7 | last_30
const today = new Date()
const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1)
const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0)
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const defaultDateRange = () => {
  const now = new Date()
  if (DEFAULT_DATE_RANGE_PRESET === 'today') return { from: iso(now), to: iso(now) }
  if (DEFAULT_DATE_RANGE_PRESET === 'this_month') return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(new Date(now.getFullYear(), now.getMonth()+1, 0)) }
  if (DEFAULT_DATE_RANGE_PRESET === 'last_7') { const f = new Date(now); f.setDate(f.getDate()-6); return { from: iso(f), to: iso(now) } }
  if (DEFAULT_DATE_RANGE_PRESET === 'last_30') { const f = new Date(now); f.setDate(f.getDate()-29); return { from: iso(f), to: iso(now) } }
  return { from: iso(new Date(now.getFullYear(), now.getMonth()-1, 1)), to: iso(new Date(now.getFullYear(), now.getMonth(), 0)) }
}
const defaultFilters = () => ({ ...defaultDateRange(), status: 'ALL', discrepancy: [], department: [], location: [], search: '' })

const filters = reactive(defaultFilters())
const rows = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)
const loadError = ref('')
const loadErrorStatus = ref(null)
const selectedIds = ref([])
const menuRowId = ref(null)
const showSort = ref(false)
const showDateMenu = ref(false)
const showStatusMenu = ref(false)
const showDiscMenu = ref(false)
const showDeptMenu = ref(false)
const showLocMenu = ref(false)
const dateWrap = ref(null)
const statusWrap = ref(null)
const discWrap = ref(null)
const deptWrap = ref(null)
const locWrap = ref(null)
const deptSearch = ref('')
const sort = reactive({ key: 'incident_date', dir: 'desc' })
const activePreset = ref(DEFAULT_DATE_RANGE_PRESET)

const regularizeModal = ref(false)
const cancelModal = ref(false)
const detailsOpen = ref(false)
const detailsRow = ref(null)
const actionRows = ref([])
const remark = ref('')
const cancelReason = ref('')
const actionError = ref('')
const actionLoading = ref(false)

const statusOptions = [
  { label: 'All', value: 'ALL' },
  { label: 'Penalised', value: 'PENALISED' },
  { label: 'Regularised', value: 'REGULARISED' },
  { label: 'Cancelled', value: 'CANCELLED' },
]
const discrepancyOptions = ['No attendance','Late arrival','Early leaving','Work hours shortage','Missing attendance logs'].map(v=>({label:v,value:v}))
const sortOptions = [
  { key:'incident_date', label:'Incident date' }, { key:'penalized_on', label:'Penalized on' }, { key:'employee_name', label:'Employee name' },
  { key:'employee_id', label:'Employee ID' }, { key:'department', label:'Department' }, { key:'location', label:'Location' },
]
const datePresets = [{id:'today',label:'Today'},{id:'this_month',label:'This month'},{id:'previous_month',label:'Last month'},{id:'last_7',label:'Last 7 days'},{id:'last_30',label:'Last 30 days'},{id:'custom',label:'Custom'}]

const departmentOptions = computed(() => {
  const raw = (departmentStore.department_select || []).map(d => {
    const rawLabel = d.label || d.name || ''
    const clean = rawLabel.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*>>\s*/g, ' / ').trim()
    const name = clean.includes(' / ') ? clean.split(' / ').pop().trim() : clean
    return { id: d.value || d.id, name, clean, parent_id: d.parent_id || null }
  }).filter(d => d.clean)
  const byId = new Map(raw.map(d => [d.id, d]))
  // build depth and parent name
  const depthOf = (d, seen=new Set()) => {
    if (!d?.parent_id || seen.has(d.id)) return 0
    seen.add(d.id)
    const p = byId.get(d.parent_id)
    return p ? 1 + depthOf(p, seen) : 0
  }
  const nodes = raw.map(d => {
    const parent = d.parent_id ? byId.get(d.parent_id) : null
    return {
      value: d.clean,
      label: d.name,
      fullLabel: d.clean,
      parentName: parent?.name || null,
      depth: Math.min(depthOf(d), 3),
      hasChildren: raw.some(x => x.parent_id === d.id),
    }
  })
  // sort: parent then children, preserve natural order
  nodes.sort((a,b) => {
    const ap = a.fullLabel.toLowerCase(); const bp = b.fullLabel.toLowerCase();
    return ap.localeCompare(bp)
  })
  return nodes
})
const locationOptions = computed(() => {
  const fromStore = (locationStore.locations || []).map(loc => {
    const parts = [loc.name, loc.city, loc.formattedAddress || loc.formatted_address, loc.address1 || loc.address_1].map(v=>String(v||'').trim()).filter(Boolean)
    const seen = new Set(); const label = parts.filter(p=>{const k=p.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true;}).join(', ') || (loc.isHeadquarters||loc.is_headquarters?'Headquarters':'')
    return label ? {label, value: label} : null
  }).filter(Boolean)
  const map = new Map(fromStore.map(o=>[o.value,o]))
  rows.value.forEach(r=>{ if(r.location && !map.has(r.location)) map.set(r.location,{label:r.location,value:r.location}) })
  return [...map.values()]
})

const isDefaultFilters = computed(() => {
  const d = defaultFilters()
  return filters.from===d.from && filters.to===d.to && filters.status===d.status && !filters.discrepancy.length && !filters.department.length && !filters.location.length && !filters.search
})
const dateRangeLabel = computed(() => `${formatDate(filters.from)} - ${formatDate(filters.to)}`)
const statusLabel = computed(() => statusOptions.find(o=>o.value===filters.status)?.label || 'All')
const discrepancyLabel = computed(() => filters.discrepancy.length ? (filters.discrepancy.length===1 ? filters.discrepancy[0] : `Attendance Discrepancy (${filters.discrepancy.length})`) : 'Attendance Discrepancy')
const departmentLabel = computed(() => filters.department.length ? `Department (${filters.department.length})` : 'All Departments')
const locationLabel = computed(() => filters.location.length ? `Location (${filters.location.length})` : 'All Locations')
const filteredDepartmentOptions = computed(() => {
  const q = deptSearch.value.trim().toLowerCase()
  return departmentOptions.value.filter(o => !q || o.fullLabel.toLowerCase().includes(q) || o.label.toLowerCase().includes(q) || String(o.parentName||'').toLowerCase().includes(q))
})
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value || 1)))
const rangeStart = computed(() => total.value ? (page.value - 1) * pageSize.value + 1 : 0)
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, total.value))
const isActionable = (row) => row.status === 'Penalised'
const selectedActionable = computed(() => rows.value.filter(r => selectedIds.value.includes(r.id) && isActionable(r)))
const allOnPageSelected = computed(() => {
  const actionable = rows.value.filter(isActionable)
  return actionable.length > 0 && actionable.every(r => selectedIds.value.includes(r.id))
})
const someOnPageSelected = computed(() => {
  const actionable = rows.value.filter(isActionable)
  const count = actionable.filter(r => selectedIds.value.includes(r.id)).length
  return count > 0 && count < actionable.length
})

function formatDate(v) {
  if (!v) return '—'
  const d = new Date(String(v).length<=10 ? v+'T00:00:00' : v)
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
}
function daysBetween(from, to) {
  if (!from || !to) return 0
  const a = new Date(`${from}T00:00:00`)
  const b = new Date(`${to}T00:00:00`)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  return Math.round(Math.abs(b.getTime() - a.getTime()) / 86400000)
}
function statusClass(s) {
  if (s==='Penalised') return 'bg-amber-500/15 text-amber-300 border-amber-400/25'
  if (s==='Regularised') return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
  return 'bg-red-500/15 text-red-300 border-red-400/25'
}
function employeeLink(row) { return `/organization/${route.params.organization}/employees?employee_id=${row.employeeDbId || ''}` }
function goPage(p) { page.value = Math.min(totalPages.value, Math.max(1, p)); fetchRows() }
function toggleRow(row) { if (!isActionable(row)) return; const i = selectedIds.value.indexOf(row.id); if (i===-1) selectedIds.value.push(row.id); else selectedIds.value.splice(i,1) }
function toggleAllOnPage() {
  const actionable = rows.value.filter(isActionable).map(r=>r.id)
  if (allOnPageSelected.value) selectedIds.value = selectedIds.value.filter(id=>!actionable.includes(id))
  else actionable.forEach(id=>{ if(!selectedIds.value.includes(id)) selectedIds.value.push(id) })
}
function setSort(key) { sort.dir = sort.key===key && sort.dir==='desc' ? 'asc' : 'desc'; sort.key = key; showSort.value = false; page.value=1; fetchRows() }
function clearFilters() { Object.assign(filters, defaultFilters()); activePreset.value=DEFAULT_DATE_RANGE_PRESET; page.value=1; selectedIds.value=[]; fetchRows() }
function applyPreset(id) {
  activePreset.value = id
  const now = new Date()
  if (id==='today') { filters.from = iso(now); filters.to = iso(now) }
  if (id==='this_month') { filters.from = iso(new Date(now.getFullYear(), now.getMonth(), 1)); filters.to = iso(new Date(now.getFullYear(), now.getMonth()+1, 0)) }
  if (id==='previous_month') { filters.from = iso(new Date(now.getFullYear(), now.getMonth()-1, 1)); filters.to = iso(new Date(now.getFullYear(), now.getMonth(), 0)) }
  if (id==='last_7') { const f = new Date(now); f.setDate(f.getDate()-6); filters.from = iso(f); filters.to = iso(now) }
  if (id==='last_30') { const f = new Date(now); f.setDate(f.getDate()-29); filters.from = iso(f); filters.to = iso(now) }
  if (id!=='custom') showDateMenu.value=false
}


async function fetchRows() {
  loading.value = true; loadError.value = ''; loadErrorStatus.value = null
  const params = {
    from: filters.from, to: filters.to, status: filters.status,
    discrepancy: filters.discrepancy.join(','), department: filters.department.join(','), location: filters.location.join(','),
    search: filters.search.trim(), sort: `${sort.key}:${sort.dir}`, page: page.value, pageSize: pageSize.value,
  }
  try {
    const { data } = await $api.get('/attendance/penalties', { params })
    rows.value = Array.isArray(data?.rows) ? data.rows : []
    total.value = Number(data?.total ?? rows.value.length)
  } catch (e) {
    const status = e?.response?.status
    loadErrorStatus.value = status || null
    rows.value = []; total.value = 0
    if (status === 404) loadError.value = 'Penalties endpoint not found (404). Restart/check API gateway route registration.'
    else if (status === 401 || status === 403) loadError.value = 'You do not have access to load penalties.'
    else loadError.value = 'Could not load penalties'
    if (import.meta.dev) console.error('[penalties] list failed', { url: '/attendance/penalties', status, params, error: e?.response?.data || e?.message })
    toast?.error?.({ title: loadError.value, message: e?.response?.data?.error || e?.message || 'Request failed', timeout: 3000 })
  } finally {
    loading.value = false
  }
}

let searchTimer
watch(() => filters.search, () => { clearTimeout(searchTimer); searchTimer = setTimeout(()=>{ page.value=1; selectedIds.value=[]; fetchRows() }, 300) })
watch([() => filters.from, () => filters.to, () => filters.status, () => filters.department, () => filters.location], () => { page.value=1; selectedIds.value=[]; fetchRows() }, { deep: true })
watch(() => filters.discrepancy, (val) => {
  if (val && val.length && daysBetween(filters.from, filters.to) < 7) {
    toast?.error?.({ title: 'Select date range', message: 'Please select at least 7 days to view discrepancy data.', timeout: 3500 })
    filters.discrepancy = []
    return
  }
  page.value = 1; selectedIds.value=[]
  fetchRows()
}, { deep: true })
watch(pageSize, () => { page.value=1; fetchRows() })

function openRegularize(targetRows) { actionRows.value = targetRows.filter(isActionable); remark.value=''; actionError.value=''; regularizeModal.value=true }
function openCancel(targetRows) { actionRows.value = targetRows.filter(isActionable); cancelReason.value=''; actionError.value=''; cancelModal.value=true }
function openDetails(row) { detailsRow.value=row; detailsOpen.value=true }
function toggleMenu(name) {
  const state = { sort: showSort, status: showStatusMenu, disc: showDiscMenu, dept: showDeptMenu, loc: showLocMenu }
  Object.entries(state).forEach(([k, r]) => { r.value = k === name ? !r.value : false })
}
function toggleFilterList(key, value) {
  const arr = filters[key]
  if (!Array.isArray(arr)) return
  const i = arr.indexOf(value)
  if (i === -1) arr.push(value)
  else arr.splice(i, 1)
}
function onDiscrepancyChange(val, checked) {
  const next = checked ? [...new Set([...filters.discrepancy, val])] : filters.discrepancy.filter(v=>v!==val)
  if (next.length && daysBetween(filters.from, filters.to) < 7) {
    toast?.error?.({ title: 'Select date range', message: 'Please select at least 7 days to view discrepancy data.', timeout: 3500 })
    return
  }
  filters.discrepancy = next
}

async function confirmRegularize() {
  if (!actionRows.value.length) return
  actionLoading.value = true; actionError.value = ''
  try {
    await $api.post('/attendance/penalties/regularize', { penaltyIds: actionRows.value.map(r=>r.id), remark: remark.value })
    toast.success({ title: 'Regularized', message: `${actionRows.value.length} penalties regularised`, timeout: 3000 })
    regularizeModal.value = false; selectedIds.value = []; await fetchRows()
  } catch (e) {
    actionError.value = e?.response?.data?.error || e?.message || 'Failed to regularize penalties'
    toast.error({ title: 'Error', message: actionError.value, timeout: 3000 })
  } finally { actionLoading.value = false }
}
async function confirmCancel() {
  if (!actionRows.value.length) return
  if (!cancelReason.value.trim()) { actionError.value = 'Reason is required'; return }
  actionLoading.value = true; actionError.value = ''
  try {
    await $api.post('/attendance/penalties/cancel', { penaltyIds: actionRows.value.map(r=>r.id), reason: cancelReason.value.trim() })
    toast.success({ title: 'Cancelled', message: `${actionRows.value.length} penalties cancelled`, timeout: 3000 })
    cancelModal.value = false; selectedIds.value = []; await fetchRows()
  } catch (e) {
    actionError.value = e?.response?.data?.error || e?.message || 'Failed to cancel penalties'
    toast.error({ title: 'Error', message: actionError.value, timeout: 3000 })
  } finally { actionLoading.value = false }
}

function onDoc(e) {
  const pairs = [[showDateMenu,dateWrap],[showStatusMenu,statusWrap],[showDiscMenu,discWrap],[showDeptMenu,deptWrap],[showLocMenu,locWrap]]
  pairs.forEach(([flag, wrap]) => { if (flag.value && wrap.value && !wrap.value.contains(e.target)) flag.value = false })
  const sortWrap = document.querySelector('[data-sort-wrap]')
  if (showSort.value && sortWrap && !sortWrap.contains(e.target)) showSort.value = false
  if (menuRowId.value) menuRowId.value = null
}
onMounted(async () => {
  document.addEventListener('click', onDoc)
  if (authStore.organization) {
    departmentStore.organization_id = authStore.organization
    locationStore.organization_id = authStore.organization
    await Promise.allSettled([departmentStore.fetchAllDepartments(), locationStore.fetchLocations()])
  }
  fetchRows()
})
onBeforeUnmount(() => document.removeEventListener('click', onDoc))
</script>
