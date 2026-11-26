import React, { useEffect, useState } from 'react';
import { ArrowRight, Mic, MicOff, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { RecordedClip, RecorderStatus, StartRecordingMeta } from '../../hooks/useRecorder';
import { useTTS } from '../../hooks/useTTS';
import { AppSettings, DailyLessonPack, SessionMode } from '../../types';
import { playCountdownTick, playStartSpeakingChime } from '../../utils/sound';

interface PhaseReflexProps {
  pack: DailyLessonPack;
  mode: SessionMode;
  settings: AppSettings;
  micStatus: RecorderStatus;
  startRecording: (meta: StartRecordingMeta) => Promise<boolean>;
  stopRecording: () => Promise<RecordedClip | null>;
  abortRecording: () => void;
  onClipRecorded: (clip: RecordedClip) => void;
  onSpeakingTick: (isSpeaking: boolean) => void;
  onCompletePhase: () => void;
}

type DrillStage = 'countdown' | 'speaking' | 'done';

const COUNTDOWN_SECONDS = 3;
const SPEAK_WINDOW_SECONDS = 25;

export const PhaseReflex: React.FC<PhaseReflexProps> = ({
  pack,
  mode,
  settings,
  micStatus,
  startRecording,
  stopRecording,
  abortRecording,
  onClipRecorded,
  onSpeakingTick,
  onCompletePhase,
}) => {
  const questions = pack.reflexQuestions;
  const [questionIndex, setQuestionIndex] = useState(0);
  const [stage, setStage] = useState<DrillStage>('countdown');
  const [countdownLeft, setCountdownLeft] = useState(COUNTDOWN_SECONDS);
  const [speakLeft, setSpeakLeft] = useState(SPEAK_WINDOW_SECONDS);
  const [autoSpeakPrompt, setAutoSpeakPrompt] = useState(false);
  const [lastClip, setLastClip] = useState<RecordedClip | null>(null);

  const tts = useTTS(settings.preferredLang, settings.voiceURI);

  useEffect(() => {
    onSpeakingTick(stage === 'speaking');
    return () => onSpeakingTick(false);
  }, [stage, onSpeakingTick]);

  useEffect(() => {
    return () => {
      tts.stop();
      abortRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abortRecording]);

  useEffect(() => {
    if (stage !== 'countdown') return;
    if (autoSpeakPrompt) {
      tts.speakPhrase(questions[questionIndex], {
        rate: settings.speechRate,
        preferredLang: settings.preferredLang,
        voiceURI: settings.voiceURI,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, questionIndex, autoSpeakPrompt]);

  // Strict 3-2-1 Countdown (NO pause button during countdown to break internal translation)
  useEffect(() => {
    if (stage !== 'countdown') return;

    setCountdownLeft(COUNTDOWN_SECONDS);
    playCountdownTick(settings.chimesEnabled, COUNTDOWN_SECONDS);

    const interval = window.setInterval(() => {
      setCountdownLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [stage, questionIndex, settings.chimesEnabled]);

  useEffect(() => {
    if (stage !== 'countdown') return;
    if (countdownLeft === 2 || countdownLeft === 1) {
      playCountdownTick(settings.chimesEnabled, countdownLeft);
    } else if (countdownLeft === 0) {
      setSpeakLeft(SPEAK_WINDOW_SECONDS);
      setStage('speaking');
      playStartSpeakingChime(settings.chimesEnabled);
      void startRecording({
        label: `Pha 2 • Câu ${questionIndex + 1}/${questions.length}`,
        phase: 'reflex',
      });
    }
  }, [stage, countdownLeft, questionIndex, questions.length, settings.chimesEnabled, startRecording]);

  const advanceQuestion = async () => {
    tts.stop();
    const clip = await stopRecording();
    if (clip) {
      setLastClip(clip);
      onClipRecorded(clip);
    }

    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((prev) => prev + 1);
      setCountdownLeft(COUNTDOWN_SECONDS);
      setStage('countdown');
    } else {
      setStage('done');
    }
  };

  useEffect(() => {
    if (stage !== 'speaking') return;

    const interval = window.setInterval(() => {
      setSpeakLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [stage, questionIndex]);

  useEffect(() => {
    if (stage === 'speaking' && speakLeft === 0) {
      void advanceQuestion();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, speakLeft]);

  const handleRestartDrill = () => {
    tts.stop();
    abortRecording();
    setQuestionIndex(0);
    setStage('countdown');
  };

  const currentQuestion = questions[questionIndex] ?? '';

  if (stage === 'done') {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Hoàn thành 6 câu phản xạ 3 giây!
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Não bộ của bạn đã được khởi động nói thẳng bằng tiếng Anh mà không dịch thầm.
        </p>

        {lastClip && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left dark:border-slate-700 dark:bg-slate-800">
            <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Nghe nhanh câu trả lời cuối ({lastClip.label}):
            </p>
            <audio controls src={lastClip.url} className="h-9 w-full" />
          </div>
        )}

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleRestartDrill}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Luyện lại 6 câu</span>
          </button>
          <button
            type="button"
            onClick={onCompletePhase}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 sm:w-auto"
          >
            <span>
              {mode === 'reflex_only'
                ? 'Sang bước Review & Lưu kết quả'
                : 'Sang Pha 3: Nén thời gian 2–1.5–1'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((questionIndex + (stage === 'speaking' ? 0.5 : 0)) / questions.length) * 100
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-5">
      {/* Top drill bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            Câu {questionIndex + 1} / {questions.length}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Phản xạ nhanh — không dịch thầm
          </span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={autoSpeakPrompt}
            onChange={(e) => setAutoSpeakPrompt(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <span>Tự đọc câu hỏi (TTS)</span>
        </label>
      </div>

      {/* Main Prompt Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-start justify-between gap-3">
          <p className="text-xl font-semibold leading-snug text-slate-900 dark:text-white md:text-2xl">
            {currentQuestion}
          </p>
          <button
            type="button"
            onClick={() =>
              tts.speakPhrase(currentQuestion, {
                rate: settings.speechRate,
                preferredLang: settings.preferredLang,
                voiceURI: settings.voiceURI,
              })
            }
            aria-label="Nghe câu hỏi"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        {stage === 'countdown' ? (
          <div className="mt-7 flex flex-col items-center justify-center py-5 sm:mt-8 sm:py-6">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-400 bg-amber-50 text-4xl font-bold text-amber-600 shadow-inner dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-300">
              {countdownLeft}
            </div>
            <p className="mt-4 text-center text-sm font-medium text-amber-700 dark:text-amber-300">
              Chuẩn bị bật ra ngay câu đầu tiên...
            </p>
          </div>
        ) : (
          <div className="mt-7 space-y-5 sm:mt-8 sm:space-y-6">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-teal-100 bg-teal-50/50 p-5 dark:border-teal-900/60 dark:bg-teal-950/30 sm:p-6">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-teal-400/30" />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-teal-600 text-white shadow-md">
                  {micStatus === 'recording' ? (
                    <Mic className="h-7 w-7" />
                  ) : (
                    <MicOff className="h-6 w-6 opacity-90" />
                  )}
                </div>
              </div>

              <div className="mt-4 text-center">
                <p className="font-mono text-2xl font-bold text-teal-800 dark:text-teal-200">
                  {speakLeft}s
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {micStatus === 'recording'
                    ? 'Đang tự động thu âm — hãy nói thành tiếng ngay!'
                    : 'Chế độ yên tĩnh / Không Mic — vẫn nói thành tiếng hoặc nói thầm theo nhịp!'}
                </p>
              </div>

              <div className="mt-4 h-2 w-full max-w-sm overflow-hidden rounded-full bg-teal-100 dark:bg-teal-950">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-500"
                  style={{ width: `${(speakLeft / SPEAK_WINDOW_SECONDS) * 100}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <span className="inline-flex items-center justify-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Don&apos;t fix grammar — keep moving!
              </span>

              <button
                type="button"
                onClick={() => void advanceQuestion()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
              >
                <span>
                  {questionIndex + 1 < questions.length ? 'Câu tiếp theo' : 'Hoàn tất 6 câu'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
