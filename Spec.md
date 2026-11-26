# SPEC: LunchFluency — 20-Minute Daily English Reflex & Tracking Web App

## 1. Product Vision & User Context
- **Target User:** Working professional in Vietnam currently between Stage 2 (Early Production / A2) and Stage 3 (Speech Emergence / B1), aiming for Stage 5 (Advanced Fluency / C1–C2).
- **Daily Routine:** Strictly **20 minutes during lunch break (11:30 – 13:00)**, Mon–Sat (Sunday is real-world practice).
- **Primary Contexts (3 Pillars):**
  1. `work` — Workplace updates, meetings, problem-solving, daily tasks.
  2. `vietnam` — Hometown, food, weather, daily life, explaining Vietnamese culture to foreigners.
  3. `church` — Building natural friendships with foreign missionaries at church, welcoming guests, sharing personal faith/testimony, church activities.
- **Core Problems Solved:**
  1. *Low frequency:* Habit tracking, 1-click session launch, zero setup friction.
  2. *Internal translation trap:* 3-second forced reflex drills with auto-countdown.
  3. *Over-monitoring (grammar anxiety):* 2–1.5–1 fluency squeezing timer + Paraphrase Rescue cues.
  4. *Input/Output imbalance:* Structured 5-min shadowing/chunk harvesting before 13-min speaking output.

---

## 2. Tech Stack & Architecture
- **Frontend:** React 18+ (Vite), TypeScript, Tailwind CSS, Lucide Icons (`lucide-react`).
- **Persistence (Local-First, Zero Backend Required):**
  - `localStorage` for user progress, streaks, session logs, custom chunks, stage milestones, and settings.
  - In-memory `Blob` URLs (`URL.createObjectURL`) for current-session audio recordings (prevents browser storage bloat; optional download button for user to keep an audio clip).
- **Native Browser APIs:**
  - `MediaRecorder API`: Record user voice during drills and play back during review. Must handle microphone permission gracefully with a "Silent / No-Mic Fallback Mode" (timer still runs if user is in a quiet office or denies mic).
  - `Web Speech API (speechSynthesis)`: Read input scripts and chunks aloud in natural English (`en-US` or `en-GB` voice picker, adjustable rate `0.8x – 1.15x`).
  - `Web Audio API`: Generate soft, non-intrusive chime sounds for phase transitions and 3-second countdown ticks (mute toggle included).
- **Responsive Design:** Desktop-friendly (office PC) and Mobile-first friendly (smartphone during lunch).

---

## 3. Core Functional Modules

### Module A: Dashboard & Quick Launcher (`/`)
- **Primary CTA:** Prominent button *"Start Today's 20-Min Session"* (shows today's rotating pillar: Work / Vietnam / Church, with option to switch pillar before starting).
- **Quick Stats Row:** Current Streak (days), Sessions This Week (`x / 6`), Total Speaking Minutes, Saved Chunks Due for Review.
- **Standalone Mode Shortcuts:** Allow running individual drills (e.g., *5m Reflex Only*, *8m Squeezer Only*) if the user only has 5–10 minutes on a busy day.

### Module B: Guided 20-Minute Session Engine (`/session`)
A linear 4-phase state machine implementing the **5 – 5 – 8 – 2** framework. Includes a clean top progress bar, phase timer, gentle audio chimes, and a "Skip / Next Phase" control.

1. **Phase 1: Input & Chunk Harvest (5 mins / 300s)**
   - Displays a short, natural spoken-English script (80–120 words) matching the chosen pillar (`work`, `vietnam`, or `church`).
   - Controls: Play/Pause TTS, playback speed (`0.85x`, `1.0x`, `1.1x`), repeat loop for shadowing.
   - Highlights **3 Target Chunks** inside the script with Vietnamese nuance notes (not word-for-word translation) and a 1-click *"Save to Chunk Bank"* toggle.
2. **Phase 2: 3-Second Reflex Drill (5 mins / 300s)**
   - Presents 6 rapid-fire conversational prompts/questions from the selected pillar.
   - **Flow per question:**
     1. Show prompt (and optionally speak it via TTS).
     2. **3-2-1 Countdown** (visual + soft tick) — *no pause button during countdown to break internal translation*.
     3. **Speak Window (25 seconds):** Mic auto-records (if permitted), subtle pulsing waveform/ring. User can click *"Next Question"* early once answered.
   - Displays a minimal hint chip *"Don't fix grammar — keep moving!"*.
3. **Phase 3: Fluency Squeezer 2 – 1.5 – 1 (8 mins / 480s)**
   - Presents 1 speaking topic tailored to the pillar + 3 target chunks from Phase 1 as subtle memory cues + a **Paraphrase Rescue Tip** (e.g., *"Stuck on 'thông công'? Describe it: spending time together after church to eat and encourage each other"*).
   - **3 Timed Rounds:**
     - Round 1: `120s` speaking -> `15s` breath/reset.
     - Round 2: `90s` speaking (same story, smoother & faster) -> `15s` breath/reset.
     - Round 3: `60s` speaking (auto-recorded for Phase 4 review).
   - No pause button during active speaking rounds (only "Restart Round" or "End Session").
4. **Phase 4: Review & Log (2 mins / 120s)**
   - Audio player to listen back to Round 3 (with a quick button *"Play Last 30s"*).
   - 2 quick self-check inputs (takes <15 seconds):
     - Fluency feeling (1–5 scale).
     - Internal translation check (*"Low / Medium / High"*).
   - Optional 1-line reflection note or *"Add a new chunk I struggled to say"*.
   - Button *"Complete Day & Save Streak"* -> logs session, updates streak, shows brief encouraging summary.

### Module C: Context Chunk Bank & Spaced Repetition (`/chunks`)
- Filterable by pillar (`All`, `Work`, `Vietnam`, `Church`) and search bar.
- Each chunk card shows: English phrase, natural example sentence, Vietnamese nuance/usage tip, TTS play button, and Review Status.
- **SRS-lite Review Queue (1 – 3 – 7 days):**
  - Chunks due today appear in a quick *"Review Due Chunks"* flashcard drawer.
  - User listens, says a sentence aloud using the chunk, and clicks *"Got it (Next interval)"* or *"Needs practice (Reset to 1 day)"*.
- Ability to add, edit, and delete custom chunks.

### Module D: Progress & Stage 2.5 → 5 Roadmap (`/progress`)
- **Consistency Calendar:** Last 30 days / current month grid showing completed sessions (color-coded by pillar or full/partial completion).
- **Weekly Output Stats:** Total minutes actively spoken per week.
- **Stage Milestone Checklist:** Interactive checklist tracking observable real-world milestones across:
  - Stage 3 (B1 — Speech Emergence)
  - Stage 4 (B2 — Intermediate Fluency)
  - Stage 5 (C1/C2 — Advanced Fluency)
  - *(Examples: "Had a 5-min conversation with a foreign missionary without translating word-for-word", "Explained a Vietnamese dish/tradition smoothly by paraphrasing", "Spoke for 60s on a work topic with <2 long pauses").*

### Module E: Settings & Data Portability (`/settings`)
- TTS Voice selection & default speed.
- Sound chimes On/Off; Silent Mode (disable mic prompts) On/Off.
- Custom timer adjustment (default `5 / 5 / 8 / 2`, editable for testing or shorter days).
- **Backup & Restore:** Export all `localStorage` data to a `.json` file and Import `.json` to sync between office PC and personal phone.

---

## 4. Data Models (TypeScript)

```ts
export type Pillar = 'work' | 'vietnam' | 'church';

export interface ChunkItem {
  id: string;
  phrase: string;
  example: string;
  nuanceVi: string; // Context/usage note in Vietnamese
  pillar: Pillar;
  isCustom?: boolean;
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

export interface SessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  pillar: Pillar;
  mode: 'full_20m' | 'reflex_only' | 'squeezer_only';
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
```

---

## 5. Seed Content Requirements
Provide rich, natural, non-textbook seed data (`src/data/seedData.ts`):
- **At least 9 complete `DailyLessonPack` items** (3 for `work`, 3 for `vietnam`, 3 for `church`) tailored specifically to Stage 2.5 → Stage 4 transition:
  - *Church examples:* Welcoming a missionary after Sunday service; sharing what church community means to you; explaining how your faith helps you handle work stress.
  - *Vietnam examples:* Introducing local lunch/street food & coffee culture; explaining Tet/family traditions; talking about Ho Chi Minh City's pace of life and weather.
  - *Work examples:* Giving a quick daily standup update; explaining a delay politely; suggesting a practical improvement in a team meeting.
- **At least 27 `ChunkItem` entries** linked to the lesson packs (natural spoken chunks like *"How are you settling in?"*, *"What I love most about..."*, *"To put it simply..."*, *"Right now, I'm juggling..."*).
- **12 observable `StageMilestone` items** (4 per Stage 3, 4, 5).

---

## 6. UI/UX Guidelines
- **Aesthetic ("Calm Midday Focus"):** Warm light background (`#FAF9F6` / `slate-50`), crisp white cards, deep teal/emerald primary accents (`teal-600`), subtle amber for countdowns/streaks. Optional Dark Mode toggle.
- **Bilingual Clarity:** UI navigation and instructions in concise Vietnamese; learning content, prompts, and speaking cues in clear, readable English (large font size `18px–22px` during speaking drills so user doesn't squint).
- **Zero-Clutter Session View:** During the 20-minute session, hide sidebar/bottom navigation so the user stays locked into the flow.