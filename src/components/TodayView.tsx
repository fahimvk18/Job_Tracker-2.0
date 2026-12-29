import React from 'react';
import { Coffee, Pause, Play, Plus, Square } from 'lucide-react';
import type {
  ActiveShift,
  AttendanceEntry,
  AttendanceStatus,
  MonthlySummary,
  PaySettings,
} from '../types/job';
import {
  STATUS_LABELS,
  computeActiveShiftPay,
  computeDayPay,
  formatDisplayDate,
  formatDuration,
  formatHours,
  formatMoney,
  getRecentWeekDates,
  parseDateKey,
} from '../utils/calculations';

interface TodayViewProps {
  todayKey: string;
  entries: AttendanceEntry[];
  settings: PaySettings;
  activeShift: ActiveShift | null;
  nowMs: number;
  summary: MonthlySummary;
  onStartShift: () => void;
  onToggleBreak: () => void;
  onEndShift: () => void;
  onQuickMark: (status: AttendanceStatus) => void;
  onOpenDate: (dateKey: string) => void;
  onLoadExamples: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  todayKey,
  entries,
  settings,
  activeShift,
  nowMs,
  summary,
  onStartShift,
  onToggleBreak,
  onEndShift,
  onQuickMark,
  onOpenDate,
  onLoadExamples,
}) => {
  const todayEntry = entries.find((e) => e.date === todayKey) ?? null;
  const liveShift = computeActiveShiftPay(activeShift, settings, nowMs);
  const isOnBreak = Boolean(activeShift?.breakStartedAt);

  const weekDates = getRecentWeekDates(todayKey);
  const todayComputed = todayEntry ? computeDayPay(todayEntry, settings) : null;

  const progressPct = Math.min(
    100,
    Math.round(((activeShift ? liveShift.hours : todayComputed?.totalHours ?? 0) / Math.max(1, settings.dailyRegularHours)) * 100),
  );
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  const quickStatuses: AttendanceStatus[] = ['present', 'half-day', 'leave', 'holiday', 'absent'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Live Salary Counter */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Earned this month
                {activeShift ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className={isOnBreak ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}>
                      {isOnBreak ? 'Break paused' : 'Counting live'}
                    </span>
                  </>
                ) : null}
              </p>
              <div className="mt-2 font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-white break-all">
                {formatMoney(summary.netPay, settings.currency)}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {settings.payType === 'monthly'
                  ? `Monthly ${formatMoney(settings.monthlySalary, settings.currency, 0)}`
                  : `Hourly ${formatMoney(settings.hourlyRate, settings.currency)}/hr`}
                <span aria-hidden="true"> · </span>
                <span>{formatMoney(summary.effectiveHourlyRate, settings.currency)}/hr base</span>
                <span aria-hidden="true"> · </span>
                <span>{settings.overtimeMultiplier}× overtime</span>
              </p>
            </div>

            <div className="shrink-0 relative w-20 h-20 flex items-center justify-center" aria-label={`Daily target ${progressPct}% complete`}>
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  strokeWidth="6"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className={
                    activeShift && liveShift.overtimeHours > 0
                      ? 'stroke-amber-500 transition-[stroke-dashoffset] duration-300'
                      : 'stroke-emerald-600 dark:stroke-emerald-400 transition-[stroke-dashoffset] duration-300'
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {progressPct}%
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {settings.dailyRegularHours}h goal
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-baseline gap-4 tabular-nums">
              <div>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {activeShift ? 'Active shift' : 'Today logged'}
                </span>
                <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {activeShift
                    ? formatDuration(liveShift.elapsedMs)
                    : todayComputed
                      ? formatHours(todayComputed.totalHours)
                      : '00:00:00'}
                </span>
              </div>
              <div className="pl-4 border-l border-slate-200 dark:border-slate-800">
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  Today earned
                </span>
                <span className="font-mono text-xl font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatMoney(
                    activeShift ? liveShift.earned : todayComputed?.totalPay ?? 0,
                    settings.currency,
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {!activeShift ? (
                <button
                  type="button"
                  onClick={onStartShift}
                  className="flex-1 sm:flex-none min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Check In</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleBreak}
                    className="min-h-[46px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isOnBreak ? <Play className="w-4 h-4" /> : <Coffee className="w-4 h-4" />}
                    <span>{isOnBreak ? 'Resume' : 'Break'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onEndShift}
                    className="min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Check Out</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {activeShift && liveShift.overtimeHours > 0 && (
            <div className="mt-3 text-xs text-amber-700 dark:text-amber-400 flex items-center gap-2 tabular-nums">
              <Pause className="w-3.5 h-3.5 shrink-0" />
              <span>
                Overtime active: {formatHours(liveShift.overtimeHours)} past daily target
              </span>
            </div>
          )}
        </section>

        {/* Quick Attendance Control */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Today&apos;s Attendance
              </h2>
              <button
                type="button"
                onClick={() => onOpenDate(todayKey)}
                className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{todayEntry ? 'Edit Hours' : 'Custom Time'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {formatDisplayDate(todayKey, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
              {todayEntry ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {STATUS_LABELS[todayEntry.status]}
                  </span>
                </>
              ) : (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Not marked yet</span>
                </>
              )}
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {quickStatuses.map((status) => {
                const isActive = todayEntry?.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onQuickMark(status)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>Quick day jump</span>
              <span>Tap any day to edit</span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {weekDates.map((dk) => {
                const dt = parseDateKey(dk);
                const dayLetter = dt.toLocaleDateString(undefined, { weekday: 'narrow' });
                const dayNum = dt.getDate();
                const entry = entries.find((e) => e.date === dk);
                const isToday = dk === todayKey;
                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => onOpenDate(dk)}
                    className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors border ${
                      isToday
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white'
                        : entry
                          ? 'bg-emerald-50/80 text-emerald-900 border-emerald-200/80 hover:bg-emerald-100/80 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/60'
                          : 'bg-slate-50 text-slate-600 border-transparent hover:border-slate-200 dark:bg-slate-900/70 dark:text-slate-400 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="text-[11px] opacity-80">{dayLetter}</span>
                    <span className="text-sm font-semibold font-mono tabular-nums">{dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Days Present</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.presentDays + summary.halfDays * 0.5}
            <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
              /{settings.workingDaysPerMonth}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.leaveDays} leave · {summary.absentDays} absent
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Hours</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatHours(summary.totalWorkedHours)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatHours(summary.regularHours)} regular
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Overtime Earned</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-400">
            {formatMoney(summary.overtimePay, settings.currency, 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatHours(summary.overtimeHours)} at {settings.overtimeMultiplier}×
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Projected Month</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
            {formatMoney(summary.projectedPay, settings.currency, 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Base plus logged overtime
          </p>
        </div>
      </section>

      {entries.length === 0 && !activeShift && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No shifts logged yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Start a live shift with Check In, mark today&apos;s attendance above, or load sample days to see calculations in action.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadExamples}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Load Sample Month
          </button>
        </div>
      )}
    </div>
  );
};
