import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Mic,
  Moon,
  Sun,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { MicCheckModal } from '../components/MicCheckModal';
import { Navbar } from '../components/Navbar';
import { ImportResult, useAppStore } from '../hooks/useAppStore';
import { useTTS } from '../hooks/useTTS';
import { PhaseDurations } from '../types';
import { formatTimeMMSS, getTodayISO } from '../utils/dateUtils';
import { playSoundTogglePreview, unlockAudio } from '../utils/sound';

const DURATION_PRESETS: {
  id: string;
  label: string;
  desc: string;
  durations: PhaseDurations;
  highlight?: boolean;
}[] = [
  {
    id: 'standard_20m',
    label: 'Chuẩn 20 phút',
    desc: '5p / 5p / 8p / 2p',
    durations: { inputSec: 300, reflexSec: 300, squeezerSec: 480, reviewSec: 120 },
  },
  {
    id: 'short_12m',
    label: 'Ngắn gọn 12 phút',
    desc: '3p / 3p / 5p / 1p',
    durations: { inputSec: 180, reflexSec: 180, squeezerSec: 300, reviewSec: 60 },
  },
  {
    id: 'demo_1m',
    label: 'Demo nhanh 1 phút',
    desc: '15s / 15s / 20s / 10s',
    durations: { inputSec: 15, reflexSec: 15, squeezerSec: 20, reviewSec: 10 },
    highlight: true,
  },
];

const PHASE_DURATION_FIELDS: {
  key: keyof PhaseDurations;
  label: string;
}[] = [
  { key: 'inputSec', label: 'Pha 1: Input & Chunk Harvest' },
  { key: 'reflexSec', label: 'Pha 2: Phản xạ 3 giây' },
  { key: 'squeezerSec', label: 'Pha 3: Fluency Squeezer 2–1.5–1' },
  { key: 'reviewSec', label: 'Pha 4: Review & Log' },
];

const SPEED_OPTIONS = [0.85, 0.95, 1.0, 1.1, 1.15];

function isSameDurations(a: PhaseDurations, b: PhaseDurations): boolean {
  return (
    a.inputSec === b.inputSec &&
    a.reflexSec === b.reflexSec &&
    a.squeezerSec === b.squeezerSec &&
    a.reviewSec === b.reviewSec
  );
}

export const SettingsPage: React.FC = () => {
  const {
    chunks,
    sessions,
    milestones,
    settings,
    micVerified,
    updateSettings,
    exportBackup,
    importBackup,
  } = useAppStore();

  const tts = useTTS(settings.preferredLang, settings.voiceURI);
  const [isMicCheckOpen, setIsMicCheckOpen] = useState(false);
  const [importStatus, setImportStatus] = useState<ImportResult | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSessionSec =
    settings.phaseDurations.inputSec +
    settings.phaseDurations.reflexSec +
    settings.phaseDurations.squeezerSec +
    settings.phaseDurations.reviewSec;

  const savedChunksCount = chunks.filter((c) => c.inBank || c.isCustom).length;
  const completedMilestonesCount = milestones.filter((m) => m.completed).length;

  const handlePhaseDurationChange = (key: keyof PhaseDurations, rawVal: number) => {
    const clamped = Math.min(900, Math.max(10, Math.round(rawVal || 10)));
    updateSettings({
      phaseDurations: {
        ...settings.phaseDurations,
        [key]: clamped,
      },
    });
  };

  const handleToggleChimes = () => {
    const next = !settings.chimesEnabled;
    unlockAudio();
    updateSettings({ chimesEnabled: next });
    if (next) {
      playSoundTogglePreview(true);
    }
  };

  const handleExport = () => {
    const payload = exportBackup();
    const jsonText = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const filename = `lunchfluency-backup-${getTodayISO()}.json`;

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExportNotice(`Đã xuất file sao lưu ${filename}`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = importBackup(text);
      setImportStatus(result);
    } catch {
      setImportStatus({ ok: false, error: 'Không thể đọc nội dung file đã chọn.' });
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-3xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Cài đặt &amp; Đồng bộ dữ liệu
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
            Tùy chỉnh thời lượng 4 pha, giọng đọc tiếng Anh, thiết bị Micro và sao lưu dữ liệu giữa máy tính &amp; điện thoại.
          </p>
        </div>

        {/* Phase Durations & Presets */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                Thời lượng 4 pha phiên tập
              </h2>
            </div>
            <span className="rounded-full bg-teal-50 px-3 py-1 font-mono text-xs font-bold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              Tổng: {formatTimeMMSS(totalSessionSec)}
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {DURATION_PRESETS.map((preset) => {
              const active = isSameDurations(settings.phaseDurations, preset.durations);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateSettings({ phaseDurations: preset.durations })}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500 dark:border-teal-600 dark:bg-teal-950/50'
                      : preset.highlight
                        ? 'border-amber-200 bg-amber-50/50 hover:border-amber-300 dark:border-amber-900/60 dark:bg-amber-950/30'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {preset.highlight && (
                      <Zap className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {preset.label}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {preset.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-3.5">
            {PHASE_DURATION_FIELDS.map(({ key, label }) => {
              const sec = settings.phaseDurations[key];
              return (
                <div
                  key={key}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`duration-${key}`}
                      className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {label}
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                        {formatTimeMMSS(sec)}
                      </span>
                      <input
                        id={`duration-${key}`}
                        type="number"
                        min={10}
                        max={900}
                        step={5}
                        value={sec}
                        onChange={(e) => handlePhaseDurationChange(key, Number(e.target.value))}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <span className="text-[11px] text-slate-400">giây</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label={`Thanh trượt ${label}`}
                    min={10}
                    max={900}
                    step={5}
                    value={sec}
                    onChange={(e) => handlePhaseDurationChange(key, Number(e.target.value))}
                    className="mt-2 h-1.5 w-full cursor-pointer accent-teal-600"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* TTS Voice, Audio & Mic */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              Giọng đọc mẫu (TTS), Âm báo &amp; Micro
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Giọng tiếng Anh ưu tiên
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(['en-US', 'en-GB'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => updateSettings({ preferredLang: lang, voiceURI: '' })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      settings.preferredLang === lang
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lang === 'en-US' ? 'English (US)' : 'English (UK)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Tốc độ đọc mặc định
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => updateSettings({ speechRate: rate })}
                    className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                      Math.abs(settings.speechRate - rate) < 0.01
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-voice-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Chọn giọng đọc hệ thống
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              {tts.voices.length > 0 ? (
                <select
                  id="settings-voice-select"
                  value={tts.activeVoice?.voiceURI ?? ''}
                  onChange={(e) => updateSettings({ voiceURI: e.target.value })}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {tts.voices.slice(0, 15).map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  Trình duyệt chưa có gói giọng TTS — app sẽ tự tô sáng từng câu theo nhịp.
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  tts.speakPhrase("Right now, I'm juggling two projects, and we should be good to go by noon.", {
                    rate: settings.speechRate,
                    preferredLang: settings.preferredLang,
                    voiceURI: settings.voiceURI,
                  })
                }
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Nghe thử giọng đọc</span>
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleToggleChimes}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
            >
              <span>Âm báo chuyển pha</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  settings.chimesEnabled
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {settings.chimesEnabled ? 'Bật' : 'Tắt'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ silentMode: !settings.silentMode })}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
            >
              <span>Chế độ yên tĩnh</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  settings.silentMode
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {settings.silentMode ? 'Bật' : 'Tắt'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ darkMode: !settings.darkMode })}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
            >
              <span className="inline-flex items-center gap-1.5">
                {settings.darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                <span>Giao diện tối</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  settings.darkMode
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {settings.darkMode ? 'Tối' : 'Sáng'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {settings.silentMode
                ? 'Đang tắt ghi âm (Chế độ yên tĩnh)'
                : micVerified
                  ? '✅ Micro đã kiểm tra sẵn sàng'
                  : 'Kiểm tra thiết bị Micro đầu vào trước khi luyện'}
            </span>
            <button
              type="button"
              onClick={() => setIsMicCheckOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Kiểm tra Micro</span>
            </button>
          </div>
        </section>

        {/* Backup & Sync (.json Export / Import) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            Sao lưu &amp; Đồng bộ dữ liệu (.json)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Xuất toàn bộ lịch sử luyện nói, kho Chunks, cột mốc Stage 3–5 và cài đặt thành file <code>.json</code> để chuyển giữa máy tính công ty và điện thoại.
          </p>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium dark:bg-slate-800">
              {sessions.length} buổi tập
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium dark:bg-slate-800">
              {savedChunksCount} cụm từ đã lưu
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium dark:bg-slate-800">
              {completedMilestonesCount} cột mốc đã đạt
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span>Xuất dữ liệu (.json)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm"
            >
              <Upload className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>Nhập dữ liệu (.json)</span>
            </button>
          </div>

          {exportNotice && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{exportNotice}</span>
            </div>
          )}

          {importStatus && (
            <div
              className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                importStatus.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {importStatus.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{importStatus.ok ? importStatus.summary : importStatus.error}</span>
            </div>
          )}
        </section>
      </main>

      <MicCheckModal isOpen={isMicCheckOpen} onClose={() => setIsMicCheckOpen(false)} />
    </div>
  );
};
