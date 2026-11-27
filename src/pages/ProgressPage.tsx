import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Play,
  TrendingUp,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAppStore } from '../hooks/useAppStore';
import { Pillar, SessionLog } from '../types';
import { addDays, getMondayOfCurrentWeekISO, getTodayISO } from '../utils/dateUtils';
import { PILLAR_META } from '../utils/pillarMeta';

const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const STAGE_META: Record<3 | 4 | 5, { title: string; subtitle: string }> = {
  3: {
    title: 'Stage 3 (B1 — Speech Emergence)',
    subtitle: 'Bật phản xạ câu ngắn trực tiếp không dịch thầm từng từ',
  },
  4: {
    title: 'Stage 4 (B2 — Intermediate Fluency)',
    subtitle: 'Giữ mạch nói 90–120s liên tục và tự paraphrase khi kẹt từ',
  },
  5: {
    title: 'Stage 5 (C1/C2 — Advanced Fluency)',
    subtitle: 'Diễn đạt sắc thái tự nhiên trong công việc, đời sống và Hội thánh',
  },
};

function translationToScore(level: SessionLog['translationLevel']): number {
  if (level === 'low') return 1;
  if (level === 'medium') return 2;
  return 3;
}

function translationToLabelVi(level: SessionLog['translationLevel']): string {
  if (level === 'low') return 'Ít';
  if (level === 'medium') return 'Vừa';
  return 'Nhiều';
}

export const ProgressPage: React.FC = () => {
  const {
    sessions,
    milestones,
    currentStreak,
    sessionsThisWeek,
    totalSpeakingMinutes,
    toggleMilestone,
  } = useAppStore();

  const today = useMemo(() => new Date(), []);
  const todayISO = getTodayISO(today);

  // Map YYYY-MM-DD -> SessionLog[]
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, SessionLog[]>();
    for (const s of sessions) {
      const existing = map.get(s.date) ?? [];
      existing.push(s);
      map.set(s.date, existing);
    }
    return map;
  }, [sessions]);

  // 30-day window aligned to Mon–Sun calendar columns
  const calendarCells = useMemo(() => {
    const startWindow = addDays(today, -29);
    const startWindowISO = getTodayISO(startWindow);
    const startDayOfWeek = startWindow.getDay(); // 0=Sun..6=Sat
    const offsetToMonday = startDayOfWeek === 0 ? -6 : 1 - startDayOfWeek;
    const gridStart = addDays(startWindow, offsetToMonday);

    const endDayOfWeek = today.getDay();
    const offsetToSunday = endDayOfWeek === 0 ? 0 : 7 - endDayOfWeek;
    const gridEnd = addDays(today, offsetToSunday);

    const cells: {
      iso: string;
      dayNum: number;
      isSunday: boolean;
      inRange: boolean;
      isToday: boolean;
      daySessions: SessionLog[];
    }[] = [];

    let cursor = gridStart;
    while (getTodayISO(cursor) <= getTodayISO(gridEnd)) {
      const iso = getTodayISO(cursor);
      cells.push({
        iso,
        dayNum: cursor.getDate(),
        isSunday: cursor.getDay() === 0,
        inRange: iso >= startWindowISO && iso <= todayISO,
        isToday: iso === todayISO,
        daySessions: sessionsByDate.get(iso) ?? [],
      });
      cursor = addDays(cursor, 1);
    }
    return cells;
  }, [today, todayISO, sessionsByDate]);

  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(() =>
    sessionsByDate.has(todayISO) ? todayISO : null
  );

  // Weekly speaking breakdown (Mon -> Sun of current week)
  const weeklyDays = useMemo(() => {
    const mondayISO = getMondayOfCurrentWeekISO(today);
    const [y, m, d] = mondayISO.split('-').map(Number);
    const mondayDate = new Date(y, m - 1, d);

    return WEEKDAY_HEADERS.map((label, idx) => {
      const cur = addDays(mondayDate, idx);
      const iso = getTodayISO(cur);
      const dayLogs = sessionsByDate.get(iso) ?? [];
      const minutes = dayLogs.reduce((sum, s) => sum + s.speakingMinutes, 0);
      const primaryPillar: Pillar | null = dayLogs[0]?.pillar ?? null;
      return {
        label,
        iso,
        minutes,
        count: dayLogs.length,
        primaryPillar,
        isToday: iso === todayISO,
      };
    });
  }, [today, todayISO, sessionsByDate]);

  const weeklyMinutes = useMemo(
    () => weeklyDays.reduce((acc, d) => acc + d.minutes, 0),
    [weeklyDays]
  );

  const maxWeeklyDayMinutes = Math.max(20, ...weeklyDays.map((d) => d.minutes));

  // Chronological trend over up to 12 recent sessions
  const trendSessions = useMemo(
    () => [...sessions.slice(0, 12)].reverse(),
    [sessions]
  );

  const completedMilestonesCount = milestones.filter((m) => m.completed).length;

  const selectedDayLogs = selectedDateISO ? sessionsByDate.get(selectedDateISO) ?? [] : [];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-8">
        {/* Page Heading */}
        <section>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Tiến độ &amp; Lộ trình Stage 2.5 → 5
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
            Theo dõi nhịp luyện nói 30 ngày qua, xu hướng tự tin / dịch nhẩm và các cột mốc năng lực thực tế.
          </p>
        </section>

        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chuỗi ngày hiện tại
              </span>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {currentStreak} <span className="text-sm font-medium text-slate-500">ngày</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Chủ nhật nghỉ không đứt chuỗi
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Thực nói tuần này
              </span>
              <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {weeklyMinutes} <span className="text-sm font-medium text-slate-500">phút</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {sessionsThisWeek} / 6 ngày trong tuần
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tổng tích lũy
              </span>
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {totalSpeakingMinutes}{' '}
              <span className="text-sm font-medium text-slate-500">phút</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {sessions.length} phiên đã hoàn thành
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cột mốc Stage 3–5
              </span>
              <Award className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {completedMilestonesCount}{' '}
              <span className="text-sm font-medium text-slate-500">/ {milestones.length}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
              {Math.round((completedMilestonesCount / Math.max(1, milestones.length)) * 100)}% lộ trình
            </p>
          </div>
        </section>

        {/* 30-Day Consistency Calendar */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                Lịch chuỗi ngày hoàn thành (30 ngày gần nhất)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
                Work
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                Vietnam
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                Church
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center sm:gap-2">
            {WEEKDAY_HEADERS.map((h) => (
              <div
                key={h}
                className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500"
              >
                {h}
              </div>
            ))}

            {calendarCells.map((cell) => {
              const latestSession = cell.daySessions[0];
              const isSelected = selectedDateISO === cell.iso;

              let bgClass =
                'border-slate-200/70 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400';

              if (!cell.inRange) {
                bgClass =
                  'border-transparent bg-transparent text-slate-300 dark:text-slate-700';
              } else if (latestSession) {
                if (latestSession.pillar === 'work') {
                  bgClass = 'border-teal-600 bg-teal-600 text-white';
                } else if (latestSession.pillar === 'vietnam') {
                  bgClass = 'border-amber-500 bg-amber-500 text-white';
                } else {
                  bgClass = 'border-emerald-600 bg-emerald-600 text-white';
                }
              } else if (cell.isSunday) {
                bgClass =
                  'border-dashed border-slate-200 bg-slate-50/40 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600';
              }

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={!cell.inRange || cell.daySessions.length === 0}
                  onClick={() =>
                    setSelectedDateISO((prev) => (prev === cell.iso ? null : cell.iso))
                  }
                  title={
                    latestSession
                      ? `${cell.iso}: ${cell.daySessions.length} phiên (${PILLAR_META[latestSession.pillar].labelEn})`
                      : cell.iso
                  }
                  className={`relative flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition sm:h-11 ${bgClass} ${
                    cell.isToday && cell.inRange
                      ? 'ring-2 ring-teal-500 ring-offset-1 dark:ring-offset-slate-900'
                      : ''
                  } ${isSelected ? 'ring-2 ring-slate-900 dark:ring-white' : ''} ${
                    cell.daySessions.length > 0 ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  {cell.daySessions.length > 1 && (
                    <span className="text-[9px] leading-none opacity-90">
                      ×{cell.daySessions.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedDateISO && selectedDayLogs.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Chi tiết ngày {selectedDateISO}:
              </p>
              <ul className="mt-2 space-y-1.5">
                {selectedDayLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300"
                  >
                    <span>
                      <strong>{PILLAR_META[log.pillar].labelEn}</strong> • {log.speakingMinutes} phút nói • Trôi chảy {log.fluencyRating}/5 • Dịch nhẩm: {translationToLabelVi(log.translationLevel)}
                    </span>
                    {log.note && <span className="italic text-slate-500">“{log.note}”</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Weekly Speaking Output & Trend Chart */}
        <section className="grid gap-4 md:grid-cols-2">
          {/* Weekly Output Bar Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Phút thực nói trong tuần (T2 → CN)
              </h2>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                {weeklyMinutes} phút
              </span>
            </div>

            <div className="mt-5 flex h-40 items-end justify-between gap-2">
              {weeklyDays.map((day) => {
                const barHeightPct =
                  day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxWeeklyDayMinutes) * 100)) : 4;
                const barColor =
                  day.primaryPillar === 'vietnam'
                    ? 'bg-amber-500'
                    : day.primaryPillar === 'church'
                      ? 'bg-emerald-600'
                      : day.minutes > 0
                        ? 'bg-teal-600'
                        : 'bg-slate-200 dark:bg-slate-800';

                return (
                  <div key={day.iso} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {day.minutes > 0 ? `${day.minutes}p` : ''}
                    </span>
                    <div className="flex h-28 w-full max-w-[32px] items-end justify-center rounded-lg bg-slate-100/70 p-0.5 dark:bg-slate-800/50">
                      <div
                        className={`w-full rounded-md transition-all ${barColor}`}
                        style={{ height: `${barHeightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        day.isToday
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fluency & Internal Translation Trend Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Xu hướng Tự tin &amp; Dịch nhẩm
              </h2>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300">
                  <span className="h-2 w-2 rounded-full bg-teal-600" />
                  Tự tin (1–5)
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Dịch nhẩm (1–3)
                </span>
              </div>
            </div>

            {trendSessions.length === 0 ? (
              <div className="mt-5 flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Chưa có dữ liệu phiên tập nào. Hoàn thành phiên đầu tiên để xem biểu đồ xu hướng!
                </p>
                <Link
                  to="/"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Bắt đầu phiên hôm nay</span>
                </Link>
              </div>
            ) : (
              <div className="mt-4">
                <svg
                  viewBox="0 0 320 140"
                  className="h-36 w-full overflow-visible"
                  role="img"
                  aria-label="Biểu đồ xu hướng điểm tự tin và mức độ dịch nhẩm"
                >
                  {[1, 2, 3, 4, 5].map((tick) => {
                    const y = 120 - ((tick - 1) / 4) * 100;
                    return (
                      <g key={tick}>
                        <line
                          x1={24}
                          y1={y}
                          x2={308}
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-200 dark:text-slate-800"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={8}
                          y={y + 3}
                          fontSize="9"
                          fill="currentColor"
                          className="text-slate-400 dark:text-slate-500"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {trendSessions.length > 1 && (
                    <>
                      <polyline
                        fill="none"
                        stroke="#0d9488"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={trendSessions
                          .map((s, idx) => {
                            const x = 32 + (idx / (trendSessions.length - 1)) * 270;
                            const y = 120 - ((s.fluencyRating - 1) / 4) * 100;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                      <polyline
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={trendSessions
                          .map((s, idx) => {
                            const x = 32 + (idx / (trendSessions.length - 1)) * 270;
                            const tScore = translationToScore(s.translationLevel);
                            const y = 120 - ((tScore - 1) / 4) * 100;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    </>
                  )}

                  {trendSessions.map((s, idx) => {
                    const x =
                      trendSessions.length === 1
                        ? 167
                        : 32 + (idx / (trendSessions.length - 1)) * 270;
                    const yFluency = 120 - ((s.fluencyRating - 1) / 4) * 100;
                    const yTrans = 120 - ((translationToScore(s.translationLevel) - 1) / 4) * 100;
                    return (
                      <g key={s.id}>
                        <circle cx={x} cy={yFluency} r="4" fill="#0d9488" />
                        <circle cx={x} cy={yTrans} r="3.5" fill="#f59e0b" />
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  <span>{trendSessions[0]?.date}</span>
                  <span>
                    {trendSessions.length} phiên gần nhất • Dịch nhẩm: 1=Ít, 2=Vừa, 3=Nhiều
                  </span>
                  <span>{trendSessions[trendSessions.length - 1]?.date}</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Stage 3 - 5 Milestone Checklist */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              Bảng kiểm năng lực thực tế (Stage 3 → 5)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Đánh dấu khi bạn thực sự làm được trong giao tiếp ngoài đời thực — hệ thống tự lưu ngày đạt được.
            </p>
          </div>

          <div className="space-y-4">
            {([3, 4, 5] as const).map((stage) => {
              const stageItems = milestones.filter((m) => m.stage === stage);
              const doneInStage = stageItems.filter((m) => m.completed).length;
              const pct = Math.round((doneInStage / Math.max(1, stageItems.length)) * 100);

              return (
                <div
                  key={stage}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                        {STAGE_META[stage].title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {STAGE_META[stage].subtitle}
                      </p>
                    </div>
                    <span className="inline-flex w-fit items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                      {doneInStage} / {stageItems.length} đạt ({pct}%)
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <ul className="mt-3.5 space-y-2">
                    {stageItems.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => toggleMilestone(m.id)}
                          className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                            m.completed
                              ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                              : 'border-slate-200/80 bg-slate-50/60 hover:border-teal-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-teal-700'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            {m.completed ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                            )}
                            <span
                              className={`text-xs leading-relaxed sm:text-sm ${
                                m.completed
                                  ? 'font-medium text-slate-900 dark:text-slate-100'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {m.titleVi}
                            </span>
                          </div>

                          {m.completed && m.completedDate && (
                            <span className="shrink-0 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                              Đạt ngày {m.completedDate}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
