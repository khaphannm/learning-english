import { useCallback, useEffect, useRef, useState } from 'react';
import { acquireMicStream, createStreamLevelMonitor } from '../utils/audioMonitor';

export type RecorderStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'recording'
  | 'denied'
  | 'unsupported'
  | 'silent';

export interface RecordedClip {
  id: string;
  label: string;
  phase: 'reflex' | 'squeezer';
  url: string;
  mimeType: string;
  durationSec: number;
  createdAt: number;
  hadVoice: boolean;
  peakLevel: number;
}

export interface StartRecordingMeta {
  label: string;
  phase: 'reflex' | 'squeezer';
}

const VOICE_HANGOVER_MS = 400;
const SILENT_WARNING_DELAY_MS = 4000;

export function useRecorder(silentMode: boolean, micDeviceId = '') {
  const [status, setStatus] = useState<RecorderStatus>(silentMode ? 'silent' : 'idle');
  const [inputLevel, setInputLevel] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [hadVoiceInClip, setHadVoiceInClip] = useState(false);
  const [isMicSilentWarning, setIsMicSilentWarning] = useState(false);
  const [activeDeviceLabel, setActiveDeviceLabel] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const monitorStopRef = useRef<(() => void) | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number>(0);
  const lastVoiceAtRef = useRef<number>(0);
  const clipHadVoiceRef = useRef(false);
  const clipPeakLevelRef = useRef(0);
  const opIdRef = useRef(0);
  const activeMetaRef = useRef<StartRecordingMeta>({
    label: 'Bản thu âm',
    phase: 'squeezer',
  });
  const permissionDeniedRef = useRef(false);
  const createdUrlsRef = useRef<string[]>([]);

  const stopMonitor = useCallback(() => {
    if (monitorStopRef.current) {
      monitorStopRef.current();
      monitorStopRef.current = null;
    }
    setInputLevel(0);
    setIsVoiceActive(false);
  }, []);

  const releaseMicStream = useCallback(() => {
    opIdRef.current += 1;
    stopMonitor();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    setActiveDeviceLabel('');
    setIsMicSilentWarning(false);
  }, [stopMonitor]);

  const attachMonitor = useCallback(
    (stream: MediaStream) => {
      stopMonitor();
      const monitor = createStreamLevelMonitor(stream, (sample) => {
        const now = Date.now();
        setInputLevel(sample.level);

        if (sample.isVoice) {
          lastVoiceAtRef.current = now;
          setIsVoiceActive(true);
        } else {
          setIsVoiceActive(now - lastVoiceAtRef.current < VOICE_HANGOVER_MS);
        }

        const isActivelyRecording = recorderRef.current?.state === 'recording';
        if (isActivelyRecording) {
          if (sample.level > clipPeakLevelRef.current) {
            clipPeakLevelRef.current = sample.level;
          }
          if (sample.isVoice) {
            clipHadVoiceRef.current = true;
            setHadVoiceInClip(true);
            setIsMicSilentWarning(false);
          } else if (
            !clipHadVoiceRef.current &&
            (sample.isTrackMuted ||
              (sample.isContextRunning && now - startedAtRef.current >= SILENT_WARNING_DELAY_MS))
          ) {
            setIsMicSilentWarning(true);
          }
        }
      });
      monitorStopRef.current = monitor.stop;
    },
    [stopMonitor]
  );

  // React to silentMode changes
  useEffect(() => {
    opIdRef.current += 1;
    if (silentMode) {
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
      recorderRef.current = null;
      chunksRef.current = [];
      releaseMicStream();
      setHadVoiceInClip(false);
      setIsMicSilentWarning(false);
      setStatus('silent');
    } else {
      setStatus((prev) =>
        prev === 'silent' ? (permissionDeniedRef.current ? 'denied' : 'idle') : prev
      );
    }
  }, [silentMode, releaseMicStream]);

  // React to micDeviceId changes: drop old stream so next acquisition uses the new device
  useEffect(() => {
    if (silentMode) return;
    if (streamRef.current && (!recorderRef.current || recorderRef.current.state === 'inactive')) {
      releaseMicStream();
      setStatus((prev) => (prev === 'ready' ? 'idle' : prev));
    }
  }, [micDeviceId, silentMode, releaseMicStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      opIdRef.current += 1;
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
      if (monitorStopRef.current) {
        monitorStopRef.current();
        monitorStopRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.onended = null;
          track.stop();
        });
        streamRef.current = null;
      }
      createdUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
      });
      createdUrlsRef.current = [];
    };
  }, []);

  const ensureStream = useCallback(
    async (opId: number): Promise<MediaStream | null> => {
      if (silentMode) {
        setStatus('silent');
        return null;
      }

      if (
        typeof window === 'undefined' ||
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setStatus('unsupported');
        return null;
      }

      if (permissionDeniedRef.current) {
        setStatus('denied');
        return null;
      }

      const existing = streamRef.current;
      if (existing && existing.getAudioTracks().some((t) => t.readyState === 'live')) {
        if (!monitorStopRef.current) {
          attachMonitor(existing);
        }
        return existing;
      }

      try {
        setStatus('requesting');
        const stream = await acquireMicStream(micDeviceId);

        // If another operation superseded this request while awaiting permission, release immediately
        if (opId !== opIdRef.current || silentMode) {
          stream.getTracks().forEach((t) => t.stop());
          return null;
        }

        const primaryTrack = stream.getAudioTracks()[0];
        setActiveDeviceLabel(primaryTrack?.label?.trim() || 'Micro mặc định');

        if (primaryTrack) {
          primaryTrack.onended = () => {
            if (streamRef.current === stream) {
              stopMonitor();
              streamRef.current = null;
              setActiveDeviceLabel('');
              if (!silentMode) {
                setStatus('idle');
              }
            }
          };
        }

        streamRef.current = stream;
        attachMonitor(stream);
        return stream;
      } catch {
        if (opId !== opIdRef.current) return null;
        releaseMicStream();
        permissionDeniedRef.current = true;
        setStatus('denied');
        return null;
      }
    },
    [silentMode, micDeviceId, attachMonitor, stopMonitor, releaseMicStream]
  );

  const prepareMic = useCallback(async (): Promise<boolean> => {
    const opId = ++opIdRef.current;
    const stream = await ensureStream(opId);
    if (!stream || opId !== opIdRef.current) return false;
    if (!recorderRef.current || recorderRef.current.state === 'inactive') {
      setStatus('ready');
    }
    return true;
  }, [ensureStream]);

  const retryPermission = useCallback(async (): Promise<boolean> => {
    permissionDeniedRef.current = false;
    return prepareMic();
  }, [prepareMic]);

  const startRecording = useCallback(
    async (meta: StartRecordingMeta): Promise<boolean> => {
      const opId = ++opIdRef.current;
      activeMetaRef.current = meta;
      clipHadVoiceRef.current = false;
      clipPeakLevelRef.current = 0;
      setHadVoiceInClip(false);
      setIsMicSilentWarning(false);

      const stream = await ensureStream(opId);
      if (!stream || opId !== opIdRef.current) return false;

      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        }

        const mimeCandidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
        ];
        const mimeType =
          typeof MediaRecorder.isTypeSupported === 'function'
            ? mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type))
            : undefined;

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorderRef.current = recorder;
        startedAtRef.current = Date.now();
        recorder.start(250);
        setStatus('recording');
        return true;
      } catch {
        setStatus('denied');
        return false;
      }
    },
    [ensureStream]
  );

  const stopRecording = useCallback((): Promise<RecordedClip | null> => {
    opIdRef.current += 1;
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      const durationSec = Math.max(
        1,
        Math.round((Date.now() - (startedAtRef.current || Date.now())) / 1000)
      );
      const hadVoice = clipHadVoiceRef.current;
      const peakLevel = clipPeakLevelRef.current;

      setIsMicSilentWarning(false);
      setHadVoiceInClip(false);

      if (!recorder || recorder.state === 'inactive') {
        setStatus((prev) => (prev === 'recording' ? 'ready' : prev));
        resolve(null);
        return;
      }

      const meta = activeMetaRef.current;
      recorder.onstop = () => {
        let clip: RecordedClip | null = null;
        try {
          if (chunksRef.current.length > 0) {
            const mimeType = recorder.mimeType || 'audio/webm';
            const blob = new Blob(chunksRef.current, { type: mimeType });
            if (blob.size > 0) {
              const url = URL.createObjectURL(blob);
              createdUrlsRef.current.push(url);
              clip = {
                id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                label: meta.label,
                phase: meta.phase,
                url,
                mimeType,
                durationSec,
                createdAt: Date.now(),
                hadVoice,
                peakLevel,
              };
            }
          }
        } catch {
          clip = null;
        }

        chunksRef.current = [];
        recorderRef.current = null;
        setStatus(silentMode ? 'silent' : 'ready');
        resolve(clip);
      };

      try {
        if (recorder.state === 'recording' && typeof recorder.requestData === 'function') {
          try {
            recorder.requestData();
          } catch {
            // Ignore flush error
          }
        }
        recorder.stop();
      } catch {
        recorderRef.current = null;
        chunksRef.current = [];
        setStatus(silentMode ? 'silent' : 'ready');
        resolve(null);
      }
    });
  }, [silentMode]);

  const abortRecording = useCallback(() => {
    opIdRef.current += 1;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      try {
        recorder.stop();
      } catch {
        // Ignore
      }
    }
    chunksRef.current = [];
    recorderRef.current = null;
    clipHadVoiceRef.current = false;
    clipPeakLevelRef.current = 0;
    setHadVoiceInClip(false);
    setIsMicSilentWarning(false);
    setStatus((prev) => {
      if (silentMode) return 'silent';
      if (prev === 'recording') return 'ready';
      return prev;
    });
  }, [silentMode]);

  return {
    status,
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
    retryPermission,
  };
}
