import { useCallback, useEffect, useRef, useState } from 'react';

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
}

export interface StartRecordingMeta {
  label: string;
  phase: 'reflex' | 'squeezer';
}

export function useRecorder(silentMode: boolean) {
  const [status, setStatus] = useState<RecorderStatus>(silentMode ? 'silent' : 'idle');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number>(0);
  const activeMetaRef = useRef<StartRecordingMeta>({
    label: 'Bản thu âm',
    phase: 'squeezer',
  });
  const permissionDeniedRef = useRef(false);
  const createdUrlsRef = useRef<string[]>([]);

  const releaseMicStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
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
      setStatus('silent');
    } else {
      setStatus((prev) => (prev === 'silent' ? (permissionDeniedRef.current ? 'denied' : 'idle') : prev));
    }
  }, [silentMode, releaseMicStream]);

  useEffect(() => {
    return () => {
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        }
      } catch {
        // Ignore
      }
      releaseMicStream();
      createdUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
      });
      createdUrlsRef.current = [];
    };
  }, [releaseMicStream]);

  const ensureStream = useCallback(async (): Promise<MediaStream | null> => {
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
      return existing;
    }

    try {
      setStatus('requesting');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      return stream;
    } catch {
      releaseMicStream();
      permissionDeniedRef.current = true;
      setStatus('denied');
      return null;
    }
  }, [silentMode, releaseMicStream]);

  const retryPermission = useCallback(async (): Promise<boolean> => {
    permissionDeniedRef.current = false;
    const stream = await ensureStream();
    if (stream) {
      setStatus('ready');
      return true;
    }
    return false;
  }, [ensureStream]);

  const startRecording = useCallback(
    async (meta: StartRecordingMeta): Promise<boolean> => {
      activeMetaRef.current = meta;
      const stream = await ensureStream();
      if (!stream) return false;

      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        }

        const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) =>
          MediaRecorder.isTypeSupported(type)
        );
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
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      const durationSec = Math.max(
        1,
        Math.round((Date.now() - (startedAtRef.current || Date.now())) / 1000)
      );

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
    setStatus((prev) => {
      if (silentMode) return 'silent';
      if (prev === 'recording') return 'ready';
      return prev;
    });
  }, [silentMode]);

  return {
    status,
    startRecording,
    stopRecording,
    abortRecording,
    releaseMicStream,
    retryPermission,
  };
}
