import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BackupPayload, PaySettings, PayType, ThemeMode } from '../types/job';
import { CURRENCY_OPTIONS } from '../utils/calculations';
import { ANDROID_PACKAGE_NAME, APP_NAME, parseBackupJson } from '../utils/storage';

interface BackupViewProps {
  settings: PaySettings;
  theme: ThemeMode;
  entriesCount: number;
  onSaveSettings: (next: PaySettings) => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportBackup: (payload: BackupPayload, mode: 'replace' | 'merge') => void;
  onLoadExamples: () => void;
  onResetAll: () => void;
}

export const BackupView: React.FC<BackupViewProps> = ({
  settings,
  theme,
  entriesCount,
  onSaveSettings,
  onChangeTheme,
  onExportJson,
  onExportCsv,
  onImportBackup,
  onLoadExamples,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const updateField = <K extends keyof PaySettings>(key: K, value: PaySettings[K]) => {
    onSaveSettings({ ...settings, [key]: value });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = parseBackupJson(String(reader.result ?? ''));
        setPendingBackup(payload);
        setStatusMessage(null);
      } catch (err) {
        setPendingBackup(null);
        setStatusMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to read backup JSON file.',
        });
      }
    };
    reader.onerror = () => {
      setStatusMessage({ type: 'error', text: 'Could not read the selected file.' });
    };
    reader.readAsText(file);
  };

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
    { id: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Salary & Shift Settings */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Salary &amp; Shift Configuration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Changes save automatically on this device
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cfg-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Your Name
            </label>
            <input
              id="cfg-name"
              type="text"
              placeholder="e.g. Fahim Prodhan"
              value={settings.employeeName}
              onChange={(e) => updateField('employeeName', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label
              htmlFor="cfg-company"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Company / Workplace
            </label>
            <input
              id="cfg-company"
              type="text"
              placeholder="Optional"
              value={settings.company}
              onChange={(e) => updateField('company', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Pay Structure
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
              {(['monthly', 'hourly'] as PayType[]).map((type) => {
                const active = settings.payType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateField('payType', type)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors capitalize ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="cfg-currency"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Currency
            </label>
            <select
              id="cfg-currency"
              value={settings.currency}
              onChange={(e) => updateField('currency', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.symbol}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {settings.payType === 'monthly' ? (
            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="cfg-salary"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Monthly Salary
              </label>
              <input
                id="cfg-salary"
                type="number"
                min={0}
                value={settings.monthlySalary}
                onChange={(e) =>
                  updateField('monthlySalary', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
          ) : (
            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="cfg-hourly"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Hourly Rate
              </label>
              <input
                id="cfg-hourly"
                type="number"
                min={0}
                step="0.5"
                value={settings.hourlyRate}
                onChange={(e) =>
                  updateField('hourlyRate', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="cfg-days"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Work Days / Mo
            </label>
            <input
              id="cfg-days"
              type="number"
              min={1}
              max={31}
              value={settings.workingDaysPerMonth}
              onChange={(e) =>
                updateField(
                  'workingDaysPerMonth',
                  Math.max(1, Math.min(31, Number(e.target.value) || 26)),
                )
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="cfg-hours"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Hours / Day
            </label>
            <input
              id="cfg-hours"
              type="number"
              min={1}
              max={24}
              step="0.5"
              value={settings.dailyRegularHours}
              onChange={(e) =>
                updateField(
                  'dailyRegularHours',
                  Math.max(1, Math.min(24, Number(e.target.value) || 8)),
                )
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="cfg-ot"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              OT Multiplier
            </label>
            <input
              id="cfg-ot"
              type="number"
              min={1}
              max={5}
              step="0.25"
              value={settings.overtimeMultiplier}
              onChange={(e) =>
                updateField(
                  'overtimeMultiplier',
                  Math.max(1, Number(e.target.value) || 1.5),
                )
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Count leave days as paid
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.includePaidLeave}
              onClick={() => updateField('includePaidLeave', !settings.includePaidLeave)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                settings.includePaidLeave
                  ? 'bg-emerald-700 dark:bg-emerald-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  settings.includePaidLeave ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Count holidays as paid
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.includePaidHoliday}
              onClick={() => updateField('includePaidHoliday', !settings.includePaidHoliday)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                settings.includePaidHoliday
                  ? 'bg-emerald-700 dark:bg-emerald-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  settings.includePaidHoliday ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Theme, Backup & Restore */}
      <div className="lg:col-span-5 space-y-5">
        <section className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose light, dark, or match your phone setting
          </p>
          <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
            {themeOptions.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  className={`min-h-[42px] rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              JSON Backup &amp; Restore
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {entriesCount} attendance records stored locally on this device
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportJson}
              className="min-h-[46px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[46px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="w-full min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            Export Current Month as CSV
          </button>

          {pendingBackup && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
              <p className="text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                Ready to restore <span className="font-semibold">{pendingBackup.entries.length}</span>{' '}
                entries from backup exported{' '}
                {new Date(pendingBackup.exportedAt).toLocaleDateString()}.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onImportBackup(pendingBackup, 'merge');
                    setPendingBackup(null);
                    setStatusMessage({
                      type: 'success',
                      text: `Merged ${pendingBackup.entries.length} backup entries.`,
                    });
                  }}
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-emerald-700 text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-semibold"
                >
                  Merge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onImportBackup(pendingBackup, 'replace');
                    setPendingBackup(null);
                    setStatusMessage({
                      type: 'success',
                      text: `Restored ${pendingBackup.entries.length} entries (replaced existing data).`,
                    });
                  }}
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold"
                >
                  Replace All
                </button>
                <button
                  type="button"
                  onClick={() => setPendingBackup(null)}
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <p
              className={`text-xs font-medium ${
                statusMessage.type === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onLoadExamples();
                setStatusMessage({ type: 'success', text: 'Sample month entries added.' });
              }}
              className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Load Sample Month</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setStatusMessage({ type: 'success', text: 'Local data cleared.' });
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-rose-700 text-white text-xs font-semibold"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] px-2.5 rounded-lg text-xs text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#121821] border border-slate-200 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>{APP_NAME}</span>
          <span className="font-mono">{ANDROID_PACKAGE_NAME}</span>
        </section>
      </div>
    </div>
  );
};
