import React from 'react';
import { ArrowRight, Mic, MicOff, Volume2, VolumeX, X } from 'lucide-react';
import { RecorderStatus } from '../../hooks/useRecorder';
import { Pillar, SessionPhase } from '../../types';
import { formatTimeMMSS } from '../../utils/dateUtils';
import { PILLAR_META } from '../../utils/pillarMeta';

interface SessionHeaderProps {
  pillar: Pillar;
  phases: SessionPhase[];
  currentPhase: SessionPhase;
  phaseSecondsLeft: number;
  chimesEnabled: boolean;
  silentMode: boolean;
  micStatus: RecorderStatus;
  isVoiceActive: boolean;
  isMicSilentWarning: boolean;
  micVerified: boolean;
  onToggleChimes: () => void;
  onOpenMicCheck: () => void;
  onSkipPhase: () => void;
  onExitSession: () => void;
}

const PHASE_META: Record<SessionPhase, { full: string; short: string }> = {
  input: { full: '1. Input (5p)', short: '1. Input' },
  reflex: { full: '2. Phản xạ 3s (5p)', short: '2. Phản xạ' },
  squeezer: { full: '3. Nén 2-1.5-1 (8p)', short: '3. Nén 2-1.5-1' },
  review: { full: '4. Review & Log (2p)', short: '4. Review' },
};

export const SessionHeader: React.FC<SessionHeaderProps> = ({
  pillar,
  phases,
  currentPhase,
  phaseSecondsLeft,
  chimesEnabled,
  silentMode,
  micStatus,
  isVoiceActive,
  isMicSilentWarning,
  micVerified,
  onToggleChimes,
  onOpenMicCheck,
  onSkipPhase,
  onExitSession,
}) => {
  const currentIdx = phases.indexOf(currentPhase);
  const pillarMeta = PILLAR_META[pillar];
  const isSilentOrBlocked =
    silentMode || micStatus === 'denied' || micStatus === 'unsupported';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto max-w-4xl px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onExitSession}
              aria-label="Thoát phiên tập"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:px-2.5"
            >
              <X className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Thoát</span>
            </button>

            <span
              className={`hidden items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline-flex ${pillarMeta.badgeClass}`}
            >
              {pillarMeta.labelEn}
            </span>

            <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100 sm:text-sm">
              <span className="sm:hidden">{PHASE_META[currentPhase].short}</span>
              <span className="hidden sm:inline">{PHASE_META[currentPhase].full}</span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100 sm:px-2.5 sm:text-sm">
              {formatTimeMMSS(phaseSecondsLeft)}
            </div>

            <button
              type="button"
              onClick={onOpenMicCheck}
              title={
                silentMode
                  ? 'Đang bật Chế độ yên tĩnh — bấm để kiểm tra hoặc bật lại Mic'
                  : isMicSilentWarning
                    ? 'Chưa nhận được tiếng nói — bấm để kiểm tra hoặc đổi Mic'
                    : micStatus === 'denied'
                      ? 'Không có quyền Mic — bấm để kiểm tra và cấp quyền'
                      : micStatus === 'unsupported'
                        ? 'Trình duyệt không hỗ trợ ghi âm'
                        : 'Bấm để kiểm tra Micro hoặc đổi thiết bị thu âm'
              }
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition ${
                isSilentOrBlocked || isMicSilentWarning
                  ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  : micStatus === 'recording'
                    ? isVoiceActive
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    : micVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isSilentOrBlocked ? (
                <MicOff className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <span className="relative flex items-center">
                  <Mic className="h-3.5 w-3.5 shrink-0" />
                  {isVoiceActive && (
                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                  )}
                </span>
              )}
              <span className="hidden md:inline">
                {silentMode
                  ? 'Yên tĩnh'
                  : micStatus === 'denied'
                    ? 'Lỗi Mic'
                    : micStatus === 'unsupported'
                      ? 'Không hỗ trợ'
                      : isMicSilentWarning
                        ? 'Chưa nghe thấy'
                        : micStatus === 'recording'
                          ? isVoiceActive
                            ? 'Đang nhận giọng'
                            : 'Đang thu'
                          : micVerified
                            ? 'Mic OK'
                            : 'Kiểm tra Mic'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleChimes}
              aria-label={chimesEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
              title={chimesEnabled ? 'Âm báo đang bật' : 'Âm báo đang tắt'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {chimesEnabled ? (
                <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {currentPhase !== 'review' && (
              <button
                type="button"
                onClick={onSkipPhase}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-50 px-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-300 dark:hover:bg-teal-900 sm:px-2.5"
              >
                <span className="sm:hidden">Tiếp</span>
                <span className="hidden sm:inline">Qua pha tiếp</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Linear phase progress bar */}
        <div
          className="mt-2.5 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}
        >
          {phases.map((p, idx) => {
            const isDone = idx < currentIdx;
            const isActive = idx === currentIdx;
            return (
              <div key={p} className="min-w-0 space-y-1">
                <div
                  className={`h-1.5 w-full rounded-full transition-colors ${
                    isDone
                      ? 'bg-teal-600'
                      : isActive
                        ? 'bg-teal-400 dark:bg-teal-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
                <p
                  className={`truncate text-[10px] font-medium sm:text-[11px] ${
                    isActive
                      ? 'text-teal-700 dark:text-teal-300'
                      : isDone
                        ? 'text-slate-600 dark:text-slate-300'
                        : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span className="sm:hidden">{PHASE_META[p].short}</span>
                  <span className="hidden sm:inline">{PHASE_META[p].full}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
};
