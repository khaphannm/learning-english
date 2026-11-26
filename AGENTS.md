# LunchFluency — Workspace Rules & Project Handoff

Always read `Spec.md` at the repository root before planning or implementing new features.

## 1. Product & Architecture Overview
- **Goal:** 20-minute daily English reflex & tracking web app for a working professional in Vietnam moving from Stage 2.5 to Stage 4/5 across 3 pillars: `work`, `vietnam`, and `church`.
- **Stack:** React 18, TypeScript (`strict: true`), Vite, Tailwind CSS (`darkMode: 'class'`), `react-router-dom`, `lucide-react`.
- **Local-First Persistence (`src/hooks/useAppStore.tsx`):**
  - `lf_chunks_v1` — `ChunkItem[]` (seeded from `SEED_CHUNKS`, merges missing seed IDs without overwriting user state)
  - `lf_sessions_v1` — `SessionLog[]`
  - `lf_milestones_v1` — `StageMilestone[]` (seeded from `SEED_MILESTONES`)
  - `lf_settings_v1` — `AppSettings` (voice, preferredLang, speechRate, chimesEnabled, silentMode, darkMode, `phaseDurations`)

## 2. Directory Map
- `src/types/index.ts` — Core models (`Pillar`, `ChunkItem`, `DailyLessonPack`, `SessionLog`, `StageMilestone`, `SessionMode`, `SessionPhase`, `AppSettings`).
- `src/data/seedData.ts` — 9 `DailyLessonPack`s (each `inputScript` 96–104 words, 6 `reflexQuestions`), 27 `ChunkItem`s (with Vietnamese nuance notes, matched verbatim inside each script), and 12 `StageMilestone`s (4 per Stage 3, 4, 5).
- `src/hooks/` — `useAppStore.tsx`, `useLocalStorage.ts`, `useTTS.ts`, `useRecorder.ts`.
- `src/utils/` — `sound.ts` (Web Audio low-pass chimes), `dateUtils.ts` (local `YYYY-MM-DD`, Mon–Sat streak with Sunday bridge), `highlightChunks.ts`, `pillarMeta.ts`.
- `src/components/` — `Navbar.tsx`, `session/SessionHeader.tsx`, `session/PhaseInput.tsx`, `session/PhaseReflex.tsx`, `session/PhaseSqueezer.tsx`, `session/PhaseReview.tsx`.
- `src/pages/` — `DashboardPage.tsx` (`/`), `SessionPage.tsx` (`/session`).

## 3. Non-Negotiable UI/UX & Technical Invariants
- **Aesthetic ("Calm Midday Focus"):** Warm `#FAF9F6` light background, crisp white cards, `teal-600` primary accents, `amber` countdown/streak accents, Dark Mode supported via `dark` class.
- **Bilingual Clarity:** Concise Vietnamese UI labels/instructions; natural English content (`18px–22px` during drills). Never use textbook clichés.
- **Zero-Clutter & Anti-Filter Rules:**
  - Hide `Navbar` on `/session`.
  - **No Pause button** during Phase 2's 3-2-1 countdown or Phase 3's active speaking rounds (`120s`, `90s`, `60s`).
  - Keep `useRecorder` Silent / No-Mic Fallback resilient: if mic permission is denied or `silentMode` is true, timers and drills must continue with zero uncaught errors.
  - Keep `PhaseReview` WebM playback `"Nghe 30 giây cuối"` duration calculation protected (`Number.isFinite(audio.duration) ? audio.duration : clip.durationSec`).
  - Avoid calling parent `setState` inside another component's `setState` updater function (use `useEffect` on countdown ticks).
  - Always use `getTodayISO()` from `src/utils/dateUtils.ts` (local calendar date, never UTC `toISOString().slice(0, 10)`).
  - Preserve responsive layout down to `390px` mobile width (`scrollWidth <= innerWidth`).
- **Build & Checks:** Verify changes with `npm run typecheck && npm run build` (`tsc --noEmit && vite build`).

## 4. Current Status & Next Tasks
- **Completed & Verified:**
  - **Module A (`/`):** Dashboard, Quick Stats row, Pillar switcher (`work` / `vietnam` / `church`), Lesson Pack picker, Primary 20-min CTA, Standalone shortcuts (`5m Reflex`, `8m Squeezer`), recent history & milestone snapshot.
  - **Module B (`/session`):** Full 4-phase engine (`5m Input -> 5m 3s Reflex -> 8m 2-1.5-1 Squeezer -> 2m Review & Log`), Web Audio chimes (`sound.ts`), natural voice TTS + sentence highlighting (`useTTS.ts`), and `MediaRecorder` + Silent Fallback (`useRecorder.ts`).
- **Remaining Roadmap (`Spec.md` Modules C, D, E):**
  1. **Module C (`/chunks`):** Context Chunk Bank page with pillar filter, search bar, TTS play button, SRS-lite (`1–3–7` day) review drawer (`Got it` / `Needs practice`), and custom chunk add/edit/delete.
  2. **Module D (`/progress`):** 30-day Consistency Calendar, weekly speaking output stats, and interactive Stage 3–5 milestone checklist (persisting via `toggleMilestone` in `useAppStore`).
  3. **Module E (`/settings`):** Voice picker, default speech rate, chime & silent mode defaults, customizable `phaseDurations` (`5 / 5 / 8 / 2`), and **JSON Export / Import** for `lf_*_v1` `localStorage` backup & cross-device sync.
  4. Wire routes (`/chunks`, `/progress`, `/settings`) in `src/App.tsx` and navigation links in `src/components/Navbar.tsx` (while keeping `Navbar` hidden on `/session`).
