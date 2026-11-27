import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Mic,
  MicOff,
  Play,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { MicCheckModal } from '../components/MicCheckModal';
import { Navbar } from '../components/Navbar';
import { SEED_LESSON_PACKS } from '../data/seedData';
import { useAppStore } from '../hooks/useAppStore';
import { Pillar, SessionMode } from '../types';
import { getRecommendedPillar } from '../utils/dateUtils';
import { PILLAR_META, PILLAR_ORDER } from '../utils/pillarMeta';
import { unlockAudio } from '../utils/sound';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    chunks,
    sessions,
    milestones,
    currentStreak,
    sessionsThisWeek,
    totalSpeakingMinutes,
    dueChunks,
    todayCompleted,
    settings,
    micVerified,
  } = useAppStore();

  const [isMicCheckOpen, setIsMicCheckOpen] = useState(false);

  const recommendedPillar = useMemo(() => getRecommendedPillar(), []);
  const [selectedPillar, setSelectedPillar] = useState<Pillar>(recommendedPillar);

  const packsForPillar = useMemo(
    () => SEED_LESSON_PACKS.filter((p) => p.pillar === selectedPillar),
    [selectedPillar]
  );

  const [selectedPackByPillar, setSelectedPackByPillar] = useState<Record<Pillar, string>>({
    work: 'pack-work-1',
    vietnam: 'pack-vietnam-1',
    church: 'pack-church-1',
  });

  const activePackId = selectedPackByPillar[selectedPillar] ?? packsForPillar[0]?.id;
  const activePack =
    packsForPillar.find((p) => p.id === activePackId) ?? packsForPillar[0];

  const launchSession = (mode: SessionMode) => {
    if (!activePack) return;
    unlockAudio();
    navigate(`/session?pillar=${selectedPillar}&pack=${activePack.id}&mode=${mode}`);
  };

  const completedMilestones = milestones.filter((m) => m.completed).length;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Greeting Banner */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              20 Phút Giờ Nghỉ Trưa
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              {todayCompleted
                ? 'Hôm nay bạn đã hoàn thành ít nhất 1 phiên phản xạ. Giữ vững nhịp nhé!'
                : 'Chọn đúng chủ đề hôm nay, bấm Start và bật phản xạ tiếng Anh ngay — không dịch thầm.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>
              Gợi ý hôm nay: {PILLAR_META[recommendedPillar].labelVi} ({PILLAR_META[recommendedPillar].labelEn})
            </span>
          </span>
        </section>

        {/* Quick Stats Row */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chuỗi ngày
              </span>
              <Flame className="h-4 w-4 shrink-0 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {currentStreak} <span className="text-sm font-medium text-slate-500">ngày</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Thứ 2 – Thứ 7
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tuần này
              </span>
              <CalendarCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {sessionsThisWeek} <span className="text-sm font-medium text-slate-500">/ 6</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: `${Math.min(100, (sessionsThisWeek / 6) * 100)}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tổng phút nói
              </span>
              <Clock className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {totalSpeakingMinutes}{' '}
              <span className="text-sm font-medium text-slate-500">phút</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {sessions.length} phiên đã ghi nhận
            </p>
          </div>

          <Link
            to={dueChunks.length > 0 ? '/chunks?review=1' : '/chunks'}
            className="block rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-teal-300 hover:bg-teal-50/20 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chunk cần ôn
              </span>
              <BookmarkCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {dueChunks.length}{' '}
              <span className="text-sm font-medium text-slate-500">cụm</span>
            </p>
            <p className="mt-1 truncate text-[11px] text-teal-700 dark:text-teal-400">
              {dueChunks.length > 0
                ? `Ôn ngay: "${dueChunks[0].phrase}" →`
                : 'Mở kho Chunks →'}
            </p>
          </Link>
        </section>

        {/* Primary Launcher Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                Chọn chủ đề &amp; Bắt đầu phiên 20 phút
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Khung chuẩn 5p Input → 5p Phản xạ 3s → 8p Nén 2-1.5-1 → 2p Review &amp; Log
              </p>
            </div>

            {/* Pillar Switcher */}
            <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800 sm:inline-flex">
              {PILLAR_ORDER.map((p) => {
                const isActive = selectedPillar === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPillar(p)}
                    className={`rounded-lg px-3 py-1.5 text-center text-xs font-semibold transition ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {PILLAR_META[p].labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
            {PILLAR_META[selectedPillar].descriptionVi}
          </p>

          {/* 3 Lesson Packs for selected pillar */}
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {packsForPillar.map((pack) => {
              const isSelected = activePack?.id === pack.id;
              const packChunks = pack.featuredChunkIds
                .map((id) => chunks.find((c) => c.id === id))
                .filter(Boolean);
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() =>
                    setSelectedPackByPillar((prev) => ({
                      ...prev,
                      [selectedPillar]: pack.id,
                    }))
                  }
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition sm:p-4 ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/60 ring-1 ring-teal-500 dark:border-teal-500 dark:bg-teal-950/40'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {pack.stageTarget === 'stage3' ? 'Stage 3 (B1)' : 'Stage 4 (B2)'}
                      </span>
                      {isSelected && (
                        <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                          Đang chọn ✓
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                      {pack.title}
                    </h3>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {packChunks.map((c) => (
                      <span
                        key={c!.id}
                        className="rounded-md bg-white/90 px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                      >
                        {c!.phrase}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary CTA */}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => launchSession('full_20m')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto sm:px-6 sm:text-base"
            >
              <Play className="h-5 w-5 shrink-0 fill-current" />
              <span>Bắt đầu phiên 20 phút hôm nay ({PILLAR_META[selectedPillar].labelEn})</span>
            </button>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Bài đang chọn: <strong className="text-slate-700 dark:text-slate-200">{activePack?.title}</strong>
            </span>
          </div>

          {/* Microphone Readiness Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              {settings.silentMode ? (
                <>
                  <MicOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="text-slate-700 dark:text-slate-300">
                    Đang bật <strong>Chế độ yên tĩnh</strong> (không thu âm giọng nói).
                  </span>
                </>
              ) : micVerified ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-medium text-emerald-800 dark:text-emerald-300">
                    Micro đã sẵn sàng thu âm giọng nói của bạn
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                  <span className="text-slate-600 dark:text-slate-300">
                    Đảm bảo Micro thu được giọng bạn trước khi vào phiên 20 phút
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsMicCheckOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 shadow-sm transition hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-slate-800"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>{micVerified && !settings.silentMode ? 'Kiểm tra lại' : 'Kiểm tra Micro'}</span>
            </button>
          </div>
        </section>

        {/* Standalone Mode Shortcuts */}
        <section className="grid gap-3 sm:gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => launchSession('reflex_only')}
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-amber-300 hover:bg-amber-50/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Ngày bận? Tập Phản xạ 3s (5 phút)
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Chạy thẳng 6 câu hỏi phản xạ nhanh theo mảng {PILLAR_META[selectedPillar].labelEn} + Review nhanh.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => launchSession('squeezer_only')}
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-teal-300 hover:bg-teal-50/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              <Timer className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chỉ tập Nén trôi chảy 2–1.5–1 (8 phút)
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Ép tốc độ kể chuyện 120s → 90s → 60s để phá bẫy chỉnh sửa ngữ pháp trong đầu.
              </p>
            </div>
          </button>
        </section>

        {/* Recent History + Roadmap Snapshot */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Nhật ký buổi tập gần đây
              </h3>
              <Link
                to="/progress"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
              >
                <span>Xem chi tiết</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {sessions.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Chưa có buổi tập nào được lưu. Hoàn thành phiên đầu tiên để bắt đầu chuỗi ngày của bạn!
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {sessions.slice(0, 4).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {s.date} • {PILLAR_META[s.pillar].labelEn}
                      </span>
                      <span className="ml-2 text-slate-500 dark:text-slate-400">
                        ({s.speakingMinutes}p nói)
                      </span>
                      {s.note && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          “{s.note}”
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-md bg-teal-50 px-2 py-0.5 font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                      Trôi chảy {s.fluencyRating}/5
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cột mốc Stage 2.5 → 5 ({completedMilestones}/{milestones.length})
              </h3>
              <Link
                to="/progress"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
              >
                <span>Xem chi tiết</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ul className="mt-3 space-y-2">
              {milestones.slice(0, 4).map((m) => (
                <li
                  key={m.id}
                  className="flex items-start gap-2 rounded-lg bg-slate-50/70 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    S{m.stage}
                  </span>
                  <span>{m.titleVi}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <MicCheckModal isOpen={isMicCheckOpen} onClose={() => setIsMicCheckOpen(false)} />
    </div>
  );
};
