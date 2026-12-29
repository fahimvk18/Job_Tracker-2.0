export type AttendanceStatus = 'present' | 'half-day' | 'leave' | 'holiday' | 'absent';

export type PayType = 'monthly' | 'hourly';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppTab = 'today' | 'attendance' | 'summary' | 'backup';

export interface AttendanceEntry {
  id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn?: string; // HH:MM (24h)
  checkOut?: string; // HH:MM (24h)
  breakMinutes: number;
  manualOvertimeHours?: number | null;
  note?: string;
  updatedAt: string;
}

export interface ActiveShift {
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO timestamp
  breakStartedAt: string | null; // ISO timestamp if currently on break
  totalBreakMs: number;
}

export interface PaySettings {
  employeeName: string;
  jobTitle: string;
  company: string;
  currency: string;
  payType: PayType;
  monthlySalary: number;
  hourlyRate: number;
  workingDaysPerMonth: number;
  dailyRegularHours: number;
  overtimeMultiplier: number;
  monthlyBonus: number;
  monthlyDeduction: number;
  includePaidLeave: boolean;
  includePaidHoliday: boolean;
}

export interface MonthlyAdjustment {
  bonus: number;
  deduction: number;
  note?: string;
}

export interface BackupPayload {
  appName: string;
  packageName: string;
  schemaVersion: number;
  exportedAt: string;
  settings: PaySettings;
  entries: AttendanceEntry[];
  adjustments: Record<string, MonthlyAdjustment>;
  activeShift: ActiveShift | null;
  theme: ThemeMode;
}

export interface DayComputed {
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
  basePay: number;
  overtimePay: number;
  totalPay: number;
}

export interface MonthlySummary {
  monthKey: string;
  presentDays: number;
  halfDays: number;
  leaveDays: number;
  holidayDays: number;
  absentDays: number;
  totalWorkedHours: number;
  regularHours: number;
  overtimeHours: number;
  effectiveHourlyRate: number;
  dailyBaseRate: number;
  basePay: number;
  overtimePay: number;
  bonus: number;
  deduction: number;
  netPay: number;
  projectedPay: number;
  weeklyBreakdown: Array<{
    label: string;
    regularHours: number;
    overtimeHours: number;
  }>;
}
