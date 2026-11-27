import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MicCheckModal } from '../components/MicCheckModal';
import { PhaseInput } from '../components/session/PhaseInput';
import { PhaseReflex } from '../components/session/PhaseReflex';
import { PhaseReview } from '../components/session/PhaseReview';
import { PhaseSqueezer } from '../components/session/PhaseSqueezer';
import { SessionHeader } from '../components/session/SessionHeader';
import { SEED_LESSON_PACKS } from '../data/seedData';
import { useAppStore } from '../hooks/useAppStore';
import { RecordedClip, useRecorder } from '../hooks/useRecorder';
import { Pillar, SessionMode, SessionPhase } from '../types';
import {
  playPhaseChangeChime,
  playSessionCompleteChime,
  playSoundTogglePreview,
  unlockAudio,
} from '../utils/sound';

function parsePillar(val: string | null): Pillar {
  if (val === 'work' || val === 'vietnam' || val === 'church') return val;
  return 'work';
}

function parseMode(val: string | null): SessionMode {
  if (val === 'full_20m' || val === 'reflex_only' || val === 'squeezer_only') return val;
  return 'full_20m';
}

function getPhasesForMode(mode: SessionMode): SessionPhase[] {
  if (mode === 'reflex_only') return ['reflex', 'review'];
  if (mode === 'squeezer_only') return ['squeezer', 'review'];
  return ['input', 'reflex', 'squeezer', 'review'];
}

export const SessionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    chunks,
    settings,
    currentStreak,
    sessionsThisWeek,
    micVerified,
    setMicVerified,
    toggleChunkInBank,
    addCustomChunk,
    logSession,
    updateSettings,
  } = useAppStore();

  const pillar = parsePillar(searchParams.get('pillar'));
  const mode = parseMode(searchParams.get('mode'));
  const requestedPackId = searchParams.get('pack');

  const pack = useMemo(() => {
    return (
      SEED_LESSON_PACKS.find((p) => p.id === requestedPackId) ??
      SEED_LESSON_PACKS.find((p) => p.pillar === pillar) ??
      SEED_LESSON_PACKS[0]
    );
  }, [requestedPackId, pillar]);

  const featuredChunks = useMemo(
    () =>
      pack.featuredChunkIds
        .map((id) => chunks.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [pack, chunks]
  );

  const phases = useMemo(() => getPhasesForMode(mode), [mode]);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const currentPhase = phases[phaseIndex] ?? 'review';

  const getPhaseDuration = useCallback(
    (phase: SessionPhase) => {
      if (phase === 'input') return settings.phaseDurations.inputSec;
      if (phase === 'reflex') return settings.phaseDurations.reflexSec;
      if (phase === 'squeezer') return settings.phaseDurations.squeezerSec;
      return settings.phaseDurations.reviewSec;
    },
    [settings.phaseDurations]
  );

  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(() =>
    getPhaseDuration(phases[0] ?? 'input')
  );
  const [round3Clip, setRound3Clip] = useState<RecordedClip | null>(null);
  const [squeezerClips, setSqueezerClips] = useState<RecordedClip[]>([]);
  const [phase2Clips, setPhase2Clips] = useState<RecordedClip[]>([]);

  const [isSpeakingActive, setIsSpeakingActive] = useState(false);
  const [activeSpeakingSeconds, setActiveSpeakingSeconds] = useState(0);
  const [isMicCheckOpen, setIsMicCheckOpen] = useState(false);

  const {
    status: micStatus,
    inputLevel,
    isVoiceActive,
    hadVoiceInClip,
    isMicSilentWarning,
    activeDeviceLabel,
    prepareMic,
    startRecording,
    stopRecording,
    abortRecording,
    releaseMicStream,
  } = useRecorder(settings.silentMode, settings.micDeviceId);

  const micStatusRef = useRef(micStatus);
  micStatusRef.current = micStatus;

  // Mark session mic as verified once voice is actively detected
  useEffect(() => {
    if (hadVoiceInClip) {
      setMicVerified(true);
    }
  }, [hadVoiceInClip, setMicVerified]);

  // Release hardware mic stream whenever not in speaking drills
  useEffect(() => {
    if (currentPhase === 'input' || currentPhase === 'review') {
      releaseMicStream();
    }
  }, [currentPhase, releaseMicStream]);

  // Reset session phase countdown whenever phase changes
  useEffect(() => {
    setPhaseSecondsLeft(getPhaseDuration(currentPhase));
  }, [currentPhase, getPhaseDuration]);

  // Track active speaking seconds in Phase 2 & Phase 3
  useEffect(() => {
    if (!isSpeakingActive) return;
    const interval = window.setInterval(() => {
      setActiveSpeakingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isSpeakingActive]);

  const handleOpenMicCheck = useCallback(() => {
    abortRecording();
    releaseMicStream();
    setIsMicCheckOpen(true);
  }, [abortRecording, releaseMicStream]);

  const handleCloseMicCheck = useCallback(() => {
    setIsMicCheckOpen(false);
    if (!settings.silentMode && (currentPhase === 'reflex' || currentPhase === 'squeezer')) {
      void prepareMic();
    }
  }, [settings.silentMode, currentPhase, prepareMic]);

  const handlePhase2ClipRecorded = useCallback((clip: RecordedClip) => {
    setPhase2Clips((prev) => [clip, ...prev]);
  }, []);

  const handleSqueezerRoundClipRecorded = useCallback((clip: RecordedClip) => {
    setSqueezerClips((prev) => [clip, ...prev]);
  }, []);

  const goToNextPhase = useCallback(async () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setIsSpeakingActive(false);

    if (micStatusRef.current === 'recording') {
      const clip = await stopRecording();
      if (clip) {
        if (currentPhase === 'squeezer') {
          setRound3Clip(clip);
        } else if (currentPhase === 'reflex') {
          setPhase2Clips((prev) => [clip, ...prev]);
        }
      }
    }

    if (phaseIndex + 1 < phases.length) {
      playPhaseChangeChime(settings.chimesEnabled);
      setPhaseIndex((prev) => prev + 1);
    }
  }, [currentPhase, phaseIndex, phases.length, settings.chimesEnabled, stopRecording]);

  // Phase countdown timer (pauses while MicCheckModal is open; auto-advances phases 1-3)
  useEffect(() => {
    if (isMicCheckOpen) return;
    const interval = window.setInterval(() => {
      setPhaseSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentPhase, isMicCheckOpen]);

  useEffect(() => {
    if (currentPhase !== 'review' && phaseSecondsLeft === 0 && !isMicCheckOpen) {
      void goToNextPhase();
    }
  }, [currentPhase, phaseSecondsLeft, isMicCheckOpen, goToNextPhase]);

  const handleCompleteSqueezer = useCallback(
    (clip: RecordedClip | null) => {
      if (clip) {
        setRound3Clip(clip);
      }
      playPhaseChangeChime(settings.chimesEnabled);
      setIsSpeakingActive(false);
      setPhaseIndex((prev) => Math.min(phases.length - 1, prev + 1));
    },
    [phases.length, settings.chimesEnabled]
  );

  const handleExitSession = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    abortRecording();
    releaseMicStream();
    navigate('/');
  }, [abortRecording, navigate, releaseMicStream]);

  const handleToggleChimes = () => {
    const next = !settings.chimesEnabled;
    unlockAudio();
    updateSettings({ chimesEnabled: next });
    if (next) {
      playSoundTogglePreview(true);
    }
  };

  const estimatedSpeakingMinutes = Math.max(
    1,
    Math.round(activeSpeakingSeconds / 60)
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950">
      <SessionHeader
        pillar={pack.pillar}
        phases={phases}
        currentPhase={currentPhase}
        phaseSecondsLeft={phaseSecondsLeft}
        chimesEnabled={settings.chimesEnabled}
        silentMode={settings.silentMode}
        micStatus={micStatus}
        isVoiceActive={isVoiceActive}
        isMicSilentWarning={isMicSilentWarning}
        micVerified={micVerified}
        onToggleChimes={handleToggleChimes}
        onOpenMicCheck={handleOpenMicCheck}
        onSkipPhase={() => void goToNextPhase()}
        onExitSession={handleExitSession}
      />

      <main className="mx-auto max-w-4xl px-3 py-5 sm:px-6 sm:py-8">
        {currentPhase === 'input' && (
          <PhaseInput
            pack={pack}
            featuredChunks={featuredChunks}
            settings={settings}
            micVerified={micVerified}
            onUpdateSettings={updateSettings}
            onToggleChunkInBank={toggleChunkInBank}
            onOpenMicCheck={handleOpenMicCheck}
            onCompletePhase={() => void goToNextPhase()}
          />
        )}

        {currentPhase === 'reflex' && (
          <PhaseReflex
            pack={pack}
            mode={mode}
            settings={settings}
            micStatus={micStatus}
            inputLevel={inputLevel}
            isVoiceActive={isVoiceActive}
            hadVoiceInClip={hadVoiceInClip}
            isMicSilentWarning={isMicSilentWarning}
            activeDeviceLabel={activeDeviceLabel}
            isMicCheckOpen={isMicCheckOpen}
            prepareMic={prepareMic}
            startRecording={startRecording}
            stopRecording={stopRecording}
            abortRecording={abortRecording}
            onOpenMicCheck={handleOpenMicCheck}
            onClipRecorded={handlePhase2ClipRecorded}
            onSpeakingTick={setIsSpeakingActive}
            onCompletePhase={() => void goToNextPhase()}
          />
        )}

        {currentPhase === 'squeezer' && (
          <PhaseSqueezer
            pack={pack}
            featuredChunks={featuredChunks}
            settings={settings}
            micStatus={micStatus}
            inputLevel={inputLevel}
            isVoiceActive={isVoiceActive}
            hadVoiceInClip={hadVoiceInClip}
            isMicSilentWarning={isMicSilentWarning}
            activeDeviceLabel={activeDeviceLabel}
            isMicCheckOpen={isMicCheckOpen}
            prepareMic={prepareMic}
            startRecording={startRecording}
            stopRecording={stopRecording}
            abortRecording={abortRecording}
            onOpenMicCheck={handleOpenMicCheck}
            onRoundClipRecorded={handleSqueezerRoundClipRecorded}
            onSpeakingTick={setIsSpeakingActive}
            onCompleteSqueezer={handleCompleteSqueezer}
          />
        )}

        {currentPhase === 'review' && (
          <PhaseReview
            pillar={pack.pillar}
            mode={mode}
            speakingMinutes={estimatedSpeakingMinutes}
            round3Clip={round3Clip}
            squeezerClips={squeezerClips}
            phase2Clips={phase2Clips}
            currentStreak={currentStreak}
            sessionsThisWeek={sessionsThisWeek}
            onOpenMicCheck={handleOpenMicCheck}
            onAddCustomChunk={addCustomChunk}
            onLogSession={logSession}
            onSessionCompleteSound={() => playSessionCompleteChime(settings.chimesEnabled)}
            onBackToDashboard={() => navigate('/')}
          />
        )}
      </main>

      <MicCheckModal isOpen={isMicCheckOpen} onClose={handleCloseMicCheck} />
    </div>
  );
};
