import type {
  ActiveShift,
  AttendanceEntry,
  AttendanceStatus,
  BackupPayload,
  MonthlyAdjustment,
  PaySettings,
  ThemeMode,
} from '../types/job';
import { toDateKey } from './calculations';

export const APP_NAME = 'Job Tracker';
export const ANDROID_PACKAGE_NAME = 'com.fahimpro.jobtracker';

const KEYS = {
  entries: 'job_tracker_entries_v1',
  settings: 'job_tracker_settings_v1',
  activeShift: 'job_tracker_active_shift_v1',
  adjustments: 'job_tracker_adjustments_v1',
  theme: 'job_tracker_theme',
};

export const DEFAULT_SETTINGS: PaySettings = {
  employeeName: '',
  jobTitle: '',
  company: '',
  currency: '৳',
  payType: 'monthly',
  monthlySalary: 30000,
  hourlyRate: 150,
  workingDaysPerMonth: 26,
  dailyRegularHours: 8,
  overtimeMultiplier: 1.5,
  monthlyBonus: 0,
  monthlyDeduction: 0,
  includePaidLeave: true,
  includePaidHoliday: true,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadEntries(): AttendanceEntry[] {
  const data = safeReadJson<unknown>(KEYS.entries, []);
  return Array.isArray(data) ? (data as AttendanceEntry[]) : [];
}

export function saveEntries(entries: AttendanceEntry[]): void {
  try {
    localStorage.setItem(KEYS.entries, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadSettings(): PaySettings {
  const saved = safeReadJson<Partial<PaySettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings: PaySettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadActiveShift(): ActiveShift | null {
  return safeReadJson<ActiveShift | null>(KEYS.activeShift, null);
}

export function saveActiveShift(shift: ActiveShift | null): void {
  try {
    if (!shift) localStorage.removeItem(KEYS.activeShift);
    else localStorage.setItem(KEYS.activeShift, JSON.stringify(shift));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadAdjustments(): Record<string, MonthlyAdjustment> {
  const data = safeReadJson<unknown>(KEYS.adjustments, {});
  return data && typeof data === 'object' ? (data as Record<string, MonthlyAdjustment>) : {};
}

export function saveAdjustments(adjustments: Record<string, MonthlyAdjustment>): void {
  try {
    localStorage.setItem(KEYS.adjustments, JSON.stringify(adjustments));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEYS.theme);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore
  }
  return 'system';
}

export function applyAndSaveTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, mode);
  } catch {
    // Ignore
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
  const meta = document.getElementById('meta-theme-color');
  if (meta) {
    meta.setAttribute('content', shouldBeDark ? '#0B0F14' : '#F5F7F9');
  }
}

export function buildBackupPayload(
  settings: PaySettings,
  entries: AttendanceEntry[],
  adjustments: Record<string, MonthlyAdjustment>,
  activeShift: ActiveShift | null,
  theme: ThemeMode,
): BackupPayload {
  return {
    appName: APP_NAME,
    packageName: ANDROID_PACKAGE_NAME,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    entries,
    adjustments,
    activeShift,
    theme,
  };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const VALID_STATUSES: AttendanceStatus[] = ['present', 'half-day', 'leave', 'holiday', 'absent'];

export function parseBackupJson(rawText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must contain a JSON object.');
  }

  const obj = parsed as Partial<BackupPayload>;
  if (!Array.isArray(obj.entries)) {
    throw new Error('Backup file is missing the attendance entries list.');
  }

  const validatedEntries: AttendanceEntry[] = obj.entries
    .filter((item): item is AttendanceEntry => {
      if (!item || typeof item !== 'object') return false;
      const e = item as Partial<AttendanceEntry>;
      return (
        typeof e.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        typeof e.status === 'string' &&
        VALID_STATUSES.includes(e.status as AttendanceStatus)
      );
    })
    .map((e) => ({
      id: typeof e.id === 'string' && e.id ? e.id : `${e.date}-${Math.random().toString(36).slice(2, 8)}`,
      date: e.date,
      status: e.status,
      checkIn: typeof e.checkIn === 'string' ? e.checkIn : undefined,
      checkOut: typeof e.checkOut === 'string' ? e.checkOut : undefined,
      breakMinutes: typeof e.breakMinutes === 'number' && Number.isFinite(e.breakMinutes) ? e.breakMinutes : 0,
      manualOvertimeHours:
        typeof e.manualOvertimeHours === 'number' && Number.isFinite(e.manualOvertimeHours)
          ? e.manualOvertimeHours
          : null,
      note: typeof e.note === 'string' ? e.note : '',
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : new Date().toISOString(),
    }));

  const mergedSettings: PaySettings = {
    ...DEFAULT_SETTINGS,
    ...(obj.settings && typeof obj.settings === 'object' ? obj.settings : {}),
  };

  const theme: ThemeMode =
    obj.theme === 'light' || obj.theme === 'dark' || obj.theme === 'system' ? obj.theme : loadTheme();

  return {
    appName: APP_NAME,
    packageName: ANDROID_PACKAGE_NAME,
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    settings: mergedSettings,
    entries: validatedEntries,
    adjustments:
      obj.adjustments && typeof obj.adjustments === 'object'
        ? (obj.adjustments as Record<string, MonthlyAdjustment>)
        : {},
    activeShift:
      obj.activeShift && typeof obj.activeShift === 'object' && typeof obj.activeShift.startedAt === 'string'
        ? obj.activeShift
        : null,
    theme,
  };
}

export function generateExampleEntries(): AttendanceEntry[] {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const maxDay = Math.max(1, today.getDate() - 1);
  const items: AttendanceEntry[] = [];

  for (let day = 1; day <= maxDay; day += 1) {
    const dt = new Date(year, month, day);
    const weekday = dt.getDay();
    const dateKey = toDateKey(dt);
    if (weekday === 5) continue; // skip Fridays as weekend

    if (day % 11 === 0) {
      items.push({
        id: `example-${dateKey}`,
        date: dateKey,
        status: 'leave',
        breakMinutes: 0,
        note: 'Personal leave',
        updatedAt: new Date().toISOString(),
      });
    } else if (day % 7 === 0) {
      items.push({
        id: `example-${dateKey}`,
        date: dateKey,
        status: 'half-day',
        checkIn: '09:00',
        checkOut: '13:30',
        breakMinutes: 30,
        note: 'Short morning shift',
        updatedAt: new Date().toISOString(),
      });
    } else {
      const hasOt = day % 3 === 0;
      items.push({
        id: `example-${dateKey}`,
        date: dateKey,
        status: 'present',
        checkIn: '09:00',
        checkOut: hasOt ? '20:00' : '18:00',
        breakMinutes: 60,
        note: hasOt ? 'Project deadline overtime' : '',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return items;
}
