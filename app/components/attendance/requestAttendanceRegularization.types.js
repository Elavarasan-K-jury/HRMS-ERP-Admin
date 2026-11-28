/**
 * Types for RequestAttendanceRegularization.
 * JSDoc is used because this project is JavaScript (no new libraries added).
 */

/**
 * A single editable punch row. Times are 24-hour "HH:mm" strings.
 * @typedef {Object} AttendanceLogEntry
 * @property {string} id
 * @property {string} source          Log source, e.g. "WEB", "BIO_METRIC" — drives grouping.
 * @property {string|null} inTime    24-hour "HH:mm", or null for a MISSING chip.
 * @property {string|null} outTime   24-hour "HH:mm", or null for a MISSING chip.
 */

/**
 * @typedef {Object} RegularizationShift
 * @property {string} start  Display value, e.g. "09:30 AM".
 * @property {string} end    Display value, e.g. "06:30 PM".
 */

/**
 * @typedef {Object} RegularizationPayload
 * @property {string} selectedDate
 * @property {AttendanceLogEntry[]} logs
 * @property {string} note
 */

/**
 * Callback-style props (Vue emits `close`, `submit`, `view-details` are also available).
 * @typedef {Object} RequestAttendanceRegularizationProps
 * @property {boolean} open
 * @property {(() => void)=} onClose
 * @property {string} selectedDate
 * @property {RegularizationShift=} shift
 * @property {number} remainingBalance
 * @property {AttendanceLogEntry[]=} logs
 * @property {((payload: RegularizationPayload) => void|Promise<void>)=} onSubmit
 * @property {(() => void)=} onViewDetails
 * @property {boolean=} requireNote
 * @property {boolean=} submitting
 * @property {string=} error
 */

export {}
