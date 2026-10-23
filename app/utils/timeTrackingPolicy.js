/**
 * Time Tracking Policy — frontend mapping layer (Phase 2).
 *
 * Single place that maps the Admin wizard <-> Time Tracking Policy API:
 *
 *   Wizard state ──normalizeTimeTrackingPolicy()──▶ complete API payload
 *   API policy   ──policyToWizardState()──────────▶ hydrated wizard state
 *
 * Section key lists MIRROR Backend/services/attendance-service/policyConfig.js
 * (structural mapping only — validation stays backend-authoritative). No UI /
 * presentation state (wizard step, expanded accordions, dropdown/search state)
 * is ever sent: `remoteAdditionalSettingsExpanded` and the step refs are
 * frontend-only by construction.
 */

// --- section keys (mirror of policyConfig.js strict schemas) ----------------

const WEB_KEYS = [
  'webClockIn',
  'firstClockInCommentRequired',
  'ipRestrictionEnabled',
  'selectedIpNetworkIds',
]

const REMOTE_KEYS = [
  // toggles
  'workFromHome',
  'onDuty',
  // Work From Home body
  'workFromHomeMaxDaysEnabled',
  'workFromHomeMaxDays',
  'workFromHomeFrequency',
  'workFromHomeProrateEnabled',
  'workFromHomeProrateBasis',
  'workFromHomeHalfDay',
  'workFromHomeHourly',
  'workFromHomePriorNoticeEnabled',
  'workFromHomePriorNoticeDays',
  'workFromHomeApprovalEnabled',
  'workFromHomeApprovalThreshold',
  'workFromHomeApprovalFrequency',
  'workFromHomeLimitEnabled',
  'workFromHomeApplicationWindowEnabled',
  'workFromHomeApplicationWindowDays',
  'workFromHomePastDateEnabled',
  'workFromHomePastDateCutoff',
  'workFromHomeDaysEnabled',
  'workFromHomeAllowedDays',
  // On-duty body
  'onDutyMaxDaysEnabled',
  'onDutyMaxDays',
  'onDutyFrequency',
  'onDutyHalfDay',
  'onDutyHourly',
  'onDutyPriorNoticeEnabled',
  'onDutyPriorNoticeDays',
  'onDutyApprovalEnabled',
  'onDutyApprovalThreshold',
  'onDutyApprovalFrequency',
  'onDutyLimitEnabled',
  'onDutyApplicationWindowEnabled',
  'onDutyApplicationWindowDays',
  'onDutyPastDateEnabled',
  'onDutyPastDateCutoff',
  'onDutyReasonRequired',
  'onDutyReasons',
  // Additional Settings (REAL business rules; apply to WFH AND On-duty;
  // remoteAdditionalSettingsExpanded is UI state and is deliberately absent)
  'remoteAdditionalRestrictionEnabled',
  'remoteAdditionalRestrictionType',
  'remoteAdditionalAttachmentRequired',
  'remoteAdditionalAdvanceLimitEnabled',
  'remoteAdditionalAdvanceLimitDays',
  'remoteAdditionalClockInOutEnabled',
]

const REGULARISATION_KEYS = [
  // Attendance Adjustment
  'attendanceAdjustmentEnabled',
  'attendanceAdjustmentMode',
  'attendanceAdjustmentFrequencyEnabled',
  'attendanceAdjustmentTimes',
  'attendanceAdjustmentFrequency',
  'adjustmentDaysAfterIncidentEnabled',
  'adjustmentDaysAfterIncident',
  'pastDateCutoffEnabled',
  'pastDateCutoffDay',
  // Attendance Regularisation
  'attendanceRegularisationEnabled',
  'attendanceRegularisationMode',
  'attendanceRegularisationFrequencyEnabled',
  'attendanceRegularisationTimes',
  'attendanceRegularisationFrequency',
  'attendanceRegularisationDaysAfterIncidentEnabled',
  'attendanceRegularisationDaysAfterIncident',
  'attendanceRegularisationPastDateCutoffEnabled',
  'attendanceRegularisationPastDateCutoff',
  'attendanceRegularisationReasonRequired',
  'attendanceRegularisationReasons',
  // Partial Day
  'partialDayEnabled',
  'partialDayLimitMode',
  'partialDayDuration',
  'partialDayTimes',
  'partialDayPeriod',
  'partialDayLateEnabled',
  'partialDayLateValue',
  'partialDayEarlyEnabled',
  'partialDayEarlyValue',
  'partialDayAbsenceEnabled',
  'partialDayAbsenceValue',
  'partialDayCommentRequired',
  'partialDayAdvanceEnabled',
  'partialDayAdvanceDays',
  'partialDayPastDatedAllowed',
]

const APPROVAL_KEYS = [
  'mandatoryApprovalEnabled',
  'mandatoryApprovalThreshold',
  'mandatoryApprovalFrequency',
  'mandatoryApprovalLevels',
  'mandatoryApprovalAutoApproveMissing',
  'mandatoryApprovalDailyDigest',
]

const pickSection = (config, keys) => {
  const out = {}
  for (const k of keys) {
    if (config && config[k] !== undefined) out[k] = config[k]
  }
  return out
}

/** Reason option lists: trim whitespace and drop blank draft rows at the
 *  payload boundary (the "+" button creates empty rows while editing).
 *  Duplicates are NOT silently removed — they are blocked by wizard
 *  validation and rejected by the backend schema. Applied only when the
 *  key is present so an omitted key still means "keep current". */
const cleanReasons = (list) =>
  Array.isArray(list)
    ? list.map((r) => String(r ?? '').trim()).filter(Boolean)
    : []

/** Wizard step answers -> canonical sources[]. sources[] is the ONLY
 *  source-enablement field — never inferred from configuration values. */
export function sourcesFromWizard({ bioMetric, captureMethod, remoteWork }) {
  const sources = []
  if (bioMetric === true) sources.push('BIO_METRIC')
  if (captureMethod === 'WEB') sources.push('WEB')
  if (remoteWork === true) sources.push('REMOTE')
  return sources
}

/**
 * Wizard state -> COMPLETE Time Tracking Policy API payload.
 * Frontend never relies on backend "omitted means keep current" behavior:
 * every section and every field is always sent (except `status` on update,
 * where '' intentionally preserves the existing lifecycle state).
 */
export function normalizeTimeTrackingPolicy({
  name,
  description = '',
  status = '',
  isDefault = false,
  sources,
  config,
}) {
  const remote = pickSection(config, REMOTE_KEYS)
  if ('onDutyReasons' in remote) remote.onDutyReasons = cleanReasons(remote.onDutyReasons)
  const regularisation = pickSection(config, REGULARISATION_KEYS)
  if ('attendanceRegularisationReasons' in regularisation) {
    regularisation.attendanceRegularisationReasons = cleanReasons(regularisation.attendanceRegularisationReasons)
  }
  return {
    name: String(name || '').trim(),
    description: description || '',
    ...(status ? { status } : {}),
    is_default: !!isDefault,
    sources: [...(sources || [])],
    capture: {},
    web: pickSection(config, WEB_KEYS),
    remote,
    regularisation,
    approval: pickSection(config, APPROVAL_KEYS),
  }
}

/** API policy -> parsed { capture, web, remote, regularisation, approval }. */
export function parsePolicySections(policy) {
  const parse = (json) => {
    if (!json) return {}
    if (typeof json === 'object') return json
    try { return JSON.parse(json) || {} } catch { return {} }
  }
  return {
    capture: parse(policy?.capture_json),
    web: parse(policy?.web_json),
    remote: parse(policy?.remote_json),
    regularisation: parse(policy?.regularisation_json),
    approval: parse(policy?.approval_json),
  }
}

/**
 * API policy -> hydrated wizard state (step answers + flat config).
 * All business values are preserved, including disabled/unchecked fields —
 * the flat config is defaultConfig() merged with every stored section value.
 * `defaults` is the wizard's defaultConfig() object (passed in to avoid a
 * component dependency).
 */
export function policyToWizardState(policy, defaults) {
  const sections = parsePolicySections(policy)
  const sources = policy?.sources || []
  const hasBio = sources.includes('BIO_METRIC')
  const hasWeb = sources.includes('WEB')

  return {
    name: policy?.name || '',
    description: policy?.description || '',
    status: policy?.status || '',
    isDefault: !!policy?.is_default,
    sources: [...sources],
    steps: {
      // Closest wizard path representable for the stored sources (bio path
      // skips the capture-method step; captureMethod still mirrors WEB so a
      // BIO+WEB policy round-trips without losing WEB).
      bioMetric: hasBio,
      captureMethod: hasWeb ? 'WEB' : hasBio ? null : 'WEB',
      remoteWork: sources.includes('REMOTE'),
    },
    config: {
      ...defaults,
      ...sections.remote,
      ...sections.web,
      ...sections.regularisation,
      ...sections.approval,
    },
  }
}

/* --- display helpers (detail summary — data-driven, same card layout) ----- */

const yn = (v) => (v ? 'Yes' : 'No')

export function buildSummarySections(policy) {
  const { web, remote, regularisation, approval } = parsePolicySections(policy)
  const sources = policy?.sources || []
  const partialOn = !!regularisation.partialDayEnabled

  return [
    {
      id: 'policy',
      title: 'Policy',
      icon: 'ion:information-circle-outline',
      rows: [
        { label: 'Status', value: policy?.status || 'DRAFT' },
        { label: 'Default', value: policy?.is_default ? 'Yes' : 'No' },
        { label: 'Sources', value: sources.length ? sources.join(', ') : '—' },
        { label: 'Last updated', value: formatDateOnly(policy?.updated_at) },
      ],
    },
    {
      id: 'capture-mode',
      title: 'Capture Mode',
      icon: 'ion:clock-outline',
      rows: [
        { label: 'Bio-metric', flag: sources.includes('BIO_METRIC') },
        { label: 'Web Clock-in', flag: sources.includes('WEB') && web.webClockIn !== false },
        { label: 'Remote Work', flag: sources.includes('REMOTE') },
        { label: 'IP restriction', flag: !!web.ipRestrictionEnabled },
      ],
    },
    {
      id: 'work-from-home',
      title: 'Work From Home',
      icon: 'ion:home-outline',
      rows: [
        { label: 'Allowed', value: yn(remote.workFromHome) },
        { label: 'Approval Required', value: remote.workFromHome ? yn(remote.workFromHomeApprovalEnabled) : 'Not applicable' },
        { label: 'Max days', value: remote.workFromHome && remote.workFromHomeMaxDaysEnabled ? `${remote.workFromHomeMaxDays || '—'} per ${String(remote.workFromHomeFrequency || 'Week').toLowerCase()}` : 'Unlimited' },
      ],
    },
    {
      id: 'on-duty',
      title: 'On Duty',
      icon: 'ion:briefcase-outline',
      rows: [
        { label: 'Allowed', value: yn(remote.onDuty) },
        { label: 'Approval Required', value: remote.onDuty ? yn(remote.onDutyApprovalEnabled) : 'Not applicable' },
        { label: 'Reason required', value: remote.onDuty ? yn(remote.onDutyReasonRequired) : 'Not applicable' },
      ],
    },
    {
      id: 'partial-work-day',
      title: 'Partial Work Day',
      icon: 'ion:time-outline',
      rows: [
        { label: 'Requests Allowed', value: yn(partialOn) },
        { label: 'Late Arrival', value: partialOn && regularisation.partialDayLateEnabled ? `${regularisation.partialDayLateValue || '—'} mins per request` : 'Not Allowed' },
        { label: 'Early Leaving', value: partialOn && regularisation.partialDayEarlyEnabled ? `${regularisation.partialDayEarlyValue || '—'} mins per request` : 'Not Allowed' },
        { label: 'Mandatory Approval', value: yn(approval.mandatoryApprovalEnabled) },
      ],
    },
  ]
}

function formatDateOnly(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/** Extract a human message from an API/gateway error. */
export function ttpErrorMessage(err, fallback = 'Request failed') {
  const data = err?.response?.data
  if (data?.details?.length) {
    return data.details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ')
  }
  return data?.error || err?.message || fallback
}
