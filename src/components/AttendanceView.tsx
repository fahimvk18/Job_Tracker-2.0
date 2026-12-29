import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { AttendanceEntry, PaySettings } from '../types/job';
import {
  STATUS_LABELS,
  computeDayPay,
  formatDisplayDate,
  formatHours,
  formatMoney,
  formatMonthLabel,
  getMonthCalendarDays,
  shiftMonthKey,
} from '../utils/calculations';

type LogFilter = 'all' | 'present' | 'overtime' | 'leave' | 'absent';

interface AttendanceViewProps {
  monthKey: string;
  todayKey: string;
  entries: AttendanceEntry[];
  settings: PaySettings;
  onChangeMonth: (nextMonthKey: string) => void;
  onOpenDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  monthKey,
  todayKey,
  entries,
  settings,
  onChangeMonth,
  onOpenDate,
}) => {
  const [filter, setFilter] = useState<LogFilter>('all');

  const monthMap = useMemo(() => {
    const map = new Map<string, AttendanceEntry>();
    for (const entry of entries) {
      if (entry.date.startsWith(monthKey)) {
        map.set(entry.date, entry);
      }
    }
    return map;
  }, [entries, monthKey]);

  const calendarCells = useMemo(() => getMonthCalendarDays(monthKey), [monthKey]);

  const filteredEntries = useMemo(() => {
    return entries
      .filter((e) => e.date.startsWith(monthKey))
      .filter((e) => {
        if (filter === 'all') return true;
        if (filter === 'present') return e.status === 'present' || e.status === 'half-day';
        if (filter === 'overtime') return computeDayPay(e, settings).overtimeHours > 0;
        if (filter === 'leave') return e.status === 'leave' || e.status === 'holiday';
        if (filter === 'absent') return e.status === 'absent';
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, monthKey, filter, settings]);

  const filterTabs: Array<{ id: LogFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'present', label: 'Present' },
    { id: 'overtime', label: 'Overtime' },
    { id: 'leave', label: 'Leave' },
    { id: 'absent', label: 'Absent' },
  ];

  return (
    <div className="space-y-6">
      {/* Month Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 min-w-[168px] text-center">
            {formatMonthLabel(monthKey)}
          </h2>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenDate(todayKey.startsWith(monthKey) ? todayKey : `${monthKey}-01`)}
          className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Entry</span>
        </button>
      </div>

      {/* Responsive Split: Calendar + Chronological Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-medium text-slate-500 dark:text-slate-400 py-1"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((dk, idx) => {
              if (!dk) {
                return <div key={`empty-${idx}`} className="min-h-[44px]" />;
              }
              const entry = monthMap.get(dk);
              const calc = entry ? computeDayPay(entry, settings) : null;
              const isToday = dk === todayKey;
              const dayNum = Number(dk.slice(8, 10));

              let cellStyle =
                'bg-slate-50/70 text-slate-700 border-transparent hover:border-slate-300 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:border-slate-700';
              let shortTag = '';

              if (entry) {
                if (entry.status === 'present') {
                  cellStyle =
                    calc && calc.overtimeHours > 0
                      ? 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/35 dark:text-amber-300 dark:border-amber-900/60'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/35 dark:text-emerald-300 dark:border-emerald-900/60';
                  shortTag = calc && calc.overtimeHours > 0 ? `+${calc.overtimeHours.toFixed(0)}h` : 'P';
                } else if (entry.status === 'half-day') {
                  cellStyle =
                    'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/35 dark:text-sky-300 dark:border-sky-900/60';
                  shortTag = '½';
                } else if (entry.status === 'leave' || entry.status === 'holiday') {
                  cellStyle =
                    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
                  shortTag = entry.status === 'leave' ? 'L' : 'H';
                } else if (entry.status === 'absent') {
                  cellStyle =
                    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/35 dark:text-rose-300 dark:border-rose-900/60';
                  shortTag = 'A';
                }
              }

              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => onOpenDate(dk)}
                  className={`min-h-[46px] rounded-xl border flex flex-col items-center justify-center transition-colors ${cellStyle} ${
                    isToday ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 dark:ring-offset-[#121821]' : ''
                  }`}
                >
                  <span className="font-mono tabular-nums text-xs font-semibold">{dayNum}</span>
                  <span className="text-[10px] leading-tight opacity-80 font-mono tabular-nums">
                    {shortTag || '·'}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>P Present</span>
            <span aria-hidden="true">·</span>
            <span>+h Overtime</span>
            <span aria-hidden="true">·</span>
            <span>½ Half Day</span>
            <span aria-hidden="true">·</span>
            <span>L Leave</span>
            <span aria-hidden="true">·</span>
            <span>H Holiday</span>
            <span aria-hidden="true">·</span>
            <span>A Absent</span>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Entries ({filteredEntries.length})
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-x-auto">
              {filterTabs.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching attendance records
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tap any date on the calendar or press Add Entry to log a shift.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredEntries.map((entry) => {
                const calc = computeDayPay(entry, settings);
                const statusColor =
                  entry.status === 'absent'
                    ? 'text-rose-700 dark:text-rose-400'
                    : entry.status === 'present' && calc.overtimeHours > 0
                      ? 'text-amber-700 dark:text-amber-400'
                      : entry.status === 'present'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400';

                return (
                  <li key={entry.date}>
                    <button
                      type="button"
                      onClick={() => onOpenDate(entry.date)}
                      className="w-full min-h-[64px] px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {formatDisplayDate(entry.date)}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className={`text-xs font-medium ${statusColor}`}>
                            {STATUS_LABELS[entry.status]}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
                          {entry.checkIn && entry.checkOut
                            ? `${entry.checkIn}–${entry.checkOut}`
                            : 'No clock times'}
                          {calc.totalHours > 0 ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{formatHours(calc.totalHours)}</span>
                            </>
                          ) : null}
                          {calc.overtimeHours > 0 ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="text-amber-700 dark:text-amber-400">
                                {formatHours(calc.overtimeHours)} overtime
                              </span>
                            </>
                          ) : null}
                          {entry.note ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{entry.note}</span>
                            </>
                          ) : null}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="block font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatMoney(calc.totalPay, settings.currency)}
                        </span>
                        {calc.overtimePay > 0 && (
                          <span className="block font-mono tabular-nums text-[11px] text-amber-700 dark:text-amber-400">
                            +{formatMoney(calc.overtimePay, settings.currency, 0)} OT
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
