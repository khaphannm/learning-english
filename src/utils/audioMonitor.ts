export interface AudioInputDevice {
  deviceId: string;
  label: string;
}

export interface AudioLevelSample {
  level: number;
  rms: number;
  isVoice: boolean;
  isTrackMuted: boolean;
  isContextRunning: boolean;
}

export const VOICE_RMS_THRESHOLD = 0.014;

let monitorAudioCtx: AudioContext | null = null;
let gestureListenerAttached = false;

function getMonitorAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!monitorAudioCtx) {
      monitorAudioCtx = new AudioCtx();
    }

    if (monitorAudioCtx.state === 'suspended') {
      void monitorAudioCtx.resume().catch(() => {});
      if (!gestureListenerAttached) {
        gestureListenerAttached = true;
        const resumeOnGesture = () => {
          if (monitorAudioCtx && monitorAudioCtx.state === 'suspended') {
            void monitorAudioCtx.resume().catch(() => {});
          }
          if (!monitorAudioCtx || monitorAudioCtx.state === 'running') {
            window.removeEventListener('pointerdown', resumeOnGesture);
            window.removeEventListener('keydown', resumeOnGesture);
            gestureListenerAttached = false;
          }
        };
        window.addEventListener('pointerdown', resumeOnGesture, { passive: true });
        window.addEventListener('keydown', resumeOnGesture, { passive: true });
      }
    }

    return monitorAudioCtx;
  } catch {
    return null;
  }
}

export async function listAudioInputDevices(): Promise<AudioInputDevice[]> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.enumerateDevices !== 'function'
  ) {
    return [];
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices.filter((d) => d.kind === 'audioinput');
    return audioInputs.map((d, idx) => ({
      deviceId: d.deviceId,
      label:
        d.label?.trim() ||
        (d.deviceId === 'default' ? 'Micro mặc định' : `Micro #${idx + 1}`),
    }));
  } catch {
    return [];
  }
}

export async function acquireMicStream(preferredDeviceId?: string): Promise<MediaStream> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    throw new Error('UNSUPPORTED');
  }

  const baseConstraints: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };

  let stream: MediaStream;

  if (preferredDeviceId && preferredDeviceId.trim().length > 0) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...baseConstraints,
          deviceId: { exact: preferredDeviceId },
        },
      });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'OverconstrainedError' || name === 'NotFoundError') {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: baseConstraints });
        } catch (fallbackErr) {
          const fallbackName = fallbackErr instanceof DOMException ? fallbackErr.name : '';
          if (fallbackName === 'OverconstrainedError') {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          } else {
            throw fallbackErr;
          }
        }
      } else {
        throw err;
      }
    }
  } else {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: baseConstraints });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'OverconstrainedError') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw err;
      }
    }
  }

  stream.getAudioTracks().forEach((track) => {
    track.enabled = true;
  });

  return stream;
}

export function createStreamLevelMonitor(
  stream: MediaStream,
  onSample: (sample: AudioLevelSample) => void
): { stop: () => void } {
  const ctx = getMonitorAudioContext();
  if (!ctx) {
    const fallbackTimer = window.setInterval(() => {
      const track = stream.getAudioTracks()[0];
      const isTrackMuted =
        !track || track.readyState !== 'live' || !track.enabled || Boolean(track.muted);
      onSample({
        level: 0,
        rms: 0,
        isVoice: false,
        isTrackMuted,
        isContextRunning: false,
      });
    }, 150);
    return {
      stop: () => window.clearInterval(fallbackTimer),
    };
  }

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  let source: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;

  try {
    source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.45;
    // Connect only to analyser (never ctx.destination) to prevent speaker echo
    source.connect(analyser);
  } catch {
    return { stop: () => {} };
  }

  const buffer = new Uint8Array(analyser.fftSize);

  const timer = window.setInterval(() => {
    if (!analyser) return;

    const track = stream.getAudioTracks()[0];
    const isTrackMuted =
      !track || track.readyState !== 'live' || !track.enabled || Boolean(track.muted);

    analyser.getByteTimeDomainData(buffer);
    let sumSq = 0;
    for (let i = 0; i < buffer.length; i += 1) {
      const v = (buffer[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / buffer.length);

    const level =
      rms < 0.004 || isTrackMuted
        ? 0
        : Math.min(100, Math.round(Math.pow(Math.min(1, rms * 4.5), 0.65) * 100));

    const isVoice = !isTrackMuted && rms >= VOICE_RMS_THRESHOLD;

    onSample({
      level,
      rms,
      isVoice,
      isTrackMuted,
      isContextRunning: ctx.state === 'running',
    });
  }, 60);

  return {
    stop: () => {
      window.clearInterval(timer);
      try {
        source?.disconnect();
      } catch {
        // Ignore
      }
      try {
        analyser?.disconnect();
      } catch {
        // Ignore
      }
    },
  };
}
