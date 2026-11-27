import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  Repeat,
  Square,
  Volume2,
} from 'lucide-react';
import { splitIntoSentences, useTTS } from '../../hooks/useTTS';
import { AppSettings, ChunkItem, DailyLessonPack } from '../../types';
import { segmentScriptWithChunks } from '../../utils/highlightChunks';

interface PhaseInputProps {
  pack: DailyLessonPack;
  featuredChunks: ChunkItem[];
  settings: AppSettings;
  micVerified: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleChunkInBank: (chunkId: string) => void;
  onOpenMicCheck: () => void;
  onCompletePhase: () => void;
}

const SPEED_OPTIONS = [0.85, 0.95, 1.0, 1.1];

export const PhaseInput: React.FC<PhaseInputProps> = ({
  pack,
  featuredChunks,
  settings,
  micVerified,
  onUpdateSettings,
  onToggleChunkInBank,
  onOpenMicCheck,
  onCompletePhase,
}) => {
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [highlightedChunkId, setHighlightedChunkId] = useState<string | null>(null);

  const tts = useTTS(settings.preferredLang, settings.voiceURI);

  const sentences = useMemo(() => splitIntoSentences(pack.inputScript), [pack.inputScript]);

  const sentenceSegments = useMemo(
    () => sentences.map((s) => segmentScriptWithChunks(s, featuredChunks)),
    [sentences, featuredChunks]
  );

  // Stop speech when changing pack or leaving Phase 1
  useEffect(() => {
    return () => {
      tts.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack.id]);

  // Keep live loop flag synced
  useEffect(() => {
    tts.updateLiveOptions({ loop: loopEnabled });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loopEnabled]);

  const handlePlayPause = () => {
    if (tts.status === 'idle') {
      tts.speakSentences(sentences, {
        startIndex: 0,
        loop: loopEnabled,
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
        preferredLang: settings.preferredLang,
      });
    } else if (tts.status === 'speaking') {
      tts.pause();
    } else {
      tts.resume();
    }
  };

  const handlePlayFromSentence = (idx: number) => {
    tts.speakSentences(sentences, {
      startIndex: idx,
      loop: loopEnabled,
      rate: settings.speechRate,
      voiceURI: settings.voiceURI,
      preferredLang: settings.preferredLang,
    });
  };

  const handleChangeSpeed = (rate: number) => {
    onUpdateSettings({ speechRate: rate });
    tts.updateLiveOptions({ rate });
  };

  const handleChangeAccent = (lang: 'en-US' | 'en-GB') => {
    onUpdateSettings({ preferredLang: lang, voiceURI: '' });
    tts.updateLiveOptions({ preferredLang: lang, voiceURI: '' });
  };

  const handleChangeVoice = (voiceURI: string) => {
    onUpdateSettings({ voiceURI });
    tts.updateLiveOptions({ voiceURI });
  };

  const handlePlayChunk = (chunk: ChunkItem) => {
    tts.speakPhrase(chunk.phrase, {
      rate: settings.speechRate,
      voiceURI: settings.voiceURI,
      preferredLang: settings.preferredLang,
    });
  };

  const focusChunkCard = (chunkId: string) => {
    setHighlightedChunkId(chunkId);
    const el = document.getElementById(`chunk-card-${chunkId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    window.setTimeout(() => {
      setHighlightedChunkId((prev) => (prev === chunkId ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <span className="inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
            Pha 1 • Input &amp; Chunk Harvest (5 phút)
          </span>
          <h1 className="mt-2 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            {pack.title}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
            Nghe và nói nhẩm theo (shadowing) từng câu được tô sáng bên dưới, rồi bấm lưu 3 cụm từ cốt lõi để dùng ngay cho phần phản xạ.
          </p>
        </div>

        {/* TTS Controls */}
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/70">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePlayPause}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:text-sm"
            >
              {tts.status === 'speaking' ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>{tts.status === 'paused' ? 'Tiếp tục nghe' : 'Nghe đoạn mẫu'}</span>
                </>
              )}
            </button>

            {tts.status !== 'idle' && (
              <button
                type="button"
                onClick={tts.stop}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Dừng</span>
              </button>
            )}

            {/* Repeat loop */}
            <button
              type="button"
              onClick={() => setLoopEnabled((v) => !v)}
              className={`ml-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
                loopEnabled
                  ? 'border-teal-300 bg-teal-50 text-teal-700 dark:border-teal-700 dark:bg-teal-950/70 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>Lặp: {loopEnabled ? 'Bật' : 'Tắt'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed selector (0.85x - 1.1x) */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleChangeSpeed(rate)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                    Math.abs(settings.speechRate - rate) < 0.01
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {/* Accent toggle */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
              {(['en-US', 'en-GB'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleChangeAccent(lang)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                    settings.preferredLang === lang
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {lang === 'en-US' ? 'US' : 'UK'}
                </button>
              ))}
            </div>

            {/* Natural Voice Picker */}
            {tts.voices.length > 0 ? (
              <select
                aria-label="Chọn giọng đọc tiếng Anh"
                value={tts.activeVoice?.voiceURI ?? ''}
                onChange={(e) => handleChangeVoice(e.target.value)}
                className="min-w-0 max-w-full flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:max-w-xs"
              >
                {tts.voices.slice(0, 12).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Chế độ dẫn nhịp đọc theo câu (máy không có giọng TTS)
              </span>
            )}
          </div>
        </div>

        {tts.isVisualFallback && tts.status !== 'idle' && (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
            Trình duyệt chưa cài gói giọng tiếng Anh — đang tô sáng từng câu theo tốc độ {settings.speechRate}x để bạn shadowing theo nhịp.
          </p>
        )}

        {/* Natural spoken script (18px-22px readable) with sentence-by-sentence highlight + inline chunk highlight */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-slate-950/70 sm:mt-5 sm:p-5">
          <p className="text-[18px] leading-relaxed text-slate-800 dark:text-slate-100 md:text-[20px] md:leading-relaxed">
            {sentenceSegments.map((segments, sIdx) => {
              const isSentenceActive = tts.activeSentenceIndex === sIdx;
              return (
                <span
                  key={sIdx}
                  onClick={() => handlePlayFromSentence(sIdx)}
                  title="Bấm để nghe từ câu này"
                  className={`mr-1.5 inline cursor-pointer rounded-md px-1 py-0.5 transition-colors duration-200 ${
                    isSentenceActive
                      ? 'bg-amber-100/90 text-slate-950 ring-1 ring-amber-300/80 dark:bg-amber-900/50 dark:text-white dark:ring-amber-700'
                      : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {segments.map((seg, segIdx) =>
                    seg.chunk ? (
                      <button
                        key={`${seg.chunk.id}-${segIdx}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          focusChunkCard(seg.chunk!.id);
                        }}
                        className="mx-0.5 inline rounded bg-teal-100/90 px-1.5 py-0.5 font-semibold text-teal-900 underline decoration-teal-400 decoration-2 underline-offset-4 transition hover:bg-teal-200 dark:bg-teal-900/60 dark:text-teal-200"
                      >
                        {seg.text}
                      </button>
                    ) : (
                      <React.Fragment key={segIdx}>{seg.text}</React.Fragment>
                    )
                  )}
                </span>
              );
            })}
          </p>
          <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
            Mẹo: Bấm vào bất kỳ câu nào để nghe lại từ câu đó; bấm vào cụm màu xanh để xem sắc thái.
          </p>
        </div>
      </div>

      {/* 3 Target Chunks */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:text-sm">
          3 Cụm từ cốt lõi (Target Chunks)
        </h2>
        <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
          {featuredChunks.map((chunk) => {
            const isSaved = Boolean(chunk.inBank);
            const isHighlighted = highlightedChunkId === chunk.id;
            return (
              <div
                id={`chunk-card-${chunk.id}`}
                key={chunk.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition-all dark:bg-slate-900 ${
                  isHighlighted
                    ? 'border-teal-500 ring-2 ring-teal-300 dark:ring-teal-700'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-teal-700 dark:text-teal-300">
                      “{chunk.phrase}”
                    </h3>
                    <button
                      type="button"
                      onClick={() => handlePlayChunk(chunk)}
                      aria-label={`Nghe cụm ${chunk.phrase}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-teal-50 hover:text-teal-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm italic text-slate-700 dark:text-slate-200">
                    {chunk.example}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {chunk.nuanceVi}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleChunkInBank(chunk.id)}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isSaved
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" />
                      <span>Đã lưu vào Chunk Bank ✓</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      <span>Lưu vào Chunk Bank</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
        {!settings.silentMode && (
          <button
            type="button"
            onClick={onOpenMicCheck}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-xs font-semibold transition sm:w-auto ${
              micVerified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {micVerified ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Micro sẵn sàng (Kiểm tra lại)</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>Kiểm tra Micro trước khi nói</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            tts.stop();
            onCompletePhase();
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto"
        >
          <span>Sẵn sàng sang Pha 2: Phản xạ 3 giây</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
