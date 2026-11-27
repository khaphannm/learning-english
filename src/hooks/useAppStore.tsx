import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SEED_CHUNKS, SEED_MILESTONES } from '../data/seedData';
import {
  AppSettings,
  ChunkItem,
  Pillar,
  SessionLog,
  SessionMode,
  StageMilestone,
} from '../types';
import {
  addDays,
  calculateStreak,
  getSessionsThisWeekCount,
  getTodayISO,
} from '../utils/dateUtils';
import { useLocalStorage } from './useLocalStorage';

const DEFAULT_SETTINGS: AppSettings = {
  voiceURI: '',
  preferredLang: 'en-US',
  speechRate: 1.0,
  chimesEnabled: true,
  silentMode: false,
  darkMode: false,
  micDeviceId: '',
  phaseDurations: {
    inputSec: 300,
    reflexSec: 300,
    squeezerSec: 480,
    reviewSec: 120,
  },
};

export interface LogSessionPayload {
  pillar: Pillar;
  mode: SessionMode;
  speakingMinutes: number;
  fluencyRating: 1 | 2 | 3 | 4 | 5;
  translationLevel: 'low' | 'medium' | 'high';
  note?: string;
}

export interface AddCustomChunkPayload {
  phrase: string;
  nuanceVi: string;
  example?: string;
  pillar: Pillar;
}

export interface UpdateCustomChunkPayload {
  phrase: string;
  example: string;
  nuanceVi: string;
  pillar: Pillar;
}

export interface BackupPayload {
  app: 'LunchFluency';
  version: 1;
  exportedAt: string;
  data: {
    lf_chunks_v1: ChunkItem[];
    lf_sessions_v1: SessionLog[];
    lf_milestones_v1: StageMilestone[];
    lf_settings_v1: AppSettings;
  };
}

export type ImportResult =
  | { ok: true; summary: string }
  | { ok: false; error: string };

interface AppStoreContextValue {
  chunks: ChunkItem[];
  sessions: SessionLog[];
  milestones: StageMilestone[];
  settings: AppSettings;
  currentStreak: number;
  sessionsThisWeek: number;
  totalSpeakingMinutes: number;
  dueChunks: ChunkItem[];
  todayCompleted: boolean;
  micVerified: boolean;
  setMicVerified: (verified: boolean) => void;
  toggleChunkInBank: (chunkId: string) => void;
  addCustomChunk: (payload: AddCustomChunkPayload) => void;
  updateCustomChunk: (chunkId: string, payload: UpdateCustomChunkPayload) => void;
  deleteCustomChunk: (chunkId: string) => void;
  reviewChunkSRS: (chunkId: string, outcome: 'good' | 'retry') => void;
  resetChunkSRS: (chunkId: string) => void;
  logSession: (payload: LogSessionPayload) => SessionLog;
  toggleMilestone: (milestoneId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportBackup: () => BackupPayload;
  importBackup: (rawJson: string) => ImportResult;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function isValidPillar(val: unknown): val is Pillar {
  return val === 'work' || val === 'vietnam' || val === 'church';
}

function isValidMode(val: unknown): val is SessionMode {
  return val === 'full_20m' || val === 'reflex_only' || val === 'squeezer_only';
}

function isValidTranslationLevel(val: unknown): val is 'low' | 'medium' | 'high' {
  return val === 'low' || val === 'medium' || val === 'high';
}

function clampSrsLevel(val: unknown): 0 | 1 | 2 | 3 {
  if (val === 1 || val === 2 || val === 3) return val;
  return 0;
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function mergeSeedChunks(list: ChunkItem[]): ChunkItem[] {
  const existingIds = new Set(list.map((c) => c.id));
  const missing = SEED_CHUNKS.filter((c) => !existingIds.has(c.id));
  return missing.length > 0 ? [...list, ...missing] : list;
}

function mergeSeedMilestones(list: StageMilestone[]): StageMilestone[] {
  const existingIds = new Set(list.map((m) => m.id));
  const missing = SEED_MILESTONES.filter((m) => !existingIds.has(m.id));
  return missing.length > 0 ? [...list, ...missing] : list;
}

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rawChunks, setChunks] = useLocalStorage<ChunkItem[]>('lf_chunks_v1', SEED_CHUNKS);
  const [sessions, setSessions] = useLocalStorage<SessionLog[]>('lf_sessions_v1', []);
  const [rawMilestones, setMilestones] = useLocalStorage<StageMilestone[]>(
    'lf_milestones_v1',
    SEED_MILESTONES
  );
  const [rawSettings, setSettings] = useLocalStorage<AppSettings>('lf_settings_v1', DEFAULT_SETTINGS);
  const [micVerified, setMicVerified] = useState(false);

  const settings = useMemo<AppSettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      phaseDurations: {
        ...DEFAULT_SETTINGS.phaseDurations,
        ...(rawSettings?.phaseDurations ?? {}),
      },
    }),
    [rawSettings]
  );

  const chunks = useMemo(() => mergeSeedChunks(rawChunks), [rawChunks]);
  const milestones = useMemo(() => mergeSeedMilestones(rawMilestones), [rawMilestones]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', settings.darkMode);
    }
  }, [settings.darkMode]);

  const toggleChunkInBank = useCallback(
    (chunkId: string) => {
      const todayISO = getTodayISO();
      setChunks((prev) =>
        mergeSeedChunks(prev).map((item) => {
          if (item.id !== chunkId) return item;
          const nextInBank = !item.inBank;
          return {
            ...item,
            inBank: nextInBank,
            srsLevel: item.srsLevel,
            nextReviewDate: nextInBank ? todayISO : item.nextReviewDate,
          };
        })
      );
    },
    [setChunks]
  );

  const addCustomChunk = useCallback(
    (payload: AddCustomChunkPayload) => {
      const phrase = payload.phrase.trim();
      const nuanceVi = payload.nuanceVi.trim();
      if (!phrase) return;

      const todayISO = getTodayISO();
      const newChunk: ChunkItem = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        phrase,
        example: payload.example?.trim() || phrase,
        nuanceVi: nuanceVi || 'Cụm từ tự ghi chú trong buổi luyện nói.',
        pillar: payload.pillar,
        isCustom: true,
        inBank: true,
        srsLevel: 0,
        nextReviewDate: todayISO,
        createdAt: todayISO,
      };
      setChunks((prev) => [newChunk, ...prev]);
    },
    [setChunks]
  );

  const updateCustomChunk = useCallback(
    (chunkId: string, payload: UpdateCustomChunkPayload) => {
      const phrase = payload.phrase.trim();
      if (!phrase) return;

      setChunks((prev) =>
        prev.map((c) => {
          if (c.id !== chunkId || !c.isCustom) return c;
          return {
            ...c,
            phrase,
            example: payload.example.trim() || phrase,
            nuanceVi: payload.nuanceVi.trim() || c.nuanceVi,
            pillar: payload.pillar,
          };
        })
      );
    },
    [setChunks]
  );

  const deleteCustomChunk = useCallback(
    (chunkId: string) => {
      setChunks((prev) => prev.filter((c) => !(c.id === chunkId && c.isCustom)));
    },
    [setChunks]
  );

  const reviewChunkSRS = useCallback(
    (chunkId: string, outcome: 'good' | 'retry') => {
      const now = new Date();
      setChunks((prev) =>
        mergeSeedChunks(prev).map((item) => {
          if (item.id !== chunkId) return item;
          if (outcome === 'retry') {
            return {
              ...item,
              inBank: true,
              srsLevel: 0,
              nextReviewDate: getTodayISO(addDays(now, 1)),
            };
          }

          const nextLevel: 0 | 1 | 2 | 3 =
            item.srsLevel === 0 ? 1 : item.srsLevel === 1 ? 2 : 3;
          const daysToAdd = item.srsLevel === 0 ? 1 : item.srsLevel === 1 ? 3 : 7;

          return {
            ...item,
            inBank: true,
            srsLevel: nextLevel,
            nextReviewDate: getTodayISO(addDays(now, daysToAdd)),
          };
        })
      );
    },
    [setChunks]
  );

  const resetChunkSRS = useCallback(
    (chunkId: string) => {
      const todayISO = getTodayISO();
      setChunks((prev) =>
        mergeSeedChunks(prev).map((item) =>
          item.id === chunkId
            ? {
                ...item,
                inBank: true,
                srsLevel: 0,
                nextReviewDate: todayISO,
              }
            : item
        )
      );
    },
    [setChunks]
  );

  const logSession = useCallback(
    (payload: LogSessionPayload): SessionLog => {
      const now = new Date();
      const newLog: SessionLog = {
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: getTodayISO(now),
        completedAt: now.toISOString(),
        pillar: payload.pillar,
        mode: payload.mode,
        speakingMinutes: Math.max(1, Math.round(payload.speakingMinutes)),
        fluencyRating: payload.fluencyRating,
        translationLevel: payload.translationLevel,
        note: payload.note?.trim() || undefined,
      };
      setSessions((prev) => [newLog, ...prev]);
      return newLog;
    },
    [setSessions]
  );

  const toggleMilestone = useCallback(
    (milestoneId: string) => {
      const todayISO = getTodayISO();
      setMilestones((prev) =>
        mergeSeedMilestones(prev).map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                completed: !m.completed,
                completedDate: !m.completed ? todayISO : undefined,
              }
            : m
        )
      );
    },
    [setMilestones]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (patch.micDeviceId !== undefined && patch.micDeviceId !== settings.micDeviceId) {
        setMicVerified(false);
      }
      setSettings((prev) => ({
        ...DEFAULT_SETTINGS,
        ...prev,
        ...patch,
        phaseDurations: {
          ...DEFAULT_SETTINGS.phaseDurations,
          ...(prev?.phaseDurations ?? {}),
          ...(patch.phaseDurations ?? {}),
        },
      }));
    },
    [setSettings, settings.micDeviceId]
  );

  const exportBackup = useCallback((): BackupPayload => {
    return {
      app: 'LunchFluency',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        lf_chunks_v1: chunks,
        lf_sessions_v1: sessions,
        lf_milestones_v1: milestones,
        lf_settings_v1: settings,
      },
    };
  }, [chunks, sessions, milestones, settings]);

  const importBackup = useCallback(
    (rawJson: string): ImportResult => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        return { ok: false, error: 'Không thể đọc file JSON. Vui lòng kiểm tra lại file sao lưu.' };
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'File JSON không đúng định dạng sao lưu của LunchFluency.' };
      }

      const root = parsed as Record<string, unknown>;
      const source =
        root.data && typeof root.data === 'object' && !Array.isArray(root.data)
          ? (root.data as Record<string, unknown>)
          : root;

      const hasAnyKey =
        'lf_chunks_v1' in source ||
        'lf_sessions_v1' in source ||
        'lf_milestones_v1' in source ||
        'lf_settings_v1' in source;

      if (!hasAnyKey) {
        return { ok: false, error: 'File JSON không đúng định dạng sao lưu của LunchFluency.' };
      }

      const todayISO = getTodayISO();

      let nextChunks = chunks;
      if (Array.isArray(source.lf_chunks_v1)) {
        const sanitizedChunks: ChunkItem[] = [];
        for (const item of source.lf_chunks_v1) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as Record<string, unknown>;
          if (
            typeof obj.id !== 'string' ||
            typeof obj.phrase !== 'string' ||
            !obj.phrase.trim() ||
            !isValidPillar(obj.pillar)
          ) {
            continue;
          }
          sanitizedChunks.push({
            id: obj.id,
            phrase: obj.phrase.trim(),
            example: typeof obj.example === 'string' && obj.example.trim() ? obj.example.trim() : obj.phrase.trim(),
            nuanceVi: typeof obj.nuanceVi === 'string' ? obj.nuanceVi : '',
            pillar: obj.pillar,
            isCustom: Boolean(obj.isCustom),
            inBank: Boolean(obj.inBank),
            srsLevel: clampSrsLevel(obj.srsLevel),
            nextReviewDate:
              typeof obj.nextReviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.nextReviewDate)
                ? obj.nextReviewDate
                : todayISO,
            createdAt:
              typeof obj.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.createdAt)
                ? obj.createdAt
                : todayISO,
          });
        }
        nextChunks = mergeSeedChunks(sanitizedChunks);
      }

      let nextSessions = sessions;
      if (Array.isArray(source.lf_sessions_v1)) {
        const sanitizedSessions: SessionLog[] = [];
        for (const item of source.lf_sessions_v1) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as Record<string, unknown>;
          if (
            typeof obj.id !== 'string' ||
            typeof obj.date !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(obj.date) ||
            !isValidPillar(obj.pillar) ||
            !isValidMode(obj.mode) ||
            typeof obj.speakingMinutes !== 'number' ||
            !Number.isFinite(obj.speakingMinutes) ||
            !isValidTranslationLevel(obj.translationLevel)
          ) {
            continue;
          }
          const rating = Math.min(5, Math.max(1, Math.round(Number(obj.fluencyRating) || 3))) as
            | 1
            | 2
            | 3
            | 4
            | 5;
          sanitizedSessions.push({
            id: obj.id,
            date: obj.date,
            completedAt:
              typeof obj.completedAt === 'string' && obj.completedAt
                ? obj.completedAt
                : `${obj.date}T12:00:00.000Z`,
            pillar: obj.pillar,
            mode: obj.mode,
            speakingMinutes: Math.max(1, Math.round(obj.speakingMinutes)),
            fluencyRating: rating,
            translationLevel: obj.translationLevel,
            note: typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined,
          });
        }
        sanitizedSessions.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
        nextSessions = sanitizedSessions;
      }

      let nextMilestones = milestones;
      if (Array.isArray(source.lf_milestones_v1)) {
        const sanitizedMilestones: StageMilestone[] = [];
        for (const item of source.lf_milestones_v1) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as Record<string, unknown>;
          if (
            typeof obj.id !== 'string' ||
            (obj.stage !== 3 && obj.stage !== 4 && obj.stage !== 5) ||
            typeof obj.completed !== 'boolean'
          ) {
            continue;
          }
          const seedMatch = SEED_MILESTONES.find((m) => m.id === obj.id);
          const titleVi =
            typeof obj.titleVi === 'string' && obj.titleVi.trim()
              ? obj.titleVi
              : seedMatch?.titleVi ?? '';
          if (!titleVi) continue;
          sanitizedMilestones.push({
            id: obj.id,
            stage: obj.stage,
            titleVi,
            completed: obj.completed,
            completedDate:
              obj.completed && typeof obj.completedDate === 'string' ? obj.completedDate : undefined,
          });
        }
        nextMilestones = mergeSeedMilestones(sanitizedMilestones);
      }

      let nextSettings = settings;
      if (source.lf_settings_v1 && typeof source.lf_settings_v1 === 'object' && !Array.isArray(source.lf_settings_v1)) {
        const raw = source.lf_settings_v1 as Record<string, unknown>;
        const rawDurations =
          raw.phaseDurations && typeof raw.phaseDurations === 'object' && !Array.isArray(raw.phaseDurations)
            ? (raw.phaseDurations as Record<string, unknown>)
            : {};

        nextSettings = {
          voiceURI: typeof raw.voiceURI === 'string' ? raw.voiceURI : DEFAULT_SETTINGS.voiceURI,
          preferredLang: raw.preferredLang === 'en-GB' ? 'en-GB' : 'en-US',
          speechRate: clampNumber(raw.speechRate, 0.75, 1.25, DEFAULT_SETTINGS.speechRate),
          chimesEnabled:
            typeof raw.chimesEnabled === 'boolean' ? raw.chimesEnabled : DEFAULT_SETTINGS.chimesEnabled,
          silentMode:
            typeof raw.silentMode === 'boolean' ? raw.silentMode : DEFAULT_SETTINGS.silentMode,
          darkMode: typeof raw.darkMode === 'boolean' ? raw.darkMode : DEFAULT_SETTINGS.darkMode,
          micDeviceId:
            typeof raw.micDeviceId === 'string' ? raw.micDeviceId : DEFAULT_SETTINGS.micDeviceId,
          phaseDurations: {
            inputSec: Math.round(
              clampNumber(rawDurations.inputSec, 5, 3600, DEFAULT_SETTINGS.phaseDurations.inputSec)
            ),
            reflexSec: Math.round(
              clampNumber(rawDurations.reflexSec, 5, 3600, DEFAULT_SETTINGS.phaseDurations.reflexSec)
            ),
            squeezerSec: Math.round(
              clampNumber(rawDurations.squeezerSec, 5, 3600, DEFAULT_SETTINGS.phaseDurations.squeezerSec)
            ),
            reviewSec: Math.round(
              clampNumber(rawDurations.reviewSec, 5, 3600, DEFAULT_SETTINGS.phaseDurations.reviewSec)
            ),
          },
        };
      }

      setChunks(nextChunks);
      setSessions(nextSessions);
      setMilestones(nextMilestones);
      setSettings(nextSettings);

      const savedCount = nextChunks.filter((c) => c.inBank || c.isCustom).length;
      const completedMilestoneCount = nextMilestones.filter((m) => m.completed).length;

      return {
        ok: true,
        summary: `Đã khôi phục ${nextSessions.length} buổi tập, ${savedCount} cụm từ đã lưu và ${completedMilestoneCount} cột mốc đã đạt.`,
      };
    },
    [chunks, milestones, sessions, setChunks, setMilestones, setSessions, setSettings, settings]
  );

  const currentStreak = useMemo(() => calculateStreak(sessions), [sessions]);
  const sessionsThisWeek = useMemo(() => getSessionsThisWeekCount(sessions), [sessions]);
  const totalSpeakingMinutes = useMemo(
    () => sessions.reduce((acc, s) => acc + s.speakingMinutes, 0),
    [sessions]
  );

  const todayISO = getTodayISO();
  const dueChunks = useMemo(
    () =>
      chunks.filter(
        (c) => (c.inBank || c.isCustom) && c.srsLevel < 3 && c.nextReviewDate <= todayISO
      ),
    [chunks, todayISO]
  );

  const todayCompleted = useMemo(
    () => sessions.some((s) => s.date === todayISO),
    [sessions, todayISO]
  );

  const value = useMemo<AppStoreContextValue>(
    () => ({
      chunks,
      sessions,
      milestones,
      settings,
      currentStreak,
      sessionsThisWeek,
      totalSpeakingMinutes,
      dueChunks,
      todayCompleted,
      micVerified,
      setMicVerified,
      toggleChunkInBank,
      addCustomChunk,
      updateCustomChunk,
      deleteCustomChunk,
      reviewChunkSRS,
      resetChunkSRS,
      logSession,
      toggleMilestone,
      updateSettings,
      exportBackup,
      importBackup,
    }),
    [
      chunks,
      sessions,
      milestones,
      settings,
      currentStreak,
      sessionsThisWeek,
      totalSpeakingMinutes,
      dueChunks,
      todayCompleted,
      micVerified,
      toggleChunkInBank,
      addCustomChunk,
      updateCustomChunk,
      deleteCustomChunk,
      reviewChunkSRS,
      resetChunkSRS,
      logSession,
      toggleMilestone,
      updateSettings,
      exportBackup,
      importBackup,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
