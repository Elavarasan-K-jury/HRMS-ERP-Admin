<template>
  <UiSidebarModal v-model="open" width="min(1280px, 100vw)" :show-footer="editMode" @close="onModalClose">
    <template #title>
      <input v-if="editMode" v-model="form.name" data-testid="policy-name-input" class="px-3 py-2 rounded-lg border border-white/15 bg-white/10 text-sm text-white/85 min-w-[220px] max-w-full" placeholder="Policy name" />
      <div v-else class="px-3 py-2 rounded-lg border border-white/15 bg-white/10 text-sm text-white/85 min-w-[220px] max-w-full truncate">{{ form.name || 'Penalization Policy' }}</div>
    </template>
    <template #subtitle><span class="text-xs text-white/45">Penalization policy details</span></template>
    <template #footer>
      <PolicyFormActions v-if="editMode" :saving="saving" :can-save="canSave" :save-disabled-reason="saveDisabledReason" @save="save" @cancel="requestCancel" />
    </template>

    <div class="flex flex-col gap-4 pb-20" data-testid="penalization-policy-view">
      <p v-if="formError" class="text-xs text-red-400" data-testid="policy-form-error">{{ formError }}</p>
      <div v-if="loading" class="grid grid-cols-1 xl:grid-cols-[240px_minmax(0,1fr)] gap-6">
        <div class="space-y-2"><div v-for="i in 4" :key="i" class="h-12 rounded-lg bg-white/10 animate-pulse" /></div>
        <div class="space-y-4"><div v-for="i in 2" :key="i" class="h-40 rounded-xl bg-white/10 animate-pulse" /></div>
      </div>
      <div v-else-if="notFound" class="rounded-xl border border-white/15 bg-white/10 p-8 text-center"><p class="text-white/80 font-medium">Policy not found</p></div>

      <div v-else class="grid grid-cols-1 xl:grid-cols-[240px_minmax(0,1fr)] gap-6">
        <nav class="xl:sticky xl:top-0 self-start" role="tablist" aria-orientation="vertical" aria-label="Policy sections" @keydown="onNavKeydown">
          <button v-for="(item, idx) in navItems" :key="item.id" :ref="el => navRefs[idx]=el" role="tab" :aria-selected="activeSection===item.id" :tabindex="activeSection===item.id ? 0 : -1" type="button"
            class="w-full flex items-center gap-4 px-3 text-left transition-colors rounded-md" :class="[item.id==='basic' ? 'h-12 mb-3' : 'h-[52px]', activeSection===item.id ? 'bg-white/10 text-[#4aff7a]' : 'text-white/80 hover:bg-white/5']" @click="selectSection(item.id)">
            <Icon :name="item.icon" class="w-[22px] h-[22px] shrink-0" :class="activeSection===item.id ? 'text-[#4aff7a]' : 'text-white/55'" />
            <span class="text-sm">{{ item.label }}</span>
          </button>
        </nav>

        <div class="min-w-0" :class="activeSection==='WORK_HOURS_SHORTAGE' ? 'grid grid-cols-1 2xl:grid-cols-[minmax(0,640px)_minmax(280px,320px)] gap-6' : 'max-w-[640px]'">
          <div class="min-w-0">
            <!-- Basic -->
            <section v-if="activeSection==='basic'" role="tabpanel" class="flex flex-col gap-6">
              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
                <div class="px-4 py-3 bg-white/10 border-b border-white/10"><h3 class="text-[15px] font-semibold text-white/90">Policy effective date</h3></div>
                <div class="p-4">
                  <label class="block text-sm text-white/85 mb-2">Effective from</label>
                  <input v-model="form.effectiveFrom" type="date" :readonly="readOnly" :aria-readonly="readOnly?'true':undefined" class="w-[180px] h-[39px] rounded-lg border border-white/15 bg-white/10 px-3 text-sm text-white/85 [color-scheme:dark]" />
                  <p class="text-[13px] text-white/55 mt-7">Signifies the date from which the new penalisation policy will be effective for employees</p>
                </div>
              </div>
              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
                <button type="button" class="w-full px-4 py-3 bg-white/10 border-b border-white/10 flex items-center justify-between text-left" :aria-expanded="deductionOpen" aria-controls="pp-deduction-body" @click="deductionOpen=!deductionOpen">
                  <h3 class="text-[15px] font-semibold text-white/90">Penalty deduction &amp; buffer period</h3>
                  <Icon :name="deductionOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4 text-white/60" />
                </button>
                <div v-show="deductionOpen" id="pp-deduction-body" class="p-4">
                  <div class="text-[15px] font-semibold text-white/90">How are penalties deducted ?</div>
                  <div class="mt-6 space-y-7" role="radiogroup" aria-label="Penalty deduction mode">
                    <label class="flex items-start gap-3" :class="readOnly ? 'cursor-default' : 'cursor-pointer'">
                      <input type="radio" value="LOSS_OF_PAY" v-model="form.deductionMode" :disabled="readOnly" class="pp-radio mt-0.5" />
                      <div><div class="text-sm text-white/90">Loss of pay</div><div class="text-[13px] text-white/55">Consider all penalties as loss of pay</div></div>
                    </label>
                    <label class="flex items-start gap-3" :class="readOnly ? 'cursor-default' : 'cursor-pointer'">
                      <input type="radio" value="PAID_LEAVE" v-model="form.deductionMode" :disabled="readOnly" class="pp-radio mt-0.5" />
                      <div><div class="text-sm text-white/90">Paid leave</div><div class="text-[13px] text-white/55">Penalties are deducted from paid leave followed by unpaid leave</div></div>
                    </label>
                  </div>
                  <div class="mt-7 text-[15px] font-semibold text-white/90">How many day(s) after the incident, should the penalty be applied ? (Buffer period)</div>
                  <div class="mt-3 flex items-center gap-2"><input v-model.number="form.bufferDays" type="number" min="0" :readonly="readOnly" :aria-readonly="readOnly?'true':undefined" class="w-[64px] h-[34px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm text-white/85" /><span class="text-sm text-white/85">day(s)</span></div>
                </div>
              </div>
            </section>

            <!-- No attendance -->
            <section v-else-if="activeSection==='NO_ATTENDANCE'" role="tabpanel" class="flex flex-col gap-6">
              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
                <div class="px-4 py-3 bg-white/10 border-b border-white/10 flex items-start justify-between gap-4">
                  <div><h3 class="text-[15px] font-semibold text-white/90">No attendance</h3><p class="text-[13px] text-white/55 mt-0.5">Penalise when employees don't have any attendance logs</p></div>
                  <UiSwitch v-model="na.enabled" color="#4aff7a" size="sm" :disabled="readOnly" aria-label="Enable No attendance penalty" />
                </div>
                <div class="p-4" :class="!na.enabled && 'opacity-50'">
                  <div class="space-y-7 text-sm text-white/85">
                    <div>
                      <div class="flex flex-wrap items-center gap-2"><span>Deduct</span><input v-model.number="na.deductDays" type="number" min="0.5" step="0.5" :disabled="readOnly || !na.enabled" class="w-[60px] h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm text-white/85 disabled:opacity-60" /><span>day(s) leave for every day of no attendance</span></div>
                      <p class="text-[13px] text-white/55 mt-3">Monthly/Weekly cycle does not apply. Employees will be penalised post buffer period</p>
                    </div>
                    <label class="flex flex-wrap items-center gap-x-2 gap-y-2"><input type="checkbox" v-model="na.workingLessThan.enabled" :disabled="readOnly || !na.enabled" class="h-5 w-5 rounded bg-white/10 accent-[#4aff7a]" /><span>Employee working less than</span><input v-model.number="na.workingLessThan.value" type="number" min="0" step="0.5" :disabled="readOnly || !na.enabled || !na.workingLessThan.enabled" class="w-[64px] h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm disabled:opacity-50" /><select v-model="na.workingLessThan.hoursType" :disabled="readOnly || !na.enabled || !na.workingLessThan.enabled" class="h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm [color-scheme:dark] disabled:opacity-50"><option value="EFFECTIVE">Effective Hours</option><option value="GROSS">Gross Hours</option></select><span>will be considered as no show</span></label>
                    <div>
                      <label class="flex flex-wrap items-center gap-x-2 gap-y-2"><input type="checkbox" v-model="na.adjoiningHoliday.enabled" :disabled="readOnly || !na.enabled" class="h-5 w-5 rounded bg-white/10 accent-[#4aff7a]" /><span>Penalise adjoining holiday, if</span><select v-model="na.adjoiningHoliday.condition" :disabled="readOnly || !na.enabled || !na.adjoiningHoliday.enabled" class="h-[32px] max-w-full rounded-lg border border-white/15 bg-white/10 px-2 text-sm [color-scheme:dark] disabled:opacity-50"><option value="SANDWICHED">Holiday is sandwiched between two no-attendance days.</option><option value="ADJACENT">Holiday is adjacent to a no-attendance day.</option></select></label>
                      <div class="mt-2 pl-7 flex flex-wrap items-center gap-2"><span>and no-attendance calendar days exceed</span><input v-model.number="na.adjoiningHoliday.exceedDays" type="number" min="0" step="1" :disabled="readOnly || !na.enabled || !na.adjoiningHoliday.enabled" class="w-[64px] h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm disabled:opacity-50" /><span>days</span></div>
                    </div>
                    <div>
                      <label class="flex flex-wrap items-center gap-x-2 gap-y-2"><input type="checkbox" v-model="na.adjoiningWeekOff.enabled" :disabled="readOnly || !na.enabled" class="h-5 w-5 rounded bg-white/10 accent-[#4aff7a]" /><span>Penalise adjoining week-off, if</span><select v-model="na.adjoiningWeekOff.condition" :disabled="readOnly || !na.enabled || !na.adjoiningWeekOff.enabled" class="h-[32px] max-w-full rounded-lg border border-white/15 bg-white/10 px-2 text-sm [color-scheme:dark] disabled:opacity-50"><option value="SANDWICHED">Week-off is sandwiched between two no-attendance days.</option><option value="ADJACENT">Week-off is adjacent to a no-attendance day.</option></select></label>
                      <div class="mt-2 pl-7 flex flex-wrap items-center gap-2"><span>and no-attendance calendar days exceed</span><input v-model.number="na.adjoiningWeekOff.exceedDays" type="number" min="0" step="1" :disabled="readOnly || !na.enabled || !na.adjoiningWeekOff.enabled" class="w-[64px] h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm disabled:opacity-50" /><span>days</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- Work hours shortage -->
            <section v-else-if="activeSection==='WORK_HOURS_SHORTAGE'" role="tabpanel" class="flex flex-col gap-6">
              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
                <div class="px-4 py-3 bg-white/10 border-b border-white/10 flex items-start justify-between gap-4">
                  <div><h3 class="text-[15px] font-semibold text-white/90">Work hours shortage</h3><p class="text-[13px] text-white/55 mt-0.5">Penalise employees for having shortage of work hours</p></div>
                  <UiSwitch v-model="wh.enabled" color="#4aff7a" size="sm" :disabled="readOnly" aria-label="Enable work hours shortage penalty" />
                </div>
                <div class="p-4 space-y-7" :class="!wh.enabled && 'opacity-50'">
                  <div class="flex flex-wrap items-center gap-2 text-sm text-white/85">
                    <span>Deduct leave for the shortage of</span>
                    <select v-model="wh.hoursType" :disabled="readOnly || !wh.enabled" class="h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm [color-scheme:dark] disabled:opacity-50"><option value="GROSS">Gross Hours</option><option value="EFFECTIVE">Effective Hours</option></select>
                    <span>on</span>
                    <select v-model="wh.cycle" :disabled="readOnly || !wh.enabled" class="h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm [color-scheme:dark] disabled:opacity-50"><option value="DAY">Day</option><option value="WEEK">Week</option><option value="MONTH">Month</option></select>
                  </div>
                  <p class="text-sm text-white/85">If average {{ hoursLabel }} hours in a {{ cycleLabel }} is less than shift hours, deduct leave as per policy below:</p>

                  <div class="rounded-lg border border-white/15 overflow-hidden">
                    <div class="grid grid-cols-[minmax(0,1fr)_150px_70px] bg-white/10 border-b border-white/15 text-[11px] uppercase tracking-wider text-white/55">
                      <div class="px-3 py-2">Average {{ hoursLabelUpper }} hours in a {{ cycleLabelUpper }}</div>
                      <div class="px-3 py-2">Leave deduction</div>
                      <div class="px-3 py-2">Actions</div>
                    </div>
                    <div v-for="(slab, i) in wh.slabs" :key="i" class="grid grid-cols-[minmax(0,1fr)_150px_70px] border-b border-white/10 last:border-b-0 items-center min-h-[52px]">
                      <div class="px-3 py-2 flex flex-wrap items-center gap-2 text-sm text-white/85">
                        <span>Less than</span>
                        <div class="inline-flex rounded-lg border border-white/15 overflow-hidden"><input v-model.number="slab.lessThanPercent" type="number" min="0" max="100" step="0.01" :disabled="readOnly || !wh.enabled" class="w-[64px] h-[30px] bg-white/10 px-2 text-sm text-white/85 outline-none disabled:opacity-50" /><span class="px-2 h-[30px] inline-flex items-center bg-white/5 text-white/60 text-sm border-l border-white/15">%</span></div>
                        <span>of shift hours</span>
                      </div>
                      <div class="px-3 py-2">
                        <div class="inline-flex rounded-lg border border-white/15 overflow-hidden"><input v-model.number="slab.deductDays" type="number" min="0" step="0.5" :disabled="readOnly || !wh.enabled" class="w-[56px] h-[30px] bg-white/10 px-2 text-sm text-white/85 outline-none disabled:opacity-50" /><span class="px-2 h-[30px] inline-flex items-center bg-white/5 text-white/60 text-sm border-l border-white/15">day(s)</span></div>
                      </div>
                      <div class="px-3 py-2">
                        <button v-if="!readOnly" type="button" class="p-1.5 rounded-lg text-white/55 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-40" :disabled="!wh.enabled" @click="removeSlab(i)" :aria-label="`Remove condition: less than ${slab.lessThanPercent}% of shift hours`"><Icon name="lucide:trash-2" class="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                  <div v-if="!readOnly" class="flex"><button type="button" class="text-sm text-[#4aff7a] hover:underline disabled:opacity-40" :disabled="!wh.enabled" @click="addSlab">+ Add condition</button></div>
                  <div class="flex items-start gap-2 text-sm text-[#a99ff0]"><Icon name="lucide:info" class="w-4 h-4 mt-0.5 shrink-0" /><span>Having difficulty in calculating percentage? Use our percentage converter on the right</span></div>
                </div>
              </div>

              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden" :class="!wh.enabled && 'opacity-50'">
                <button type="button" class="w-full px-4 py-3 bg-white/10 border-b border-white/10 flex items-center justify-between text-left" :aria-expanded="additionalOpen" aria-controls="pp-additional" @click="additionalOpen=!additionalOpen">
                  <h3 class="text-[15px] font-semibold text-white/90">Additional settings</h3>
                  <Icon :name="additionalOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="w-4 h-4 text-white/60" />
                </button>
                <div v-show="additionalOpen" id="pp-additional" class="p-4 space-y-5">
                  <label class="flex items-start gap-3 text-sm text-white/80"><input type="checkbox" v-model="wh.additional.ignoreOutsideShift" :disabled="readOnly || !wh.enabled" class="mt-0.5 h-4 w-4 rounded bg-white/10 accent-[#4aff7a]" /><span>Don't consider attendance hours outside shift timings for penalisation</span></label>
                  <label class="flex items-start gap-3 text-sm text-white/80"><input type="checkbox" v-model="wh.additional.penaliseMissingLogs" :disabled="readOnly || !wh.enabled" class="mt-0.5 h-4 w-4 rounded bg-white/10 accent-[#4aff7a]" /><span>Penalise employee for any shortage in work hours caused by missing logs</span></label>
                </div>
              </div>
            </section>

            <section v-else role="tabpanel" class="flex flex-col gap-6">
              <div class="rounded-xl border border-white/15 bg-white/10 backdrop-blur-2xl overflow-hidden">
                <div class="px-4 py-3 bg-white/10 border-b border-white/10 flex items-start justify-between gap-4">
                  <div><h3 class="text-[15px] font-semibold text-white/90">{{ activeReasonLabel }}</h3><p class="text-[13px] text-white/55 mt-0.5">Configure penalization for {{ activeReasonLabel.toLowerCase() }}</p></div>
                  <UiSwitch v-if="form.rules[activeSection]" v-model="form.rules[activeSection].enabled" color="#4aff7a" size="sm" :disabled="readOnly" :aria-label="`Enable ${activeReasonLabel} penalty`" />
                </div>
                <div class="p-4 text-sm text-white/75">
                  {{ form.rules?.[activeSection]?.enabled ? 'Penalization is enabled for this reason. Detailed rules can be configured here.' : `No penalization for ${activeReasonLabel.toLowerCase()}` }}
                </div>
              </div>
            </section>
          </div>

          <!-- Help column -->
          <aside v-if="activeSection==='WORK_HOURS_SHORTAGE'" class="xl:border-l xl:border-white/10 xl:pl-6 space-y-7">
            <div>
              <h4 class="text-[15px] font-medium text-white/90 mb-2">What is shortage of work hours?</h4>
              <p class="text-sm text-white/60 leading-relaxed">This refers to a situation in which the employees have not completed their expected work hours</p>
            </div>
            <div>
              <h4 class="text-[15px] font-medium text-white/90 mb-2">Work hours to percentage converter</h4>
              <p class="text-sm text-white/60 leading-relaxed mb-4">Use this tool to convert your expected hours in percentages for a specific duration.</p>
              <div class="flex flex-wrap items-center gap-2 text-sm text-white/80 mb-4">
                <input v-model.number="converter.expected" type="number" min="0" step="0.5" class="w-[60px] h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm text-white/85" />
                <span>hours are expected in a</span>
                <select v-model="converter.period" class="h-[32px] rounded-lg border border-white/15 bg-white/10 px-2 text-sm text-white/85 [color-scheme:dark]"><option value="DAY">Day</option><option value="WEEK">Week</option><option value="MONTH">Month</option></select>
              </div>
              <div class="rounded-lg border border-white/15 overflow-hidden">
                <div class="grid grid-cols-2 bg-white/10 border-b border-white/15 text-[11px] uppercase tracking-wider text-white/55">
                  <div class="px-3 py-2">Shift hours per {{ converter.period.toLowerCase() }}</div>
                  <div class="px-3 py-2">Percentage</div>
                </div>
                <div class="grid grid-cols-2 items-center min-h-[48px]">
                  <div class="px-3 py-2"><div class="inline-flex rounded-lg border border-white/15 overflow-hidden"><input v-model.number="converter.shiftHours" type="number" min="0" step="0.5" class="w-[56px] h-[30px] bg-white/10 px-2 text-sm text-white/85 outline-none" /><span class="px-2 h-[30px] inline-flex items-center bg-white/5 text-white/60 text-sm border-l border-white/15">hours</span></div></div>
                  <div class="px-3 py-2 text-sm text-white/85">{{ convertedPercent }}</div>
                </div>
              </div>
            </div>
            <div>
              <h4 class="text-[15px] font-medium text-white/90 mb-2 leading-relaxed">Can I send notifications for work hours shortage without penalising my employees for shortage of hours?</h4>
              <p class="text-sm text-white/60 leading-relaxed">Give the deduction value as 0, so the system won't penalise and only sends the irregularity mails</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  </UiSidebarModal>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { PENALIZATION_REASONS } from '~/constants/penalization'
import { usePenalizationPolicyStore } from '~/stores/organization/penalizationPolicy.store'
import PolicyFormActions from './PolicyFormActions.vue'

const props = defineProps({ modelValue: { type: Boolean, default: false }, policyId: { type: String, default: '' }, policy: { type: Object, default: null }, startInEdit: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue','saved'])
const policyStore = usePenalizationPolicyStore()
const toast = useToast()
const open = computed({ get: () => props.modelValue, set: v => { if (!v) requestClose(); else emit('update:modelValue', true) } })
const loading = ref(false); const notFound = ref(false); const deductionOpen = ref(true); const additionalOpen = ref(true); const activeSection = ref('basic'); const navRefs = []
const editMode = ref(false)
const readOnly = computed(() => !editMode.value)
const saving = ref(false)
const formError = ref('')
const initialSnapshot = ref('')

const reasonMeta = { NO_ATTENDANCE:{label:'No attendance',icon:'lucide:user-x'}, LATE_ARRIVAL:{label:'Late arrival',icon:'lucide:clock-alert'}, EARLY_LEAVING:{label:'Early leaving',icon:'lucide:log-out'}, WORK_HOURS_SHORTAGE:{label:'Work hours',icon:'lucide:clock-check'}, MISSING_ATTENDANCE_LOGS:{label:'Missing attendance logs',icon:'lucide:file-warning'} }
const defaultNA = () => ({ enabled:true, deductDays:1, workingLessThan:{enabled:false,value:0,hoursType:'EFFECTIVE'}, adjoiningHoliday:{enabled:false,condition:'SANDWICHED',exceedDays:0}, adjoiningWeekOff:{enabled:false,condition:'SANDWICHED',exceedDays:0} })
const defaultWH = () => ({ enabled:true, hoursType:'GROSS', cycle:'DAY', slabs:[{lessThanPercent:98,deductDays:0.5},{lessThanPercent:55.5,deductDays:1}], additional:{ignoreOutsideShift:false,penaliseMissingLogs:true} })
const emptyPolicy = { id:'', name:'General Tracking Policy', effectiveFrom:new Date().toISOString().slice(0,10), deductionMode:'LOSS_OF_PAY', bufferDays:3, reasons:['NO_ATTENDANCE','WORK_HOURS_SHORTAGE'], rules:{ NO_ATTENDANCE: defaultNA(), WORK_HOURS_SHORTAGE: defaultWH() } }
const form = ref({ ...emptyPolicy }); const na = ref(defaultNA()); const wh = ref(defaultWH())
const converter = ref({ expected: 30, period: 'MONTH', shiftHours: 60 })

function normalizePolicy(p){ 
  const base=p||emptyPolicy
  const deductionMode = base.deductionMode || base.deduction_mode || emptyPolicy.deductionMode
  const bufferDays = Number(base.bufferDays ?? base.buffer_days ?? emptyPolicy.bufferDays ?? 0)
  const status = String(base.status || (base.is_active===false ? 'ARCHIVED' : 'ACTIVE')).toUpperCase()
  return {
    ...emptyPolicy,
    ...base,
    name: base.name || emptyPolicy.name,
    status,
    effectiveFrom:(base.effectiveFrom||base.effective_from||emptyPolicy.effectiveFrom).slice(0,10),
    deductionMode,
    bufferDays,
    reasons:Array.isArray(base.reasons)&&base.reasons.length?base.reasons:emptyPolicy.reasons,
    rules:{
      ...base.rules,
      NO_ATTENDANCE:{...defaultNA(), ...(base.rules?.NO_ATTENDANCE||{})},
      WORK_HOURS_SHORTAGE:{...defaultWH(), ...(base.rules?.WORK_HOURS_SHORTAGE||{}), additional:{...defaultWH().additional, ...(base.rules?.WORK_HOURS_SHORTAGE?.additional||{})}, slabs: (base.rules?.WORK_HOURS_SHORTAGE?.slabs?.length?base.rules.WORK_HOURS_SHORTAGE.slabs:defaultWH().slabs).map(s=>({lessThanPercent:Number(s.lessThanPercent??0), deductDays:Number(s.deductDays??0)})) }
    }
  }
}
function snapshot() { return JSON.stringify({ form: form.value, na: na.value, wh: wh.value }) }
const isDirty = computed(() => editMode.value && initialSnapshot.value && snapshot() !== initialSnapshot.value)
const hasPolicyName = computed(() => String(form.value.name || '').trim().length > 0)
const canSave = computed(() => hasPolicyName.value && !saving.value)
const saveDisabledReason = computed(() => !hasPolicyName.value ? 'Policy name is required.' : (saving.value ? 'Saving...' : ''))

async function load(){
  loading.value=true; notFound.value=false; formError.value=''
  try{
    let p = props.policy
    if (props.policyId && !String(props.policyId).startsWith('default-') && !String(props.policyId).startsWith('pp_')) {
      try { p = await policyStore.getPolicy(props.policyId) } catch (e) { p = props.policy || null }
    }
    if (!p) { notFound.value = !props.policy; p = props.policy || emptyPolicy }
    form.value=normalizePolicy(p); na.value={...defaultNA(), ...(form.value.rules.NO_ATTENDANCE||{})}; wh.value={...defaultWH(), ...(form.value.rules.WORK_HOURS_SHORTAGE||{})}
    initialSnapshot.value = snapshot()
  } finally{ loading.value=false }
}
watch(()=>props.modelValue,v=>{ if(v){ activeSection.value='basic'; editMode.value=!!props.startInEdit; load() } })

const navItems = computed(()=>{ const items=[{id:'basic',label:'Basic information',icon:'lucide:calendar-check'}]; const order=PENALIZATION_REASONS.map(r=>r.id); [...(form.value.reasons||[])].sort((a,b)=>order.indexOf(a)-order.indexOf(b)).forEach(id=>items.push({id,...(reasonMeta[id]||{label:id,icon:'lucide:circle'})})); return items })
const activeReasonLabel = computed(()=>reasonMeta[activeSection.value]?.label||activeSection.value)
const hoursLabel = computed(()=>wh.value.hoursType==='EFFECTIVE'?'effective':'gross')
const hoursLabelUpper = computed(()=>wh.value.hoursType==='EFFECTIVE'?'EFFECTIVE':'GROSS')
const cycleLabel = computed(()=>({DAY:'Day',WEEK:'Week',MONTH:'Month'}[wh.value.cycle]||'Day'))
const cycleLabelUpper = computed(()=>cycleLabel.value.toUpperCase())
const convertedPercent = computed(()=>{ const e=Number(converter.value.expected); const s=Number(converter.value.shiftHours); if(!s || s<=0 || Number.isNaN(e) || Number.isNaN(s)) return '—'; return ((e/s)*100).toFixed(2)+'%' })
function selectSection(id){ activeSection.value=id }
function onNavKeydown(e){ if(!['ArrowDown','ArrowUp'].includes(e.key)) return; e.preventDefault(); const idx=navItems.value.findIndex(i=>i.id===activeSection.value); const next=e.key==='ArrowDown'?Math.min(navItems.value.length-1,idx+1):Math.max(0,idx-1); activeSection.value=navItems.value[next].id; navRefs[next]?.focus?.() }
function removeSlab(i){ if(readOnly.value) return; wh.value.slabs.splice(i,1) }
function addSlab(){ if(readOnly.value) return; wh.value.slabs.push({ lessThanPercent:0, deductDays:0 }) }
function requestCancel(){
  if (saving.value) return
  if (isDirty.value && !window.confirm('Discard changes?')) return
  editMode.value=false; formError.value=''; load()
}
function requestClose(){
  if (editMode.value && isDirty.value) { if (!window.confirm('Discard changes?')) return }
  editMode.value=false; formError.value=''; emit('update:modelValue', false)
}
function onModalClose(){ requestClose() }

function validate(){
  const errs=[]
  if (!String(form.value.name||'').trim()) errs.push({ section:'basic', message:'Policy name is required' })
  return errs
}

async function save(){
  if (saving.value) return
  formError.value=''
  const errs = validate()
  if (errs.length) {
    const first = errs[0]
    if (first.section) activeSection.value = first.section
    formError.value = errs.map(e=>e.message).join('; ')
    toast?.error?.({ title:'Validation failed', message:first.message, timeout:3000 })
    return
  }
  saving.value = true
  const rules = {
    ...form.value.rules,
    NO_ATTENDANCE: { ...na.value },
    WORK_HOURS_SHORTAGE: { ...wh.value, slabs: wh.value.slabs.map(s=>({ lessThanPercent:Number(s.lessThanPercent||0), deductDays:Number(s.deductDays||0) })) },
  }
  const status = String(form.value.status || '').toUpperCase()
  const payload = {
    name: String(form.value.name||'').trim(),
    description: form.value.description || '',
    status: status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
    is_default: !!form.value.is_default,
    effective_from: form.value.effectiveFrom || form.value.effective_from || '',
    deduction_mode: form.value.deductionMode || form.value.deduction_mode || 'LOSS_OF_PAY',
    buffer_days: Number(form.value.bufferDays ?? form.value.buffer_days ?? 0),
    reasons: form.value.reasons || [],
    rules,
    is_active: form.value.is_active !== false,
  }
  try {
    const id = form.value.id && !String(form.value.id).startsWith('default-') && !String(form.value.id).startsWith('pp_') ? form.value.id : null
    const saved = await policyStore.savePolicy(payload, id)
    toast?.success?.({ title: 'Saved', message: 'Penalization policy saved', timeout:3000 })
    emit('saved', saved || { ...payload, id: id || form.value.id })
    editMode.value=false
    initialSnapshot.value = snapshot()
  } catch (e) {
    formError.value = e?.response?.data?.error || e?.message || 'Failed to save policy'
    toast?.error?.({ title:'Error', message: formError.value, timeout:3000 })
  } finally { saving.value = false }
}

function onKeydown(e){
  if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase()==='s') {
    if (editMode.value && props.modelValue) { e.preventDefault(); save() }
  }
}
onMounted(()=>document.addEventListener('keydown', onKeydown))
onBeforeUnmount(()=>document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.pp-radio {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  border: 1.5px solid rgba(255, 255, 255, 0.45);
  background: transparent;
  display: inline-grid;
  place-content: center;
  flex-shrink: 0;
  cursor: pointer;
}
.pp-radio::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  transform: scale(0);
  transition: transform 120ms ease-in-out;
  background: #7b6cf6;
}
.pp-radio:checked {
  border-color: #7b6cf6;
}
.pp-radio:checked::before {
  transform: scale(1);
}
.pp-radio:focus-visible {
  outline: 2px solid rgba(123, 108, 246, 0.6);
  outline-offset: 2px;
}
.pp-radio:disabled {
  opacity: 0.55;
  cursor: default;
}
</style>
