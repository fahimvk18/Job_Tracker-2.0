import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import type { MonthlyAdjustment, MonthlySummary, PaySettings } from '../types/job';
import {
  formatHours,
  formatMoney,
  formatMonthLabel,
  shiftMonthKey,
} from '../utils/calculations';

interface SummaryViewProps {
  monthKey: string;
  summary: MonthlySummary;
  settings: PaySettings;
  adjustment: MonthlyAdjustment;
  onChangeMonth: (nextMonthKey: string) => void;
  onUpdateAdjustment: (next: MonthlyAdjustment) => void;
  onExportCsv: () => void;
}

export const SummaryView: React.FC<SummaryViewProps> = ({
  monthKey,
  summary,
  settings,
  adjustment,
  onChangeMonth,
  onUpdateAdjustment,
  onExportCsv,
}) => {
  const maxWeeklyTotal = useMemo(() => {
    const highest = Math.max(
      10,
      ...summary.weeklyBreakdown.map((w) => w.regularHours + w.overtimeHours),
    );
    return Math.ceil(highest / 5) * 5;
  }, [summary.weeklyBreakdown]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Print Slip</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Pay Slip Breakdown */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Monthly salary statement
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {formatMonthLabel(monthKey)}
                </h3>
                {(settings.employeeName || settings.jobTitle || settings.company) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {[settings.employeeName, settings.jobTitle, settings.company]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-slate-400">Net payable</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {formatMoney(summary.netPay, settings.currency)}
                </p>
              </div>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">
                  Base earnings ({summary.presentDays} full, {summary.halfDays} half
                  {settings.includePaidLeave && summary.leaveDays > 0
                    ? `, ${summary.leaveDays} paid leave`
                    : ''}
                  {settings.includePaidHoliday && summary.holidayDays > 0
                    ? `, ${summary.holidayDays} holiday`
                    : ''}
                  )
                </dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatMoney(summary.basePay, settings.currency)}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">
                  Overtime pay ({formatHours(summary.overtimeHours)} at {settings.overtimeMultiplier}×)
                </dt>
                <dd className="font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400">
                  +{formatMoney(summary.overtimePay, settings.currency)}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">Bonus / allowances</dt>
                <dd className="font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                  +{formatMoney(summary.bonus, settings.currency)}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-slate-600 dark:text-slate-400">Deductions / advances</dt>
                <dd className="font-mono tabular-nums font-medium text-rose-700 dark:text-rose-400">
                  -{formatMoney(summary.deduction, settings.currency)}
                </dd>
              </div>

              <div className="pt-4 pb-1 flex items-center justify-between gap-4 text-base font-semibold">
                <dt className="text-slate-900 dark:text-slate-100">Net total</dt>
                <dd className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatMoney(summary.netPay, settings.currency)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
            <div>
              <label
                htmlFor="month-bonus"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Adjust month bonus ({settings.currency})
              </label>
              <input
                id="month-bonus"
                type="number"
                min={0}
                step="50"
                value={adjustment.bonus}
                onChange={(e) =>
                  onUpdateAdjustment({
                    ...adjustment,
                    bonus: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label
                htmlFor="month-deduction"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Adjust month deduction ({settings.currency})
              </label>
              <input
                id="month-deduction"
                type="number"
                min={0}
                step="50"
                value={adjustment.deduction}
                onChange={(e) =>
                  onUpdateAdjustment({
                    ...adjustment,
                    deduction: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </section>

        {/* Weekly Hours Chart (SVG) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Weekly Hours
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Regular shift time compared to overtime logged
            </p>

            <div className="mt-6 space-y-4">
              {summary.weeklyBreakdown.map((week) => {
                const regPct = (week.regularHours / maxWeeklyTotal) * 100;
                const otPct = (week.overtimeHours / maxWeeklyTotal) * 100;
                const total = week.regularHours + week.overtimeHours;
                return (
                  <div key={week.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {week.label}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {formatHours(total)}
                        {week.overtimeHours > 0 ? ` (${formatHours(week.overtimeHours)} OT)` : ''}
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500 transition-[width] duration-300"
                        style={{ width: `${Math.min(100, regPct)}%` }}
                      />
                      <div
                        className="h-full bg-amber-500 transition-[width] duration-300"
                        style={{ width: `${Math.min(100 - regPct, otPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
                Regular
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                Overtime
              </span>
            </div>
            <span className="font-mono tabular-nums">
              {formatHours(summary.totalWorkedHours)} total
            </span>
          </div>
        </section>
      </div>

      {/* Attendance Count Breakdown */}
      <section className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-5 grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Present</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-emerald-700 dark:text-emerald-400">
            {summary.presentDays}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Half Day</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.halfDays}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Leave</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.leaveDays}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Holiday</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.holidayDays}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Absent</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-rose-700 dark:text-rose-400">
            {summary.absentDays}
          </p>
        </div>
      </section>
    </div>
  );
};
