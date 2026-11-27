export type Pillar = 'work' | 'vietnam' | 'church';

export interface ChunkItem {
  id: string;
  phrase: string;
  example: string;
  nuanceVi: string; // Context/usage note in Vietnamese
  pillar: Pillar;
  isCustom?: boolean;
  inBank?: boolean; // True once saved/harvested by user or seeded as starter review chunk
  srsLevel: 0 | 1 | 2 | 3; // 0=new, 1=+1d, 2=+3d, 3=+7d/mastered
  nextReviewDate: string; // ISO date YYYY-MM-DD
  createdAt: string;
}

export interface DailyLessonPack {
  id: string;
  pillar: Pillar;
  stageTarget: 'stage3' | 'stage4' | 'stage5';
  title: string;
  inputScript: string; // 80-120 words natural spoken English
  featuredChunkIds: string[]; // 3 chunk IDs from seed data
  reflexQuestions: string[]; // 6 rapid-fire questions
  squeezerTopic: string;
  paraphraseTip: string;
}

export type SessionMode = 'full_20m' | 'reflex_only' | 'squeezer_only';
export type SessionPhase = 'input' | 'reflex' | 'squeezer' | 'review';

export interface SessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  pillar: Pillar;
  mode: SessionMode;
  speakingMinutes: number;
  fluencyRating: 1 | 2 | 3 | 4 | 5;
  translationLevel: 'low' | 'medium' | 'high';
  note?: string;
}

export interface StageMilestone {
  id: string;
  stage: 3 | 4 | 5;
  titleVi: string;
  completed: boolean;
  completedDate?: string;
}

export interface PhaseDurations {
  inputSec: number;
  reflexSec: number;
  squeezerSec: number;
  reviewSec: number;
}

export interface AppSettings {
  voiceURI: string;
  preferredLang: 'en-US' | 'en-GB';
  speechRate: number;
  chimesEnabled: boolean;
  silentMode: boolean;
  darkMode: boolean;
  micDeviceId: string;
  phaseDurations: PhaseDurations;
}
