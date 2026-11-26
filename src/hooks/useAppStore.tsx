import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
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
  toggleChunkInBank: (chunkId: string) => void;
  addCustomChunk: (payload: AddCustomChunkPayload) => void;
  logSession: (payload: LogSessionPayload) => SessionLog;
  toggleMilestone: (milestoneId: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rawChunks, setChunks] = useLocalStorage<ChunkItem[]>('lf_chunks_v1', SEED_CHUNKS);
  const [sessions, setSessions] = useLocalStorage<SessionLog[]>('lf_sessions_v1', []);
  const [rawMilestones, setMilestones] = useLocalStorage<StageMilestone[]>(
    'lf_milestones_v1',
    SEED_MILESTONES
  );
  const [rawSettings, setSettings] = useLocalStorage<AppSettings>('lf_settings_v1', DEFAULT_SETTINGS);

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

  // Merge any missing seed chunks/milestones safely without overwriting user edits
  const chunks = useMemo(() => {
    const existingIds = new Set(rawChunks.map((c) => c.id));
    const missing = SEED_CHUNKS.filter((c) => !existingIds.has(c.id));
    return missing.length > 0 ? [...rawChunks, ...missing] : rawChunks;
  }, [rawChunks]);

  const milestones = useMemo(() => {
    const existingIds = new Set(rawMilestones.map((m) => m.id));
    const missing = SEED_MILESTONES.filter((m) => !existingIds.has(m.id));
    return missing.length > 0 ? [...rawMilestones, ...missing] : rawMilestones;
  }, [rawMilestones]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', settings.darkMode);
    }
  }, [settings.darkMode]);

  const toggleChunkInBank = useCallback(
    (chunkId: string) => {
      const todayISO = getTodayISO();
      setChunks((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const base = [
          ...prev,
          ...SEED_CHUNKS.filter((c) => !existingIds.has(c.id)),
        ];
        return base.map((item) => {
          if (item.id !== chunkId) return item;
          const nextInBank = !item.inBank;
          return {
            ...item,
            inBank: nextInBank,
            srsLevel: nextInBank && item.srsLevel === 0 ? 1 : item.srsLevel,
            nextReviewDate: nextInBank ? todayISO : item.nextReviewDate,
          };
        });
      });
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
        srsLevel: 1,
        nextReviewDate: todayISO,
        createdAt: todayISO,
      };
      setChunks((prev) => [newChunk, ...prev]);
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
        prev.map((m) =>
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
    [setSettings]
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
      toggleChunkInBank,
      addCustomChunk,
      logSession,
      toggleMilestone,
      updateSettings,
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
      toggleChunkInBank,
      addCustomChunk,
      logSession,
      toggleMilestone,
      updateSettings,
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
