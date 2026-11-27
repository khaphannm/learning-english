import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  HelpCircle,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Wind,
} from 'lucide-react';
import { RecordedClip, RecorderStatus, StartRecordingMeta } from '../../hooks/useRecorder';
import { AppSettings, ChunkItem, DailyLessonPack } from '../../types';
import { formatTimeMMSS } from '../../utils/dateUtils';
import { playPhaseChangeChime, playStartSpeakingChime } from '../../utils/sound';
import { VoiceLevelBars } from '../MicCheckModal';

interface PhaseSqueezerProps {
  pack: DailyLessonPack;
  featuredChunks: ChunkItem[];
  settings: AppSettings;
  micStatus: RecorderStatus;
  inputLevel: number;
  isVoiceActive: boolean;
  hadVoiceInClip: boolean;
  isMicSilentWarning: boolean;
  activeDeviceLabel: string;
  isMicCheckOpen: boolean;
  prepareMic: () => Promise<boolean>;
  startRecording: (meta: StartRecordingMeta) => Promise<boolean>;
  stopRecording: () => Promise<RecordedClip | null>;
  abortRecording: () => void;
  onOpenMicCheck: () => void;
  onRoundClipRecorded?: (clip: RecordedClip) => void;
  onSpeakingTick: (isSpeaking: boolean) => void;
  onCompleteSqueezer: (round3Clip: RecordedClip | null) => void;
}

type SqueezerStage = 'ready' | 'round1' | 'rest1' | 'round2' | 'rest2' | 'round3';

const STAGE_CONFIG: Record<
  Exclude<SqueezerStage, 'ready'>,
  {
    label: string;
    subtitle: string;
    durationSec: number;
    isRest: boolean;
    recordLabel?: string;
  }
> = {
  round1: {
    label: 'Lượt 1 / 3 — 2 Phút (120s)',
    subtitle: 'Kể đầy đủ câu chuyện, ưu tiên nói trôi chảy không dừng lại tự sửa.',
    durationSec: 120,
    isRest: false,
    recordLabel: 'Pha 3 • Lượt 1 (120s)',
  },
  rest1: {
    label: 'Thở & Reset (15s)',
    subtitle: 'Chuẩn bị kể lại đúng câu chuyện vừa rồi, nhanh và gọn hơn ở Lượt 2.',
    durationSec: 15,
    isRest: true,
  },
  round2: {
    label: 'Lượt 2 / 3 — 1.5 Phút (90s)',
    subtitle: 'Cùng nội dung đó — cắt bớt ngập ngừng, nối ý mượt hơn!',
    durationSec: 90,
    isRest: false,
    recordLabel: 'Pha 3 • Lượt 2 (90s)',
  },
  rest2: {
    label: 'Thở & Reset (15s)',
    subtitle: 'Lượt cuối 60 giây sẽ thu âm để bạn đối chiếu và nghe lại ở Pha 4.',
    durationSec: 15,
    isRest: true,
  },
  round3: {
    label: 'Lượt 3 / 3 — 1 Phút (60s • Tự thu âm)',
    subtitle: 'Nén gọn hết cỡ, giữ nhịp đều và tự tin như đang nói chuyện thật!',
    durationSec: 60,
    isRest: false,
    recordLabel: 'Pha 3 • Lượt 3 (60s)',
  },
};

export const PhaseSqueezer: React.FC<PhaseSqueezerProps> = ({
  pack,
  featuredChunks,
  settings,
  micStatus,
  inputLevel,
  isVoiceActive,
  hadVoiceInClip,
  isMicSilentWarning,
  activeDeviceLabel,
  isMicCheckOpen,
  prepareMic,
  startRecording,
  stopRecording,
  abortRecording,
  onOpenMicCheck,
  onRoundClipRecorded,
  onSpeakingTick,
  onCompleteSqueezer,
}) => {
  const [stage, setStage] = useState<SqueezerStage>('ready');
  const [secondsLeft, setSecondsLeft] = useState(STAGE_CONFIG.round1.durationSec);
  const [openHintId, setOpenHintId] = useState<string | null>(null);
  const transitioningRef = useRef(false);

  const isActiveSpeaking = stage === 'round1' || stage === 'round2' || stage === 'round3';

  // Pre-warm mic on mount so Round 1 starts recording immediately
  useEffect(() => {
    if (!settings.silentMode && !isMicCheckOpen && micStatus === 'idle') {
      void prepareMic();
    }
  }, [settings.silentMode, isMicCheckOpen, micStatus, prepareMic]);

  // If user closed MicCheckModal during an active speaking round, resume recording
  useEffect(() => {
    if (
      !isMicCheckOpen &&
      isActiveSpeaking &&
      !settings.silentMode &&
      micStatus === 'ready' &&
      (stage === 'round1' || stage === 'round2' || stage === 'round3')
    ) {
      const recLabel = STAGE_CONFIG[stage].recordLabel;
      if (recLabel) {
        void startRecording({ label: recLabel, phase: 'squeezer' });
      }
    }
  }, [
    isMicCheckOpen,
    isActiveSpeaking,
    settings.silentMode,
    micStatus,
    stage,
    startRecording,
  ]);

  useEffect(() => {
    onSpeakingTick(isActiveSpeaking && !isMicCheckOpen);
    return () => onSpeakingTick(false);
  }, [isActiveSpeaking, isMicCheckOpen, onSpeakingTick]);

  useEffect(() => {
    return () => {
      abortRecording();
    };
  }, [abortRecording]);

  const enterStage = async (next: SqueezerStage) => {
    transitioningRef.current = false;
    if (next === 'ready') {
      abortRecording();
      setStage('ready');
      return;
    }

    const cfg = STAGE_CONFIG[next];
    setSecondsLeft(cfg.durationSec);
    setStage(next);

    if (!cfg.isRest && cfg.recordLabel) {
      playStartSpeakingChime(settings.chimesEnabled);
      await startRecording({
        label: cfg.recordLabel,
        phase: 'squeezer',
      });
    } else {
      playPhaseChangeChime(settings.chimesEnabled);
    }
  };

  useEffect(() => {
    if (stage === 'ready' || isMicCheckOpen || micStatus === 'requesting') return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [stage, isMicCheckOpen, micStatus]);

  useEffect(() => {
    if (stage === 'ready' || secondsLeft > 0 || transitioningRef.current) return;
    transitioningRef.current = true;

    if (stage === 'round1') {
      void stopRecording().then((clip) => {
        if (clip) onRoundClipRecorded?.(clip);
        void enterStage('rest1');
      });
    } else if (stage === 'rest1') {
      void enterStage('round2');
    } else if (stage === 'round2') {
      void stopRecording().then((clip) => {
        if (clip) onRoundClipRecorded?.(clip);
        void enterStage('rest2');
      });
    } else if (stage === 'rest2') {
      void enterStage('round3');
    } else if (stage === 'round3') {
      void stopRecording().then((clip) => {
        onCompleteSqueezer(clip);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, secondsLeft]);

  const handleRestartCurrentRound = () => {
    if (stage === 'ready') return;
    if (isActiveSpeaking) {
      abortRecording();
    }
    void enterStage(stage);
  };

  const activeCfg = stage === 'ready' ? null : STAGE_CONFIG[stage];

  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-5">
      {/* Topic + Memory cues */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <span className="inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
          Pha 3 • Fluency Squeezer 2 – 1.5 – 1 (8 phút)
        </span>
        <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl md:text-2xl">
          {pack.squeezerTopic}
        </h2>

        {/* 3 Target chunk memory cues */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Gợi ý cụm từ (bấm để xem lại sắc thái):
          </p>
          <div className="flex flex-wrap gap-2">
            {featuredChunks.map((chunk) => {
              const isOpen = openHintId === chunk.id;
              return (
                <button
                  key={chunk.id}
                  type="button"
                  onClick={() => setOpenHintId(isOpen ? null : chunk.id)}
                  className={`rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition ${
                    isOpen
                      ? 'border-teal-400 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/70 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {chunk.phrase}
                </button>
              );
            })}
          </div>
          {openHintId && (
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {featuredChunks.find((c) => c.id === openHintId)?.nuanceVi}
            </p>
          )}
        </div>

        {/* Paraphrase Rescue Tip */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/40">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            <span className="font-bold">Paraphrase Rescue Tip: </span>
            {pack.paraphraseTip}
          </div>
        </div>
      </div>

      {/* Timer & Round State Card (NO pause button during active speaking rounds) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {stage === 'ready' ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Bạn sẽ kể cùng một câu chuyện qua 3 lượt nén thời gian:{' '}
              <strong>120s → 90s → 60s</strong> (nghỉ 15s giữa các lượt). Các lượt nói sẽ tự thu âm để bạn kiểm tra lại ở Pha 4.
            </p>
            <div className="flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              {!settings.silentMode && (
                <button
                  type="button"
                  onClick={onOpenMicCheck}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
                >
                  <Mic className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>Kiểm tra Micro</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void enterStage('round1')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto"
              >
                <Play className="h-5 w-5" />
                <span>Bắt đầu Lượt 1 (120s)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  activeCfg?.isRest
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : micStatus === 'recording' && isVoiceActive
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : stage === 'round3'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                }`}
              >
                {activeCfg?.isRest ? (
                  <Wind className="h-3.5 w-3.5" />
                ) : micStatus === 'recording' ? (
                  <Mic className="h-3.5 w-3.5 animate-pulse" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 opacity-70" />
                )}
                <span>{activeCfg?.label}</span>
              </span>

              <div className="mt-4 font-mono text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
                {formatTimeMMSS(secondsLeft)}
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {activeCfg?.subtitle}
              </p>
            </div>

            {!activeCfg?.isRest && micStatus === 'recording' && (
              <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <VoiceLevelBars
                  level={inputLevel}
                  isVoiceActive={isVoiceActive}
                  barCount={9}
                />
                <p
                  className={`text-xs font-medium ${
                    hadVoiceInClip || isVoiceActive
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {hadVoiceInClip || isVoiceActive
                    ? '✅ Đang nhận giọng nói của bạn — giữ nhịp đều nhé!'
                    : '🎙️ Đang thu âm — hãy nói thành tiếng ngay!'}
                </p>
                {activeDeviceLabel && (
                  <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                    Micro: {activeDeviceLabel}
                  </p>
                )}
              </div>
            )}

            {!activeCfg?.isRest && isMicSilentWarning && (
              <div className="mx-auto flex max-w-md flex-col items-start justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-left dark:border-amber-800 dark:bg-amber-950/60 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Chưa nhận được âm thanh từ Micro! Có thể Mic đang tắt tiếng hoặc chọn nhầm thiết bị.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenMicCheck}
                  className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Kiểm tra / Đổi Mic
                </button>
              </div>
            )}

            {activeCfg && (
              <div className="mx-auto h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    activeCfg.isRest ? 'bg-sky-500' : 'bg-teal-600'
                  }`}
                  style={{ width: `${(secondsLeft / activeCfg.durationSec) * 100}%` }}
                />
              </div>
            )}

            <div className="flex flex-col items-center justify-center gap-2.5 pt-2">
              {!activeCfg?.isRest ? (
                <>
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                    Không tạm dừng — kẹt từ hãy dùng Paraphrase Rescue!
                  </p>
                  <button
                    type="button"
                    onClick={handleRestartCurrentRound}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Làm lại lượt này</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void enterStage(stage === 'rest1' ? 'round2' : 'round3')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <span>Vào lượt tiếp ngay</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
