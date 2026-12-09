export const PENALIZATION_REASONS = [
  { id: 'NO_ATTENDANCE', title: 'No attendance', description: "Employee doesn't have any attendance recorded for the day" },
  { id: 'LATE_ARRIVAL', title: 'Late arrival', description: 'Employee arrives late to work beyond assigned shift start time' },
  { id: 'EARLY_LEAVING', title: 'Early leaving', description: 'Employee leaves early from work, before assigned shift end time' },
  { id: 'WORK_HOURS_SHORTAGE', title: 'Work hours shortage', description: "Employee doesn't complete required work hours" },
  { id: 'MISSING_ATTENDANCE_LOGS', title: 'Missing attendance logs', description: 'Employee has one or multiple attendance logs missing' },
];
