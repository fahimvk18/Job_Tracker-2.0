import React, { useEffect, useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { AttendanceEntry, AttendanceStatus, PaySettings } from '../types/job';
import {
  STATUS_LABELS,
  computeDayPay,
  formatDisplayDate,
  formatHours,
  formatMoney,
} from '../utils/calculations';

interface EntrySheetProps {
  open: boolean;
  dateKey: string;
  existingEntry: AttendanceEntry | null;
  settings: PaySettings;
  onClose: () => void;
  onSave: (entry: AttendanceEntry) => void;
  onDelete: (dateKey: string) => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['present', 'half-day', 'leave', 'holiday', 'absent'];

export const EntrySheet: React.FC<EntrySheetProps> = ({
  open,
  dateKey,
  existingEntry,
  settings,
  onClose,
  onSave,
  onDelete,
}) => {
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [checkIn, setCheckIn] = useState('09:00');
  const [checkOut, setCheckOut] = useState('18:00');
  const [breakMinutes, setBreakMinutes] = useState('60');
  const [useManualOt, setUseManualOt] = useState(false);
  const [manualOt, setManualOt] = useState('0');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (existingEntry) {
      setStatus(existingEntry.status);
      setCheckIn(existingEntry.checkIn ?? '09:00');
      setCheckOut(existingEntry.checkOut ?? '18:00');
      setBreakMinutes(String(existingEntry.breakMinutes ?? 60));
      const hasManual =
        existingEntry.manualOvertimeHours !== null &&
        existingEntry.manualOvertimeHours !== undefined;
      setUseManualOt(hasManual);
      setManualOt(hasManual ? String(existingEntry.manualOvertimeHours) : '0');
      setNote(existingEntry.note ?? '');
    } else {
      setStatus('present');
      setCheckIn('09:00');
      setCheckOut('18:00');
      setBreakMinutes('60');
      setUseManualOt(false);
      setManualOt('0');
      setNote('');
    }
  }, [open, dateKey, existingEntry]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const draftEntry: AttendanceEntry = useMemo(
    () => ({
      id: existingEntry?.id ?? `entry-${dateKey}`,
      date: dateKey,
      status,
      checkIn: status === 'present' || status === 'half-day' ? checkIn : undefined,
      checkOut: status === 'present' || status === 'half-day' ? checkOut : undefined,
      breakMinutes: Math.max(0, Number(breakMinutes) || 0),
      manualOvertimeHours: useManualOt ? Math.max(0, Number(manualOt) || 0) : null,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
    }),
    [existingEntry, dateKey, status, checkIn, checkOut, breakMinutes, useManualOt, manualOt, note],
  );

  const preview = useMemo(() => computeDayPay(draftEntry, settings), [draftEntry, settings]);

  if (!open) return null;

  const isWorkDay = status === 'present' || status === 'half-day';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draftEntry);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-[#121821] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="entry-sheet-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              {existingEntry ? 'Edit Attendance' : 'Log Attendance'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {formatDisplayDate(dateKey, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Status
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`min-h-[44px] px-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    {STATUS_LABELS[opt]}
                  </button>
                );
              })}
            </div>
          </div>

          {isWorkDay && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="entry-check-in"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Check In
                </label>
                <input
                  id="entry-check-in"
                  type="time"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="entry-check-out"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Check Out
                </label>
                <input
                  id="entry-check-out"
                  type="time"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="entry-break"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Break (min)
                </label>
                <input
                  id="entry-break"
                  type="number"
                  min={0}
                  max={480}
                  value={breakMinutes}
                  onChange={(e) => setBreakMinutes(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          )}

          <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-4 py-2">
              <div>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Override overtime hours
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Leave off to calculate automatically against {settings.dailyRegularHours}h target
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={useManualOt}
                onClick={() => {
                  const next = !useManualOt;
                  setUseManualOt(next);
                  if (next && manualOt === '0') {
                    setManualOt(preview.overtimeHours.toFixed(1));
                  }
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  useManualOt ? 'bg-emerald-700 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    useManualOt ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {useManualOt && (
              <div className="mt-2">
                <label
                  htmlFor="entry-manual-ot"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Overtime Hours ({settings.overtimeMultiplier}× rate)
                </label>
                <input
                  id="entry-manual-ot"
                  type="number"
                  min={0}
                  max={24}
                  step="0.25"
                  value={manualOt}
                  onChange={(e) => setManualOt(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="entry-note"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Notes
            </label>
            <input
              id="entry-note"
              type="text"
              placeholder="Optional shift details or task note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 px-4 py-3 flex items-center justify-between gap-4 border border-slate-200/80 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              <span>{formatHours(preview.regularHours)} regular</span>
              <span aria-hidden="true"> · </span>
              <span className={preview.overtimeHours > 0 ? 'text-amber-700 dark:text-amber-400 font-medium' : ''}>
                {formatHours(preview.overtimeHours)} overtime
              </span>
            </div>
            <div className="text-right font-mono tabular-nums text-base font-semibold text-emerald-700 dark:text-emerald-400">
              {formatMoney(preview.totalPay, settings.currency)}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1 pb-safe">
            {existingEntry && (
              <button
                type="button"
                onClick={() => {
                  onDelete(dateKey);
                  onClose();
                }}
                className="min-h-[46px] px-4 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
