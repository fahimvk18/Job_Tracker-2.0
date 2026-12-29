import type {
  ActiveShift,
  AttendanceEntry,
  AttendanceStatus,
  DayComputed,
  MonthlyAdjustment,
  MonthlySummary,
  PaySettings,
} from '../types/job';

export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  'half-day': 'Half Day',
  leave: 'Leave',
  holiday: 'Holiday',
  absent: 'Absent',
};

export const CURRENCY_OPTIONS = [
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (৳)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham (د.إ)' },
  { code: 'SAR', symbol: '﷼', label: 'Saudi Riyal (﷼)' },
  { code: 'MYR', symbol: 'RM', label: 'Malaysian Ringgit (RM)' },
];

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(date: Date | string): string {
  if (typeof date === 'string') {
    return date.slice(0, 7);
  }
  return toDateKey(date).slice(0, 7);
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatTimeInput(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDisplayDate(dateKey: string, opts?: Intl.DateTimeFormatOptions): string {
  return parseDateKey(dateKey).toLocaleDateString(
    undefined,
    opts ?? { weekday: 'short', month: 'short', day: 'numeric' },
  );
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, 1);
  return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded}h`;
  return `${rounded.toFixed(1)}h`;
}

export function formatMoney(amount: number, currencySymbol: string, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(safe).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return safe < 0 ? `-${currencySymbol}${formatted}` : `${currencySymbol}${formatted}`;
}

export function getEffectiveRates(settings: PaySettings): {
  hourlyRate: number;
  dailyBaseRate: number;
} {
  const safeDays = Math.max(1, settings.workingDaysPerMonth || 26);
  const safeDailyHours = Math.max(1, settings.dailyRegularHours || 8);

  if (settings.payType === 'hourly') {
    const hourlyRate = Math.max(0, settings.hourlyRate || 0);
    return {
      hourlyRate,
      dailyBaseRate: hourlyRate * safeDailyHours,
    };
  }

  const dailyBaseRate = Math.max(0, settings.monthlySalary || 0) / safeDays;
  return {
    hourlyRate: dailyBaseRate / safeDailyHours,
    dailyBaseRate,
  };
}

export function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function computeHoursFromEntry(
  entry: AttendanceEntry,
  dailyRegularHours: number,
): { totalHours: number; regularHours: number; overtimeHours: number } {
  const target = Math.max(0.5, dailyRegularHours || 8);

  if (entry.status === 'absent' || entry.status === 'leave' || entry.status === 'holiday') {
    const manualOt = Math.max(0, entry.manualOvertimeHours ?? 0);
    return {
      totalHours: manualOt,
      regularHours: 0,
      overtimeHours: manualOt,
    };
  }

  const inMin = parseTimeToMinutes(entry.checkIn);
  const outMin = parseTimeToMinutes(entry.checkOut);
  let workedHours: number;

  if (inMin !== null && outMin !== null) {
    let diff = outMin - inMin;
    // Handle overnight shifts cleanly
    if (diff < 0) diff += 24 * 60;
    const netMinutes = Math.max(0, diff - Math.max(0, entry.breakMinutes || 0));
    workedHours = netMinutes / 60;
  } else {
    workedHours = entry.status === 'half-day' ? target / 2 : target;
  }

  const regularThreshold = entry.status === 'half-day' ? target / 2 : target;
  const autoOvertime = Math.max(0, workedHours - regularThreshold);
  const overtimeHours =
    entry.manualOvertimeHours !== null && entry.manualOvertimeHours !== undefined
      ? Math.max(0, entry.manualOvertimeHours)
      : autoOvertime;

  const regularHours =
    entry.manualOvertimeHours !== null && entry.manualOvertimeHours !== undefined
      ? Math.min(workedHours, regularThreshold)
      : Math.min(workedHours, regularThreshold);

  return {
    totalHours: regularHours + overtimeHours,
    regularHours,
    overtimeHours,
  };
}

export function computeDayPay(entry: AttendanceEntry, settings: PaySettings): DayComputed {
  const { hourlyRate, dailyBaseRate } = getEffectiveRates(settings);
  const { totalHours, regularHours, overtimeHours } = computeHoursFromEntry(
    entry,
    settings.dailyRegularHours,
  );
  const multiplier = Math.max(1, settings.overtimeMultiplier || 1.5);

  let basePay = 0;
  if (settings.payType === 'monthly') {
    if (entry.status === 'present') basePay = dailyBaseRate;
    else if (entry.status === 'half-day') basePay = dailyBaseRate * 0.5;
    else if (entry.status === 'leave' && settings.includePaidLeave) basePay = dailyBaseRate;
    else if (entry.status === 'holiday' && settings.includePaidHoliday) basePay = dailyBaseRate;
  } else {
    basePay = regularHours * hourlyRate;
    if (entry.status === 'leave' && settings.includePaidLeave) basePay = dailyBaseRate;
    if (entry.status === 'holiday' && settings.includePaidHoliday) basePay = dailyBaseRate;
  }

  const overtimePay = overtimeHours * hourlyRate * multiplier;

  return {
    regularHours,
    overtimeHours,
    totalHours,
    basePay,
    overtimePay,
    totalPay: basePay + overtimePay,
  };
}

export function computeActiveShiftElapsedMs(activeShift: ActiveShift | null, nowMs: number): number {
  if (!activeShift) return 0;
  const startMs = new Date(activeShift.startedAt).getTime();
  if (!Number.isFinite(startMs)) return 0;
  const ongoingBreakMs = activeShift.breakStartedAt
    ? Math.max(0, nowMs - new Date(activeShift.breakStartedAt).getTime())
    : 0;
  return Math.max(0, nowMs - startMs - (activeShift.totalBreakMs || 0) - ongoingBreakMs);
}

export function computeActiveShiftPay(
  activeShift: ActiveShift | null,
  settings: PaySettings,
  nowMs: number,
): {
  elapsedMs: number;
  hours: number;
  regularHours: number;
  overtimeHours: number;
  earned: number;
} {
  if (!activeShift) {
    return { elapsedMs: 0, hours: 0, regularHours: 0, overtimeHours: 0, earned: 0 };
  }
  const elapsedMs = computeActiveShiftElapsedMs(activeShift, nowMs);
  const hours = elapsedMs / 3600000;
  const target = Math.max(0.5, settings.dailyRegularHours || 8);
  const regularHours = Math.min(hours, target);
  const overtimeHours = Math.max(0, hours - target);
  const { hourlyRate } = getEffectiveRates(settings);
  const multiplier = Math.max(1, settings.overtimeMultiplier || 1.5);
  const earned = regularHours * hourlyRate + overtimeHours * hourlyRate * multiplier;

  return { elapsedMs, hours, regularHours, overtimeHours, earned };
}

export function computeMonthlySummary(
  monthKey: string,
  entries: AttendanceEntry[],
  settings: PaySettings,
  adjustment?: MonthlyAdjustment,
  activeShift?: ActiveShift | null,
  nowMs?: number,
): MonthlySummary {
  const monthEntries = entries.filter((e) => e.date.startsWith(monthKey));
  const { hourlyRate, dailyBaseRate } = getEffectiveRates(settings);

  let presentDays = 0;
  let halfDays = 0;
  let leaveDays = 0;
  let holidayDays = 0;
  let absentDays = 0;
  let regularHours = 0;
  let overtimeHours = 0;
  let basePay = 0;
  let overtimePay = 0;

  const weeklyBuckets: Array<{ label: string; regularHours: number; overtimeHours: number }> = [
    { label: 'Wk 1', regularHours: 0, overtimeHours: 0 },
    { label: 'Wk 2', regularHours: 0, overtimeHours: 0 },
    { label: 'Wk 3', regularHours: 0, overtimeHours: 0 },
    { label: 'Wk 4', regularHours: 0, overtimeHours: 0 },
    { label: 'Wk 5', regularHours: 0, overtimeHours: 0 },
  ];

  for (const entry of monthEntries) {
    if (entry.status === 'present') presentDays += 1;
    else if (entry.status === 'half-day') halfDays += 1;
    else if (entry.status === 'leave') leaveDays += 1;
    else if (entry.status === 'holiday') holidayDays += 1;
    else if (entry.status === 'absent') absentDays += 1;

    const computed = computeDayPay(entry, settings);
    regularHours += computed.regularHours;
    overtimeHours += computed.overtimeHours;
    basePay += computed.basePay;
    overtimePay += computed.overtimePay;

    const dayNum = Number(entry.date.slice(8, 10)) || 1;
    const weekIdx = Math.min(4, Math.floor((dayNum - 1) / 7));
    weeklyBuckets[weekIdx].regularHours += computed.regularHours;
    weeklyBuckets[weekIdx].overtimeHours += computed.overtimeHours;
  }

  // Include active live shift earnings if it belongs to this month and isn't already saved
  if (activeShift && activeShift.date.startsWith(monthKey) && nowMs) {
    const alreadyLoggedToday = monthEntries.some((e) => e.date === activeShift.date);
    if (!alreadyLoggedToday) {
      const live = computeActiveShiftPay(activeShift, settings, nowMs);
      regularHours += live.regularHours;
      overtimeHours += live.overtimeHours;
      basePay += live.regularHours * hourlyRate;
      overtimePay += live.overtimeHours * hourlyRate * Math.max(1, settings.overtimeMultiplier || 1.5);
      const dayNum = Number(activeShift.date.slice(8, 10)) || 1;
      const weekIdx = Math.min(4, Math.floor((dayNum - 1) / 7));
      weeklyBuckets[weekIdx].regularHours += live.regularHours;
      weeklyBuckets[weekIdx].overtimeHours += live.overtimeHours;
    }
  }

  const bonus = adjustment ? adjustment.bonus : settings.monthlyBonus || 0;
  const deduction = adjustment ? adjustment.deduction : settings.monthlyDeduction || 0;
  const netPay = basePay + overtimePay + bonus - deduction;

  const expectedDays = Math.max(1, settings.workingDaysPerMonth || 26);
  const fullMonthBase =
    settings.payType === 'monthly'
      ? settings.monthlySalary
      : settings.hourlyRate * settings.dailyRegularHours * expectedDays;
  const projectedPay = Math.max(netPay, fullMonthBase + overtimePay + bonus - deduction);

  return {
    monthKey,
    presentDays,
    halfDays,
    leaveDays,
    holidayDays,
    absentDays,
    totalWorkedHours: regularHours + overtimeHours,
    regularHours,
    overtimeHours,
    effectiveHourlyRate: hourlyRate,
    dailyBaseRate,
    basePay,
    overtimePay,
    bonus,
    deduction,
    netPay,
    projectedPay,
    weeklyBreakdown: weeklyBuckets.filter((w, i) => i < 4 || w.regularHours + w.overtimeHours > 0),
  };
}

export function buildMonthCsv(
  monthKey: string,
  entries: AttendanceEntry[],
  settings: PaySettings,
): string {
  const header = [
    'Date',
    'Status',
    'Check In',
    'Check Out',
    'Break (min)',
    'Regular Hours',
    'Overtime Hours',
    'Base Pay',
    'Overtime Pay',
    'Total Pay',
    'Notes',
  ];

  const rows = entries
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const calc = computeDayPay(entry, settings);
      return [
        entry.date,
        STATUS_LABELS[entry.status],
        entry.checkIn ?? '',
        entry.checkOut ?? '',
        String(entry.breakMinutes ?? 0),
        calc.regularHours.toFixed(2),
        calc.overtimeHours.toFixed(2),
        calc.basePay.toFixed(2),
        calc.overtimePay.toFixed(2),
        calc.totalPay.toFixed(2),
        `"${(entry.note ?? '').replace(/"/g, '""')}"`,
      ].join(',');
    });

  return [header.join(','), ...rows].join('\n');
}

export function getMonthCalendarDays(monthKey: string): Array<string | null> {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, (m || 1) - 1, 1);
  const daysInMonth = new Date(y, m || 1, 0).getDate();
  const leadingEmpty = firstDay.getDay();

  const cells: Array<string | null> = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${monthKey}-${String(d).padStart(2, '0')}`);
  }
  return cells;
}

export function getRecentWeekDates(centerDateKey: string): string[] {
  const base = parseDateKey(centerDateKey);
  const result: string[] = [];
  for (let offset = -5; offset <= 1; offset += 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    result.push(toDateKey(dt));
  }
  return result;
}
