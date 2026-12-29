import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Clock,
  HardDrive,
  Moon,
  Sun,
} from 'lucide-react';
import { AttendanceView } from './components/AttendanceView';
import { BackupView } from './components/BackupView';
import { EntrySheet } from './components/EntrySheet';
import { SummaryView } from './components/SummaryView';
import { TodayView } from './components/TodayView';
import type {
  ActiveShift,
  AppTab,
  AttendanceEntry,
  AttendanceStatus,
  BackupPayload,
  MonthlyAdjustment,
  PaySettings,
  ThemeMode,
} from './types/job';
import {
  buildMonthCsv,
  computeMonthlySummary,
  formatTimeInput,
  getMonthKey,
  toDateKey,
} from './utils/calculations';
import {
  APP_NAME,
  applyAndSaveTheme,
  buildBackupPayload,
  downloadTextFile,
  generateExampleEntries,
  loadActiveShift,
  loadAdjustments,
  loadEntries,
  loadSettings,
  loadTheme,
  saveActiveShift,
  saveAdjustments,
  saveEntries,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'today', label: 'Today', icon: Clock },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'summary', label: 'Summary', icon: BarChart3 },
  { id: 'backup', label: 'Backup', icon: HardDrive },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(new Date()));
  const [entries, setEntries] = useState<AttendanceEntry[]>(() => loadEntries());
  const [settings, setSettings] = useState<PaySettings>(() => loadSettings());
  const [activeShift, setActiveShift] = useState<ActiveShift | null>(() => loadActiveShift());
  const [adjustments, setAdjustments] = useState<Record<string, MonthlyAdjustment>>(() =>
    loadAdjustments(),
  );
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Apply and sync theme with system preference listener
  useEffect(() => {
    applyAndSaveTheme(theme);
    if (theme !== 'system' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applyAndSaveTheme('system');
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [theme]);

  // Live ticker while a shift is running
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date();
      setNowMs(now.getTime());
      const currentKey = toDateKey(now);
      setTodayKey((prev) => (prev === currentKey ? prev : currentKey));
    }, activeShift ? 1000 : 30000);
    return () => window.clearInterval(interval);
  }, [activeShift]);

  // Persist changes to localStorage
  useEffect(() => saveEntries(entries), [entries]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveActiveShift(activeShift), [activeShift]);
  useEffect(() => saveAdjustments(adjustments), [adjustments]);

  const currentAdjustment: MonthlyAdjustment = adjustments[selectedMonth] ?? {
    bonus: settings.monthlyBonus || 0,
    deduction: settings.monthlyDeduction || 0,
  };

  const todaySummary = useMemo(
    () =>
      computeMonthlySummary(
        getMonthKey(todayKey),
        entries,
        settings,
        adjustments[getMonthKey(todayKey)],
        activeShift,
        nowMs,
      ),
    [todayKey, entries, settings, adjustments, activeShift, nowMs],
  );

  const selectedMonthSummary = useMemo(
    () =>
      computeMonthlySummary(
        selectedMonth,
        entries,
        settings,
        adjustments[selectedMonth],
        activeShift,
        nowMs,
      ),
    [selectedMonth, entries, settings, adjustments, activeShift, nowMs],
  );

  const upsertEntry = useCallback((nextEntry: AttendanceEntry) => {
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.date === nextEntry.date);
      if (idx === -1) return [...prev, nextEntry];
      const copy = [...prev];
      copy[idx] = nextEntry;
      return copy;
    });
  }, []);

  const deleteEntry = useCallback((dateKey: string) => {
    setEntries((prev) => prev.filter((e) => e.date !== dateKey));
    showToast('Entry deleted.');
  }, [showToast]);

  const handleStartShift = () => {
    const now = new Date();
    const key = toDateKey(now);
    setTodayKey(key);
    setActiveShift({
      date: key,
      startedAt: now.toISOString(),
      breakStartedAt: null,
      totalBreakMs: 0,
    });
    setNowMs(now.getTime());
    showToast('Shift started.');
  };

  const handleToggleBreak = () => {
    if (!activeShift) return;
    const now = Date.now();
    if (activeShift.breakStartedAt) {
      const breakMs = Math.max(0, now - new Date(activeShift.breakStartedAt).getTime());
      setActiveShift({
        ...activeShift,
        breakStartedAt: null,
        totalBreakMs: (activeShift.totalBreakMs || 0) + breakMs,
      });
      showToast('Break ended. Resuming shift.');
    } else {
      setActiveShift({
        ...activeShift,
        breakStartedAt: new Date(now).toISOString(),
      });
      showToast('Break started. Timer paused.');
    }
    setNowMs(now);
  };

  const handleEndShift = () => {
    if (!activeShift) return;
    const now = new Date();
    const startDate = new Date(activeShift.startedAt);
    const pendingBreakMs = activeShift.breakStartedAt
      ? Math.max(0, now.getTime() - new Date(activeShift.breakStartedAt).getTime())
      : 0;
    const totalBreakMinutes = Math.round(((activeShift.totalBreakMs || 0) + pendingBreakMs) / 60000);

    upsertEntry({
      id: `shift-${activeShift.date}`,
      date: activeShift.date,
      status: 'present',
      checkIn: formatTimeInput(startDate),
      checkOut: formatTimeInput(now),
      breakMinutes: totalBreakMinutes,
      manualOvertimeHours: null,
      note: 'Logged via live timer',
      updatedAt: now.toISOString(),
    });

    setActiveShift(null);
    setNowMs(now.getTime());
    showToast('Shift saved to attendance log.');
  };

  const handleQuickMark = (status: AttendanceStatus) => {
    const existing = entries.find((e) => e.date === todayKey);
    const isWork = status === 'present' || status === 'half-day';
    upsertEntry({
      id: existing?.id ?? `entry-${todayKey}`,
      date: todayKey,
      status,
      checkIn: isWork ? existing?.checkIn ?? '09:00' : undefined,
      checkOut: isWork
        ? existing?.checkOut ?? (status === 'half-day' ? '13:30' : '18:00')
        : undefined,
      breakMinutes: isWork ? existing?.breakMinutes ?? (status === 'half-day' ? 30 : 60) : 0,
      manualOvertimeHours: existing?.manualOvertimeHours ?? null,
      note: existing?.note ?? '',
      updatedAt: new Date().toISOString(),
    });
    showToast(`Marked today as ${status === 'half-day' ? 'Half Day' : status}.`);
  };

  const handleExportJson = () => {
    const payload = buildBackupPayload(settings, entries, adjustments, activeShift, theme);
    const filename = `job-tracker-backup-${todayKey}.json`;
    downloadTextFile(filename, JSON.stringify(payload, null, 2), 'application/json');
    showToast(`Downloaded ${filename}`);
  };

  const handleExportCsv = () => {
    const csv = buildMonthCsv(selectedMonth, entries, settings);
    const filename = `job-tracker-${selectedMonth}.csv`;
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
    showToast(`Downloaded ${filename}`);
  };

  const handleImportBackup = (payload: BackupPayload, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setEntries(payload.entries);
      setSettings(payload.settings);
      setAdjustments(payload.adjustments);
      setActiveShift(payload.activeShift);
      setTheme(payload.theme);
    } else {
      setEntries((prev) => {
        const byDate = new Map<string, AttendanceEntry>();
        for (const e of prev) byDate.set(e.date, e);
        for (const e of payload.entries) byDate.set(e.date, e);
        return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
      });
      setAdjustments((prev) => ({ ...prev, ...payload.adjustments }));
      setSettings(payload.settings);
    }
    showToast('Backup restored.');
  };

  const handleLoadExamples = () => {
    const examples = generateExampleEntries();
    setEntries((prev) => {
      const byDate = new Map<string, AttendanceEntry>();
      for (const e of prev) byDate.set(e.date, e);
      for (const e of examples) {
        if (!byDate.has(e.date)) byDate.set(e.date, e);
      }
      return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    });
    setSelectedMonth(getMonthKey(todayKey));
    showToast('Sample month loaded.');
  };

  const handleResetAll = () => {
    setEntries([]);
    setAdjustments({});
    setActiveShift(null);
    showToast('All local entries cleared.');
  };

  const toggleQuickTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    setTheme(isDarkNow ? 'light' : 'dark');
  };

  const editingEntry = editingDate ? entries.find((e) => e.date === editingDate) ?? null : null;

  const pageMeta: Record<AppTab, { title: string; subtitle: string }> = {
    today: {
      title: 'Today',
      subtitle: 'Live shift timer, daily attendance, and monthly salary counter',
    },
    attendance: {
      title: 'Attendance',
      subtitle: 'Calendar view and full daily overtime log',
    },
    summary: {
      title: 'Salary Summary',
      subtitle: 'Monthly earnings breakdown, weekly hours, and pay slip export',
    },
    backup: {
      title: 'Backup & Settings',
      subtitle: 'Pay rates, dark/light theme, local storage, and JSON restore',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F9] text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100">
      {/* Desktop Top Navigation Bar (3-zone contract) */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/90 dark:bg-[#0F151E]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {APP_NAME}
          </button>

          <nav className="flex items-center gap-7 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-slate-900 dark:text-white border-emerald-700 dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={activeShift ? handleEndShift : handleStartShift}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeShift
                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
              }`}
            >
              {activeShift ? 'Check Out' : 'Check In'}
            </button>
          </div>
        </div>
      </header>

      {/* Compact Mobile Top App Bar (48px) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/90 dark:bg-[#0F151E]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 pt-safe no-print">
        <div className="h-12 px-4 flex items-center justify-between gap-3">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {APP_NAME}
          </span>
          <button
            type="button"
            onClick={toggleQuickTheme}
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle dark or light mode"
          >
            <Sun className="w-4.5 h-4.5 hidden dark:block" />
            <Moon className="w-4.5 h-4.5 dark:hidden" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        <div className="flex items-start justify-between gap-4 mb-6 no-print">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {pageMeta[activeTab].title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {pageMeta[activeTab].subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleQuickTheme}
            className="hidden md:inline-flex min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            aria-label="Toggle theme"
          >
            <Sun className="w-4 h-4 hidden dark:block" />
            <Moon className="w-4 h-4 dark:hidden" />
            <span className="dark:hidden">Dark Mode</span>
            <span className="hidden dark:inline">Light Mode</span>
          </button>
        </div>

        {activeTab === 'today' && (
          <TodayView
            todayKey={todayKey}
            entries={entries}
            settings={settings}
            activeShift={activeShift}
            nowMs={nowMs}
            summary={todaySummary}
            onStartShift={handleStartShift}
            onToggleBreak={handleToggleBreak}
            onEndShift={handleEndShift}
            onQuickMark={handleQuickMark}
            onOpenDate={(dk) => setEditingDate(dk)}
            onLoadExamples={handleLoadExamples}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceView
            monthKey={selectedMonth}
            todayKey={todayKey}
            entries={entries}
            settings={settings}
            onChangeMonth={setSelectedMonth}
            onOpenDate={(dk) => setEditingDate(dk)}
          />
        )}

        {activeTab === 'summary' && (
          <SummaryView
            monthKey={selectedMonth}
            summary={selectedMonthSummary}
            settings={settings}
            adjustment={currentAdjustment}
            onChangeMonth={setSelectedMonth}
            onUpdateAdjustment={(next) =>
              setAdjustments((prev) => ({ ...prev, [selectedMonth]: next }))
            }
            onExportCsv={handleExportCsv}
          />
        )}

        {activeTab === 'backup' && (
          <BackupView
            settings={settings}
            theme={theme}
            entriesCount={entries.length}
            onSaveSettings={setSettings}
            onChangeTheme={setTheme}
            onExportJson={handleExportJson}
            onExportCsv={handleExportCsv}
            onImportBackup={handleImportBackup}
            onLoadExamples={handleLoadExamples}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (56px) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0F151E]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Edit / Add Entry Sheet */}
      <EntrySheet
        open={Boolean(editingDate)}
        dateKey={editingDate ?? todayKey}
        existingEntry={editingEntry}
        settings={settings}
        onClose={() => setEditingDate(null)}
        onSave={(entry) => {
          upsertEntry(entry);
          showToast('Attendance saved.');
        }}
        onDelete={deleteEntry}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-medium shadow-lg whitespace-nowrap no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
