import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Flame,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { RecordedClip } from '../../hooks/useRecorder';
import { AddCustomChunkPayload, LogSessionPayload } from '../../hooks/useAppStore';
import { Pillar, SessionLog, SessionMode } from '../../types';
import { formatTimeMMSS } from '../../utils/dateUtils';
import { PILLAR_META } from '../../utils/pillarMeta';

interface PhaseReviewProps {
  pillar: Pillar;
  mode: SessionMode;
  speakingMinutes: number;
  round3Clip: RecordedClip | null;
  squeezerClips?: RecordedClip[];
  phase2Clips: RecordedClip[];
  currentStreak: number;
  sessionsThisWeek: number;
  onOpenMicCheck: () => void;
  onAddCustomChunk: (payload: AddCustomChunkPayload) => void;
  onLogSession: (payload: LogSessionPayload) => SessionLog;
  onSessionCompleteSound: () => void;
  onBackToDashboard: () => void;
}

const FLUENCY_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Khựng',
  2: 'Ngắt',
  3: 'Ổn',
  4: 'Mượt',
  5: 'Tự tin',
};

export const PhaseReview: React.FC<PhaseReviewProps> = ({
  pillar,
  mode,
  speakingMinutes,
  round3Clip,
  squeezerClips = [],
  phase2Clips,
  currentStreak,
  sessionsThisWeek,
  onOpenMicCheck,
  onAddCustomChunk,
  onLogSession,
  onSessionCompleteSound,
  onBackToDashboard,
}) => {
  const allClips = useMemo(() => {
    const seen = new Set<string>();
    const list: RecordedClip[] = [];
    for (const clip of [...(round3Clip ? [round3Clip] : []), ...squeezerClips, ...phase2Clips]) {
      if (!seen.has(clip.id)) {
        seen.add(clip.id);
        list.push(clip);
      }
    }
    return list;
  }, [round3Clip, squeezerClips, phase2Clips]);

  const [selectedClipId, setSelectedClipId] = useState<string | null>(
    () => allClips[0]?.id ?? null
  );

  useEffect(() => {
    if (allClips.length > 0 && !allClips.some((c) => c.id === selectedClipId)) {
      setSelectedClipId(allClips[0].id);
    }
  }, [allClips, selectedClipId]);

  const activeClip = useMemo(
    () => allClips.find((c) => c.id === selectedClipId) ?? allClips[0] ?? null,
    [allClips, selectedClipId]
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [effectiveDurationSec, setEffectiveDurationSec] = useState(
    activeClip?.durationSec ?? 0
  );

  const [fluencyRating, setFluencyRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [translationLevel, setTranslationLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [note, setNote] = useState('');

  const [showChunkInput, setShowChunkInput] = useState(false);
  const [customPhrase, setCustomPhrase] = useState('');
  const [customNuance, setCustomNuance] = useState('');

  const [savedLog, setSavedLog] = useState<SessionLog | null>(null);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setEffectiveDurationSec(activeClip?.durationSec ?? 0);
  }, [activeClip]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      void audio.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
    }
  };

  const handlePlayLast30s = () => {
    const audio = audioRef.current;
    if (!audio || !activeClip) return;
    const rawDuration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : activeClip.durationSec;
    const startAt = Math.max(0, rawDuration - 30);
    audio.currentTime = startAt;
    setCurrentTimeSec(startAt);
    void audio.play().catch(() => setIsPlaying(false));
    setIsPlaying(true);
  };

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = nextTime;
    setCurrentTimeSec(nextTime);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customPhrase.trim()) {
      onAddCustomChunk({
        phrase: customPhrase.trim(),
        nuanceVi: customNuance.trim() || 'Cụm từ cần luyện thêm sau buổi nói.',
        pillar,
      });
    }
    const created = onLogSession({
      pillar,
      mode,
      speakingMinutes,
      fluencyRating,
      translationLevel,
      note,
    });
    setSavedLog(created);
    onSessionCompleteSound();
  };

  if (savedLog) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-5 text-center shadow-sm dark:border-emerald-900 dark:bg-slate-900 sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          Tuyệt vời! Đã hoàn thành buổi luyện hôm nay
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Bạn vừa đầu tư thêm {savedLog.speakingMinutes} phút nói tiếng Anh chủ động cho mảng{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {PILLAR_META[savedLog.pillar].labelVi}
          </strong>
          .
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800 sm:gap-3 sm:p-4">
          <div>
            <div className="flex items-center justify-center gap-1 text-lg font-bold text-amber-600 dark:text-amber-400">
              <Flame className="h-5 w-5" />
              <span>{currentStreak}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Chuỗi ngày</p>
          </div>
          <div>
            <div className="text-lg font-bold text-teal-600 dark:text-teal-400">
              {sessionsThisWeek} / 6
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Tuần này</p>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {savedLog.speakingMinutes}p
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Thời gian nói</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
        >
          <Sparkles className="h-4 w-4" />
          <span>Quay về Dashboard</span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 sm:space-y-5">
      {/* Audio Playback Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <span className="inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
          Pha 4 • Review &amp; Log (2 phút)
        </span>
        <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
          Nghe lại bản thu &amp; Chấm điểm độ trôi chảy
        </h2>

        {activeClip ? (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/70 sm:p-4">
            {!activeClip.hadVoice && (
              <div className="flex flex-col items-start justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    ⚠️ Bản thu này gần như không có tiếng nói (âm lượng quá nhỏ hoặc chọn nhầm Micro).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenMicCheck}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <Mic className="h-3 w-3" />
                  <span>Kiểm tra Micro</span>
                </button>
              </div>
            )}

            {allClips.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {allClips.map((clip) => (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => setSelectedClipId(clip.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      clip.id === activeClip.id
                        ? 'bg-teal-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {clip.label}
                  </button>
                ))}
              </div>
            )}

            <audio
              ref={audioRef}
              src={activeClip.url}
              onLoadedMetadata={(e) => {
                const d = e.currentTarget.duration;
                if (Number.isFinite(d) && d > 0) setEffectiveDurationSec(d);
              }}
              onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Nghe bản thu'}</span>
              </button>

              <button
                type="button"
                onClick={handlePlayLast30s}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Nghe 30 giây cuối</span>
              </button>

              <a
                href={activeClip.url}
                download={`lunchfluency-${pillar}.${
                  activeClip.mimeType.includes('mp4') ? 'm4a' : 'webm'
                }`}
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải về</span>
              </a>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                aria-label="Tua đoạn ghi âm"
                min={0}
                max={Math.max(1, effectiveDurationSec)}
                step={0.5}
                value={Math.min(currentTimeSec, Math.max(1, effectiveDurationSec))}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-teal-600"
              />
              <span className="shrink-0 font-mono text-xs font-medium text-slate-600 dark:text-slate-300">
                {formatTimeMMSS(currentTimeSec)} / {formatTimeMMSS(effectiveDurationSec)}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            Chưa có file ghi âm (đang bật Chế độ yên tĩnh hoặc Micro chưa được cấp quyền). Đồng hồ và bài tập vẫn hoàn tất bình thường — hãy tự chấm điểm cảm nhận bên dưới để lưu chuỗi ngày nhé!
          </p>
        )}
      </div>

      {/* 2 Quick self-checks */}
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
            1. Cảm giác trôi chảy hôm nay (1–5)
          </label>
          <div className="mt-2.5 grid grid-cols-5 gap-1.5 sm:gap-2">
            {([1, 2, 3, 4, 5] as const).map((rating) => (
              <button
                key={rating}
                type="button"
                onClick={() => setFluencyRating(rating)}
                className={`rounded-xl border px-1 py-2.5 text-center transition sm:px-2 ${
                  fluencyRating === rating
                    ? 'border-teal-500 bg-teal-50 text-teal-800 ring-1 ring-teal-500 dark:bg-teal-950/70 dark:text-teal-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span className="block text-base font-bold">{rating}</span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight">
                  {FLUENCY_LABELS[rating]}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
            2. Mức độ phải dịch thầm tiếng Việt trong đầu
          </label>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { value: 'low', label: 'Ít (Low)', desc: 'Nghĩ thẳng tiếng Anh' },
                { value: 'medium', label: 'Vừa (Medium)', desc: 'Thỉnh thoảng dịch thầm' },
                { value: 'high', label: 'Nhiều (High)', desc: 'Còn dịch từng câu' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTranslationLevel(opt.value)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  translationLevel === opt.value
                    ? 'border-teal-500 bg-teal-50 text-teal-800 ring-1 ring-teal-500 dark:bg-teal-950/70 dark:text-teal-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span className="block text-xs font-bold">{opt.label}</span>
                <span className="mt-0.5 block text-[11px] opacity-80">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="session-note"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            Ghi chú nhanh 1 dòng (tùy chọn)
          </label>
          <input
            id="session-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Lượt 3 nói mượt hơn hẳn lượt 1, chỉ khựng chỗ nói về thời tiết..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          {!showChunkInput ? (
            <button
              type="button"
              onClick={() => setShowChunkInput(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm cụm từ mình vừa bị khựng vào Chunk Bank</span>
            </button>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Thêm cụm từ mới (sẽ lưu cùng lúc khi hoàn thành):
              </p>
              <input
                type="text"
                value={customPhrase}
                onChange={(e) => setCustomPhrase(e.target.value)}
                placeholder="Cụm tiếng Anh (VD: let me get back to you on that)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={customNuance}
                onChange={(e) => setCustomNuance(e.target.value)}
                placeholder="Ghi chú sắc thái tiếng Việt..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Hoàn thành &amp; Lưu chuỗi ngày</span>
        </button>
      </div>
    </form>
  );
};
