import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  MicOff,
  RefreshCw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useAppStore } from '../hooks/useAppStore';
import {
  acquireMicStream,
  AudioInputDevice,
  createStreamLevelMonitor,
  listAudioInputDevices,
} from '../utils/audioMonitor';

interface MicCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceLevelBars: React.FC<{
  level: number;
  isVoiceActive: boolean;
  barCount?: number;
}> = ({ level, isVoiceActive, barCount = 9 }) => {
  return (
    <div
      className="flex h-7 items-end justify-center gap-1"
      aria-label={`Mức âm lượng micro ${level}%`}
    >
      {Array.from({ length: barCount }).map((_, idx) => {
        const threshold = ((idx + 1) / barCount) * 88;
        const active = level >= threshold * 0.45;
        const heightPct = active
          ? Math.min(100, Math.max(24, Math.round((level * (0.65 + (idx % 3) * 0.18)))))
          : 18;
        return (
          <span
            key={idx}
            className={`w-1.5 rounded-full transition-all duration-75 ${
              active
                ? isVoiceActive
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : 'bg-teal-500 dark:bg-teal-400'
                : 'bg-slate-200 dark:bg-slate-700'
            }`}
            style={{ height: `${heightPct}%` }}
          />
        );
      })}
    </div>
  );
};

type ProbeState = 'idle' | 'loading' | 'ready' | 'denied' | 'insecure' | 'unsupported';

export const MicCheckModal: React.FC<MicCheckModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSettings, micVerified, setMicVerified } = useAppStore();

  const [probeState, setProbeState] = useState<ProbeState>('idle');
  const [errorReason, setErrorReason] = useState<string>('');
  const [devices, setDevices] = useState<AudioInputDevice[]>([]);
  const [activeTrackLabel, setActiveTrackLabel] = useState<string>('');
  const [inputLevel, setInputLevel] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [hadVoiceInModal, setHadVoiceInModal] = useState(false);
  const [showSilentHelp, setShowSilentHelp] = useState(false);
  const [isTrackMuted, setIsTrackMuted] = useState(false);

  // 3-second test recording state
  const [isTestRecording, setIsTestRecording] = useState(false);
  const [testCountdown, setTestCountdown] = useState(3);
  const [testClipUrl, setTestClipUrl] = useState<string | null>(null);
  const [testClipHadVoice, setTestClipHadVoice] = useState<boolean>(false);

  const streamRef = useRef<MediaStream | null>(null);
  const monitorStopRef = useRef<(() => void) | null>(null);
  const testRecorderRef = useRef<MediaRecorder | null>(null);
  const testChunksRef = useRef<BlobPart[]>([]);
  const testTimerRef = useRef<number | null>(null);
  const testVoiceRef = useRef(false);
  const testUrlRef = useRef<string | null>(null);
  const silenceStartRef = useRef<number>(Date.now());
  const lastVoiceRef = useRef<number>(0);

  const cleanupTestRecorder = useCallback(() => {
    if (testTimerRef.current !== null) {
      window.clearInterval(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (testRecorderRef.current && testRecorderRef.current.state !== 'inactive') {
      testRecorderRef.current.onstop = null;
      try {
        testRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    testRecorderRef.current = null;
    testChunksRef.current = [];
    setIsTestRecording(false);
  }, []);

  const cleanupStreamAndMonitor = useCallback(() => {
    cleanupTestRecorder();
    if (monitorStopRef.current) {
      monitorStopRef.current();
      monitorStopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setInputLevel(0);
    setIsVoiceActive(false);
    setActiveTrackLabel('');
  }, [cleanupTestRecorder]);

  const refreshDevices = useCallback(async () => {
    const list = await listAudioInputDevices();
    setDevices(list);
  }, []);

  const startProbe = useCallback(async () => {
    cleanupStreamAndMonitor();

    if (settings.silentMode) {
      setProbeState('idle');
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setProbeState('insecure');
      return;
    }

    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setProbeState('unsupported');
      return;
    }

    setProbeState('loading');
    setErrorReason('');
    setShowSilentHelp(false);
    setHadVoiceInModal(false);
    silenceStartRef.current = Date.now();

    try {
      const stream = await acquireMicStream(settings.micDeviceId);
      streamRef.current = stream;
      const track = stream.getAudioTracks()[0];
      setActiveTrackLabel(track?.label?.trim() || 'Micro mặc định');
      setProbeState('ready');
      await refreshDevices();

      const monitor = createStreamLevelMonitor(stream, (sample) => {
        const now = Date.now();
        setInputLevel(sample.level);
        setIsTrackMuted(sample.isTrackMuted);

        if (sample.isVoice) {
          lastVoiceRef.current = now;
          silenceStartRef.current = now;
          setIsVoiceActive(true);
          setHadVoiceInModal(true);
          setShowSilentHelp(false);
          setMicVerified(true);
          if (testRecorderRef.current?.state === 'recording') {
            testVoiceRef.current = true;
          }
        } else {
          setIsVoiceActive(now - lastVoiceRef.current < 400);
          if (
            sample.isTrackMuted ||
            (sample.isContextRunning && now - silenceStartRef.current >= 3500)
          ) {
            setShowSilentHelp(true);
          }
        }
      });
      monitorStopRef.current = monitor.stop;
    } catch (err) {
      cleanupStreamAndMonitor();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorReason('Trình duyệt hoặc hệ điều hành đang chặn quyền truy cập Micro.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setErrorReason('Không tìm thấy thiết bị Micro nào đang kết nối.');
      } else {
        setErrorReason('Không thể mở thiết bị Micro đã chọn. Hãy thử chọn thiết bị khác.');
      }
      setProbeState('denied');
    }
  }, [
    cleanupStreamAndMonitor,
    refreshDevices,
    setMicVerified,
    settings.micDeviceId,
    settings.silentMode,
  ]);

  useEffect(() => {
    if (!isOpen) {
      cleanupStreamAndMonitor();
      return;
    }

    void startProbe();

    const handleDeviceChange = () => {
      void refreshDevices();
    };

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    }

    return () => {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      }
      cleanupStreamAndMonitor();
    };
  }, [isOpen, startProbe, refreshDevices, cleanupStreamAndMonitor]);

  // Revoke previous test clip URL on change or unmount
  useEffect(() => {
    return () => {
      if (testUrlRef.current) {
        URL.revokeObjectURL(testUrlRef.current);
        testUrlRef.current = null;
      }
    };
  }, []);

  const handleStartTestRecording = () => {
    const stream = streamRef.current;
    if (!stream || isTestRecording) return;

    cleanupTestRecorder();
    if (testUrlRef.current) {
      URL.revokeObjectURL(testUrlRef.current);
      testUrlRef.current = null;
      setTestClipUrl(null);
    }

    try {
      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? mimeCandidates.find((t) => MediaRecorder.isTypeSupported(t))
          : undefined;
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      testChunksRef.current = [];
      testVoiceRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          testChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (testTimerRef.current !== null) {
          window.clearInterval(testTimerRef.current);
          testTimerRef.current = null;
        }
        setIsTestRecording(false);
        const blob = new Blob(testChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        testChunksRef.current = [];
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          testUrlRef.current = url;
          setTestClipUrl(url);
          setTestClipHadVoice(testVoiceRef.current);
          if (testVoiceRef.current) {
            setMicVerified(true);
          }
        }
      };

      testRecorderRef.current = recorder;
      recorder.start(200);
      setIsTestRecording(true);
      setTestCountdown(3);

      let left = 3;
      testTimerRef.current = window.setInterval(() => {
        left -= 1;
        if (left <= 0) {
          if (testTimerRef.current !== null) {
            window.clearInterval(testTimerRef.current);
            testTimerRef.current = null;
          }
          if (testRecorderRef.current && testRecorderRef.current.state === 'recording') {
            try {
              testRecorderRef.current.requestData();
            } catch {
              // Ignore
            }
            testRecorderRef.current.stop();
          }
        } else {
          setTestCountdown(left);
        }
      }, 1000);
    } catch {
      setIsTestRecording(false);
    }
  };

  const handleStopTestEarly = () => {
    if (testTimerRef.current !== null) {
      window.clearInterval(testTimerRef.current);
      testTimerRef.current = null;
    }
    if (testRecorderRef.current && testRecorderRef.current.state === 'recording') {
      try {
        testRecorderRef.current.requestData();
      } catch {
        // Ignore
      }
      testRecorderRef.current.stop();
    }
  };

  if (!isOpen) return null;

  const isVoiceConfirmed = hadVoiceInModal || micVerified;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-check-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="mic-check-title"
                className="text-base font-bold text-slate-900 dark:text-white sm:text-lg"
              >
                Kiểm tra Micro &amp; Thu thử
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đảm bảo trình duyệt nhận đúng giọng nói trước khi bấm giờ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kiểm tra Micro"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Silent Mode Notice */}
          {settings.silentMode ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/50">
              <div className="flex items-start gap-2.5">
                <MicOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Đang bật Chế độ yên tĩnh (Không dùng Mic)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    Khi ở chế độ này, app sẽ không xin quyền Micro và không ghi âm các lượt nói.
                  </p>
                  <button
                    type="button"
                    onClick={() => updateSettings({ silentMode: false })}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>Bật lại Micro &amp; Kiểm tra ngay</span>
                  </button>
                </div>
              </div>
            </div>
          ) : probeState === 'insecure' ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                  <p className="text-sm font-bold">Cần mở bằng HTTPS để dùng Micro trên điện thoại</p>
                  <p className="mt-1">
                    Trình duyệt điện thoại chặn quyền Micro khi truy cập địa chỉ Wi-Fi qua <code>http://</code> thông thường vì lý do bảo mật, và yêu cầu kết nối <code>https://</code>.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={
                    typeof window !== 'undefined'
                      ? `https://${window.location.hostname}:5174${window.location.pathname}${window.location.search}`
                      : '#'
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Mic className="h-3.5 w-3.5 shrink-0" />
                  <span>Mở bản HTTPS (:5174) để dùng Micro trên điện thoại</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ silentMode: true });
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <MicOff className="h-3.5 w-3.5" />
                  <span>Dùng Chế độ yên tĩnh</span>
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                Lần đầu mở chứng chỉ dev nội bộ: Safari chọn <strong>Show Details → visit this website</strong>; Chrome chọn <strong>Advanced → Proceed</strong>.
              </p>
            </div>
          ) : probeState === 'unsupported' ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              Trình duyệt hiện tại không hỗ trợ ghi âm (`MediaRecorder` / `getUserMedia`). Bạn vẫn có thể luyện tập bình thường ở Chế độ yên tĩnh.
            </div>
          ) : probeState === 'denied' ? (
            <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div className="text-xs leading-relaxed text-rose-900 dark:text-rose-200">
                  <p className="text-sm font-bold">Chưa mở được Micro</p>
                  <p className="mt-1">{errorReason}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    <li>
                      Nhấn biểu tượng <strong>ổ khóa / micro</strong> trên thanh địa chỉ trình duyệt và chọn <strong>Cho phép (Allow)</strong>.
                    </li>
                    <li>
                      Trên macOS: vào <strong>System Settings → Privacy &amp; Security → Microphone</strong> và bật quyền cho trình duyệt đang dùng.
                    </li>
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void startProbe()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Thử cấp quyền lại</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ silentMode: true });
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <MicOff className="h-3.5 w-3.5" />
                  <span>Dùng Chế độ yên tĩnh</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Device Picker */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="mic-device-select"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Chọn thiết bị đầu vào (Microphone)
                  </label>
                  <button
                    type="button"
                    onClick={() => void refreshDevices()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 dark:text-teal-400"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Làm mới</span>
                  </button>
                </div>
                <select
                  id="mic-device-select"
                  value={settings.micDeviceId}
                  onChange={(e) => updateSettings({ micDeviceId: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Mặc định của hệ thống (System Default)</option>
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
                {activeTrackLabel && (
                  <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    Đang dùng: <strong className="text-slate-700 dark:text-slate-300">{activeTrackLabel}</strong>
                  </p>
                )}
              </div>

              {/* Live Voice Recognition Box */}
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 dark:border-slate-800 dark:bg-slate-950/70">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nói thử câu này để kiểm tra độ nhạy Micro:
                </p>
                <p className="mt-1.5 text-[18px] font-semibold leading-snug text-slate-900 dark:text-white">
                  “Hello! Testing one, two, three — my microphone is ready to go.”
                </p>

                <div className="mt-4 flex flex-col items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900">
                  <VoiceLevelBars level={inputLevel} isVoiceActive={isVoiceActive} barCount={12} />

                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {probeState === 'loading' ? (
                      <span className="text-slate-500 dark:text-slate-400">
                        Đang kết nối Micro...
                      </span>
                    ) : isVoiceConfirmed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Đã nhận diện giọng nói rõ ràng!</span>
                      </span>
                    ) : (
                      <span className="text-teal-700 dark:text-teal-300">
                        Hãy nói to 1–2 giây để thanh sóng nhảy màu xanh...
                      </span>
                    )}
                  </div>
                </div>

                {/* Silent Troubleshooting Box */}
                {(showSilentHelp || isTrackMuted) && !hadVoiceInModal && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                    <p className="font-bold">
                      {isTrackMuted
                        ? '⚠️ Luồng Micro đang bị tắt tiếng (Muted).'
                        : '⚠️ Chưa thấy tín hiệu giọng nói từ thiết bị này.'}
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px]">
                      <li>Thử chọn một thiết bị Micro khác ở ô phía trên (tránh Virtual Mic / màn hình rời).</li>
                      <li>Kiểm tra nút Mute trên tai nghe hoặc âm lượng Input trong Sound Settings của máy.</li>
                      <li>Trên macOS: kiểm tra System Settings → Privacy &amp; Security → Microphone.</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* 3-Second Record & Playback Verification */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Kiểm tra thu âm &amp; phát lại (3 giây)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Xác nhận file WebM thực sự thu được tiếng của bạn
                    </p>
                  </div>

                  {isTestRecording ? (
                    <button
                      type="button"
                      onClick={handleStopTestEarly}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Đang thu ({testCountdown}s)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={probeState !== 'ready'}
                      onClick={handleStartTestRecording}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Thu thử 3 giây &amp; Phát lại</span>
                    </button>
                  )}
                </div>

                {testClipUrl && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p
                      className={`text-xs font-semibold ${
                        testClipHadVoice
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {testClipHadVoice
                        ? '✓ Bản thu thử có giọng nói — hãy nghe lại để kiểm tra độ rõ:'
                        : '⚠️ Không phát hiện tiếng nói trong 3 giây thu thử vừa rồi:'}
                    </p>
                    <audio controls autoPlay src={testClipUrl} className="h-9 w-full" />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          {!settings.silentMode ? (
            <button
              type="button"
              onClick={() => {
                updateSettings({ silentMode: true });
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <MicOff className="h-3.5 w-3.5" />
              <span>Chuyển sang Chế độ yên tĩnh (Không Mic)</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            <span>Xong — Sẵn sàng luyện nói</span>
          </button>
        </div>
      </div>
    </div>
  );
};
