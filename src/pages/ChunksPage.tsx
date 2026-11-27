import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Edit3,
  Flame,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAppStore } from '../hooks/useAppStore';
import { useTTS } from '../hooks/useTTS';
import { ChunkItem, Pillar } from '../types';
import { getTodayISO } from '../utils/dateUtils';
import { PILLAR_META, PILLAR_ORDER } from '../utils/pillarMeta';
import { playSessionCompleteChime, unlockAudio } from '../utils/sound';

type PillarFilter = 'all' | Pillar;
type ScopeFilter = 'all' | 'saved' | 'due' | 'custom';

function getSrsLabel(chunk: ChunkItem, todayISO: string): { text: string; className: string } {
  if (!chunk.inBank && !chunk.isCustom) {
    return {
      text: 'Chưa lưu',
      className: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    };
  }
  if (chunk.srsLevel >= 3) {
    return {
      text: 'Thành thạo 7d ✓',
      className:
        'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (chunk.nextReviewDate <= todayISO) {
    return {
      text: 'Đến hạn hôm nay',
      className:
        'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    };
  }
  const stepLabel = chunk.srsLevel === 0 ? 'Mới' : chunk.srsLevel === 1 ? '+1d' : '+3d';
  return {
    text: `Ôn ${stepLabel} • ${chunk.nextReviewDate}`,
    className:
      'bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  };
}

function getNextGoodIntervalLabel(srsLevel: ChunkItem['srsLevel']): string {
  if (srsLevel === 0) return '+1 ngày';
  if (srsLevel === 1) return '+3 ngày';
  return '+7 ngày • Thành thạo';
}

export const ChunksPage: React.FC = () => {
  const {
    chunks,
    dueChunks,
    settings,
    toggleChunkInBank,
    addCustomChunk,
    updateCustomChunk,
    deleteCustomChunk,
    reviewChunkSRS,
    resetChunkSRS,
  } = useAppStore();

  const tts = useTTS(settings.preferredLang, settings.voiceURI);
  const [searchParams, setSearchParams] = useSearchParams();
  const todayISO = getTodayISO();

  const [pillarFilter, setPillarFilter] = useState<PillarFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit Custom Chunk Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingChunkId, setEditingChunkId] = useState<string | null>(null);
  const [formPhrase, setFormPhrase] = useState('');
  const [formExample, setFormExample] = useState('');
  const [formNuance, setFormNuance] = useState('');
  const [formPillar, setFormPillar] = useState<Pillar>('work');
  const [formError, setFormError] = useState('');

  // SRS Review Drawer state
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewQueue, setReviewQueue] = useState<ChunkItem[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [goodCount, setGoodCount] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [reviewDone, setReviewDone] = useState(false);

  const savedChunks = useMemo(
    () => chunks.filter((c) => c.inBank || c.isCustom),
    [chunks]
  );

  const masteredCount = useMemo(
    () => savedChunks.filter((c) => c.srsLevel >= 3).length,
    [savedChunks]
  );

  const filteredChunks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chunks.filter((chunk) => {
      if (pillarFilter !== 'all' && chunk.pillar !== pillarFilter) return false;
      if (scopeFilter === 'saved' && !chunk.inBank && !chunk.isCustom) return false;
      if (
        scopeFilter === 'due' &&
        !((chunk.inBank || chunk.isCustom) && chunk.srsLevel < 3 && chunk.nextReviewDate <= todayISO)
      ) {
        return false;
      }
      if (scopeFilter === 'custom' && !chunk.isCustom) return false;

      if (q) {
        const haystack = `${chunk.phrase} ${chunk.example} ${chunk.nuanceVi}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [chunks, pillarFilter, scopeFilter, searchQuery, todayISO]);

  const openReviewDrawer = (cards: ChunkItem[]) => {
    if (cards.length === 0) return;
    unlockAudio();
    setReviewQueue(cards);
    setReviewIdx(0);
    setIsFlipped(false);
    setGoodCount(0);
    setRetryCount(0);
    setReviewDone(false);
    setIsReviewOpen(true);
  };

  // Auto-open review drawer when navigated with ?review=1
  useEffect(() => {
    if (searchParams.get('review') === '1' && dueChunks.length > 0 && !isReviewOpen) {
      openReviewDrawer(dueChunks);
      const next = new URLSearchParams(searchParams);
      next.delete('review');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, dueChunks.length]);

  const openAddModal = () => {
    setEditingChunkId(null);
    setFormPhrase('');
    setFormExample('');
    setFormNuance('');
    setFormPillar(pillarFilter === 'all' ? 'work' : pillarFilter);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditModal = (chunk: ChunkItem) => {
    setEditingChunkId(chunk.id);
    setFormPhrase(chunk.phrase);
    setFormExample(chunk.example === chunk.phrase ? '' : chunk.example);
    setFormNuance(chunk.nuanceVi);
    setFormPillar(chunk.pillar);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPhrase.trim()) {
      setFormError('Vui lòng nhập cụm tiếng Anh bạn muốn ghi nhớ.');
      return;
    }
    if (!formNuance.trim()) {
      setFormError('Vui lòng nhập ghi chú ngữ cảnh / sắc thái tiếng Việt để gợi nhớ khi ôn tập.');
      return;
    }

    if (editingChunkId) {
      updateCustomChunk(editingChunkId, {
        phrase: formPhrase,
        example: formExample,
        nuanceVi: formNuance,
        pillar: formPillar,
      });
    } else {
      addCustomChunk({
        phrase: formPhrase,
        example: formExample,
        nuanceVi: formNuance,
        pillar: formPillar,
      });
    }
    setIsFormOpen(false);
  };

  const activeReviewCard = reviewQueue[reviewIdx] ?? null;

  const handleFlipReviewCard = () => {
    if (!activeReviewCard) return;
    setIsFlipped(true);
    const spoken =
      activeReviewCard.example && activeReviewCard.example !== activeReviewCard.phrase
        ? `${activeReviewCard.phrase}. ${activeReviewCard.example}`
        : activeReviewCard.phrase;
    tts.speakPhrase(spoken, {
      rate: settings.speechRate,
      preferredLang: settings.preferredLang,
      voiceURI: settings.voiceURI,
    });
  };

  const handleRateReviewCard = (outcome: 'good' | 'retry') => {
    if (!activeReviewCard) return;
    tts.stop();
    reviewChunkSRS(activeReviewCard.id, outcome);

    if (outcome === 'good') setGoodCount((c) => c + 1);
    else setRetryCount((c) => c + 1);

    if (reviewIdx + 1 < reviewQueue.length) {
      setReviewIdx((i) => i + 1);
      setIsFlipped(false);
    } else {
      setReviewDone(true);
      playSessionCompleteChime(settings.chimesEnabled);
    }
  };

  const handleCloseReview = () => {
    tts.stop();
    setIsReviewOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Header & SRS Review CTA Banner */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                <Layers className="h-3.5 w-3.5" />
                <span>Kho Chunks &amp; Lặp lại ngắt quãng 1–3–7 ngày</span>
              </div>
              <h1 className="mt-2 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                Cụm từ thực chiến theo ngữ cảnh
              </h1>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Đọc gợi ý tiếng Việt → tự bật câu tiếng Anh thành tiếng → lật thẻ kiểm tra để phá phản xạ dịch từng chữ.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {dueChunks.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openReviewDrawer(dueChunks)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
                >
                  <Flame className="h-4 w-4 text-amber-300" />
                  <span>Ôn tập cụm câu đến hạn hôm nay ({dueChunks.length})</span>
                </button>
              ) : savedChunks.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openReviewDrawer(savedChunks)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Ôn tự do kho đã lưu ({savedChunks.length})</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:text-sm"
              >
                <Plus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Thêm cụm cá nhân</span>
              </button>
            </div>
          </div>

          {/* 4 Mini Counters */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Tổng kho cụm từ
              </span>
              <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                {chunks.length}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Đã lưu vào kho ôn
              </span>
              <p className="mt-0.5 text-lg font-bold text-teal-700 dark:text-teal-300">
                {savedChunks.length}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/70 px-3 py-2.5 dark:bg-amber-950/40">
              <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                Đến hạn hôm nay
              </span>
              <p className="mt-0.5 text-lg font-bold text-amber-700 dark:text-amber-300">
                {dueChunks.length}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5 dark:bg-emerald-950/40">
              <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                Thành thạo (7d+)
              </span>
              <p className="mt-0.5 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                {masteredCount}
              </p>
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Pillar Tabs */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800 sm:inline-flex">
              {(['all', ...PILLAR_ORDER] as const).map((p) => {
                const isActive = pillarFilter === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPillarFilter(p)}
                    className={`rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold transition sm:px-3.5 ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {p === 'all' ? 'Tất cả' : PILLAR_META[p].labelEn}
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative flex-1 md:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm cụm tiếng Anh hoặc nghĩa tiếng Việt..."
                aria-label="Tìm kiếm cụm từ"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
              />
            </div>
          </div>

          {/* Scope Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'saved', label: 'Đã lưu ôn' },
                { id: 'due', label: `Đến hạn (${dueChunks.length})` },
                { id: 'custom', label: 'Cụm cá nhân' },
              ] as const
            ).map((scope) => (
              <button
                key={scope.id}
                type="button"
                onClick={() => setScopeFilter(scope.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  scopeFilter === scope.id
                    ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-600 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {scope.label}
              </button>
            ))}
          </div>
        </section>

        {/* Chunk Cards List */}
        {filteredChunks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Không tìm thấy cụm từ nào khớp bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setPillarFilter('all');
                setScopeFilter('all');
                setSearchQuery('');
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-300"
            >
              <span>Đặt lại bộ lọc</span>
            </button>
          </div>
        ) : (
          <section className="grid gap-3.5 md:grid-cols-2">
            {filteredChunks.map((chunk) => {
              const srsBadge = getSrsLabel(chunk, todayISO);
              const isSaved = Boolean(chunk.inBank || chunk.isCustom);
              const isConfirmingDelete = confirmDeleteId === chunk.id;

              return (
                <article
                  key={chunk.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 sm:p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${PILLAR_META[chunk.pillar].badgeClass}`}
                        >
                          {PILLAR_META[chunk.pillar].labelEn}
                        </span>
                        {chunk.isCustom && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            Cá nhân
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${srsBadge.className}`}
                      >
                        {srsBadge.text}
                      </span>
                    </div>

                    <div className="mt-3 flex items-start justify-between gap-2">
                      <h2 className="text-lg font-bold leading-snug text-teal-800 dark:text-teal-300">
                        “{chunk.phrase}”
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          tts.speakPhrase(chunk.phrase, {
                            rate: settings.speechRate,
                            preferredLang: settings.preferredLang,
                            voiceURI: settings.voiceURI,
                          })
                        }
                        aria-label={`Nghe phát âm ${chunk.phrase}`}
                        title="Nghe phát âm cụm từ"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-teal-50 hover:text-teal-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    {chunk.example && chunk.example !== chunk.phrase && (
                      <div className="mt-2 flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                        <p className="text-sm italic leading-relaxed text-slate-700 dark:text-slate-200">
                          {chunk.example}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            tts.speakPhrase(chunk.example, {
                              rate: settings.speechRate,
                              preferredLang: settings.preferredLang,
                              voiceURI: settings.voiceURI,
                            })
                          }
                          aria-label={`Nghe câu ví dụ ${chunk.phrase}`}
                          title="Nghe cả câu ví dụ"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {chunk.nuanceVi}
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {!chunk.isCustom ? (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleChunkInBank(chunk.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            isSaved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" />
                              <span>Đã lưu trong kho ôn</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" />
                              <span>Lưu để ôn tập</span>
                            </>
                          )}
                        </button>

                        {isSaved && chunk.srsLevel >= 3 && (
                          <button
                            type="button"
                            onClick={() => resetChunkSRS(chunk.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Đặt ôn lại hôm nay</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(chunk)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteCustomChunk(chunk.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                Xác nhận xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(chunk.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Xóa</span>
                            </button>
                          )}
                        </div>

                        {chunk.srsLevel >= 3 && (
                          <button
                            type="button"
                            onClick={() => resetChunkSRS(chunk.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Ôn lại</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Add / Edit Custom Chunk Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chunk-form-title"
        >
          <form
            onSubmit={handleSaveForm}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="chunk-form-title"
                className="text-base font-bold text-slate-900 dark:text-white sm:text-lg"
              >
                {editingChunkId ? 'Chỉnh sửa cụm cá nhân' : 'Thêm cụm câu cá nhân mới'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Đóng biểu mẫu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Mảng chủ đề
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {PILLAR_ORDER.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormPillar(p)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                        formPillar === p
                          ? 'border-teal-500 bg-teal-50 text-teal-800 dark:border-teal-600 dark:bg-teal-950/70 dark:text-teal-200'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {PILLAR_META[p].labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="chunk-phrase-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Cụm từ / Mẫu câu tiếng Anh *
                </label>
                <input
                  id="chunk-phrase-input"
                  type="text"
                  value={formPhrase}
                  onChange={(e) => {
                    setFormPhrase(e.target.value);
                    setFormError('');
                  }}
                  placeholder="VD: let me circle back on that"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="chunk-example-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Câu ví dụ đầy đủ (tùy chọn)
                </label>
                <input
                  id="chunk-example-input"
                  type="text"
                  value={formExample}
                  onChange={(e) => setFormExample(e.target.value)}
                  placeholder="VD: Let me circle back on that after checking with QA."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="chunk-nuance-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Ngữ cảnh &amp; Sắc thái tiếng Việt (dùng làm gợi ý ôn tập) *
                </label>
                <textarea
                  id="chunk-nuance-input"
                  rows={3}
                  value={formNuance}
                  onChange={(e) => {
                    setFormNuance(e.target.value);
                    setFormError('');
                  }}
                  placeholder="VD: Hẹn trả lời lại sau khi kiểm tra kỹ hơn trong cuộc họp công việc."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 sm:text-sm"
              >
                {editingChunkId ? 'Lưu thay đổi' : 'Lưu vào kho'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SRS Flashcard Review Drawer / Modal */}
      {isReviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="srs-drawer-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="srs-drawer-title"
                  className="text-base font-bold text-slate-900 dark:text-white sm:text-lg"
                >
                  Ôn tập phản xạ SRS (1–3–7 ngày)
                </h2>
                {!reviewDone && (
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Thẻ {reviewIdx + 1} / {reviewQueue.length}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCloseReview}
                aria-label="Đóng ôn tập"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {reviewDone ? (
              <div className="mt-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  Hoàn thành lượt ôn tập hôm nay!
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                  Bạn vừa củng cố phản xạ trực tiếp cho {reviewQueue.length} cụm từ.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                  <div>
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                      {goodCount}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bật phản xạ tốt (tăng nhịp)
                    </p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
                      {retryCount}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Đặt lại ôn ngày mai
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseReview}
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Đóng &amp; Quay lại kho Chunks
                </button>
              </div>
            ) : activeReviewCard ? (
              <div className="mt-4 space-y-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{
                      width: `${Math.round(((reviewIdx + (isFlipped ? 0.5 : 0)) / reviewQueue.length) * 100)}%`,
                    }}
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-slate-950/70 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${PILLAR_META[activeReviewCard.pillar].badgeClass}`}
                    >
                      {PILLAR_META[activeReviewCard.pillar].labelEn}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Nhịp hiện tại: Level {activeReviewCard.srsLevel}
                    </span>
                  </div>

                  {/* Vietnamese context cue (Front side) */}
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Ngữ cảnh &amp; Sắc thái cần diễn đạt:
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 sm:text-base">
                      {activeReviewCard.nuanceVi}
                    </p>
                  </div>

                  {!isFlipped ? (
                    <div className="mt-5 space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                      <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                        Hãy tự bật thành tiếng một câu tiếng Anh phù hợp trước khi lật thẻ kiểm tra!
                      </p>
                      <button
                        type="button"
                        onClick={handleFlipReviewCard}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>Lật thẻ kiểm tra &amp; Nghe mẫu</span>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xl font-bold text-teal-700 dark:text-teal-300 sm:text-2xl">
                            “{activeReviewCard.phrase}”
                          </p>
                          {activeReviewCard.example &&
                            activeReviewCard.example !== activeReviewCard.phrase && (
                              <p className="mt-1.5 text-sm italic text-slate-700 dark:text-slate-200">
                                {activeReviewCard.example}
                              </p>
                            )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            tts.speakPhrase(
                              activeReviewCard.example &&
                                activeReviewCard.example !== activeReviewCard.phrase
                                ? `${activeReviewCard.phrase}. ${activeReviewCard.example}`
                                : activeReviewCard.phrase,
                              {
                                rate: settings.speechRate,
                                preferredLang: settings.preferredLang,
                                voiceURI: settings.voiceURI,
                              }
                            )
                          }
                          aria-label="Nghe lại mẫu câu"
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm ring-1 ring-slate-200 hover:bg-teal-50 dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => handleRateReviewCard('retry')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                          <span>Cần ôn lại (Ngày mai)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRateReviewCard('good')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Đã bật phản xạ tốt ({getNextGoodIntervalLabel(activeReviewCard.srsLevel)})
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
