import { Pillar, SessionLog } from '../types';

export function getTodayISO(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(d: Date, delta: number): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function getMondayOfCurrentWeekISO(d: Date = new Date()): string {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayOfWeek = copy.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  copy.setDate(copy.getDate() + diffToMonday);
  return getTodayISO(copy);
}

/**
 * Calculates consecutive study days (Mon-Sat target; Sunday bridges without breaking streak).
 * If today has no session yet, preserves active streak from yesterday (or Saturday if today is Monday).
 */
export function calculateStreak(sessions: SessionLog[], today: Date = new Date()): number {
  if (sessions.length === 0) return 0;

  const activeDates = new Set(sessions.map((s) => s.date));
  const todayISO = getTodayISO(today);

  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (!activeDates.has(todayISO)) {
    cursor = addDays(cursor, -1);
    // If yesterday was Sunday and had no session, step back to Saturday to preserve active streak
    if (cursor.getDay() === 0 && !activeDates.has(getTodayISO(cursor))) {
      cursor = addDays(cursor, -1);
    }
    if (!activeDates.has(getTodayISO(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  for (let i = 0; i < 3650; i++) {
    const iso = getTodayISO(cursor);
    if (activeDates.has(iso)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    // Sunday is real-world practice; missing a logged session on Sunday does not break the streak
    if (cursor.getDay() === 0) {
      cursor = addDays(cursor, -1);
      continue;
    }
    break;
  }

  return streak;
}

export function getSessionsThisWeekCount(sessions: SessionLog[], today: Date = new Date()): number {
  const mondayISO = getMondayOfCurrentWeekISO(today);
  const todayISO = getTodayISO(today);
  const uniqueDays = new Set(
    sessions.filter((s) => s.date >= mondayISO && s.date <= todayISO).map((s) => s.date)
  );
  return uniqueDays.size;
}

export function getRecommendedPillar(d: Date = new Date()): Pillar {
  const day = d.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  if (day === 1 || day === 4) return 'work';
  if (day === 2 || day === 5) return 'vietnam';
  return 'church';
}

export function formatTimeMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
