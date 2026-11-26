import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type TTSStatus = 'idle' | 'speaking' | 'paused';

export interface TTSPlayOptions {
  startIndex?: number;
  loop?: boolean;
  rate?: number;
  voiceURI?: string;
  preferredLang?: 'en-US' | 'en-GB';
}

export function splitIntoSentences(script: string): string[] {
  return script
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

function scoreEnglishVoice(
  voice: SpeechSynthesisVoice,
  preferredLang: 'en-US' | 'en-GB'
): number {
  let score = 0;
  const name = voice.name;
  const lang = voice.lang;

  if (/Google US English/i.test(name)) score += 100;
  else if (/Microsoft.*Natural/i.test(name) || /Microsoft\s+(Aria|Jenny|Guy|Ryan|Sonia|Libby)/i.test(name))
    score += 95;
  else if (/^Samantha$/i.test(name)) score += 90;
  else if (/Google UK English/i.test(name)) score += 85;
  else if (/Enhanced|Premium|Natural/i.test(name)) score += 80;
  else if (/^Daniel$/i.test(name)) score += 75;
  else if (/Google|Karen|Moira|Tessa|Serena|Alex/i.test(name)) score += 55;

  if (lang.toLowerCase() === preferredLang.toLowerCase()) score += 20;
  else if (lang === 'en-US' || lang === 'en-GB') score += 10;

  return score;
}

export function useTTS(preferredLang: 'en-US' | 'en-GB' = 'en-US', preferredVoiceURI = '') {
  const supported = isSynthesisAvailable();
  const [rawVoices, setRawVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [status, setStatus] = useState<TTSStatus>('idle');
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(null);
  const [isVisualFallback, setIsVisualFallback] = useState(false);

  const runIdRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const sentencesRef = useRef<string[]>([]);
  const optionsRef = useRef<Required<TTSPlayOptions>>({
    startIndex: 0,
    loop: false,
    rate: 1.0,
    voiceURI: preferredVoiceURI,
    preferredLang,
  });

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!supported) return;

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis
          .getVoices()
          .filter((v) => v.lang.toLowerCase().startsWith('en'));
        setRawVoices(list);
      } catch {
        setRawVoices([]);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [supported]);

  const voices = useMemo(() => {
    return [...rawVoices].sort(
      (a, b) => scoreEnglishVoice(b, preferredLang) - scoreEnglishVoice(a, preferredLang)
    );
  }, [rawVoices, preferredLang]);

  const activeVoice = useMemo(() => {
    if (voices.length === 0) return null;
    if (preferredVoiceURI) {
      const explicit = voices.find((v) => v.voiceURI === preferredVoiceURI);
      if (explicit) return explicit;
    }
    return voices[0];
  }, [voices, preferredVoiceURI]);

  const stop = useCallback(() => {
    runIdRef.current += 1;
    clearTimers();
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setStatus('idle');
    setActiveSentenceIndex(null);
  }, [clearTimers, supported]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      clearTimers();
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearTimers, supported]);

  const runVisualPacedSentence = useCallback(
    (sentences: string[], idx: number, runId: number, opts: Required<TTSPlayOptions>) => {
      if (runIdRef.current !== runId) return;
      if (idx >= sentences.length) {
        if (opts.loop) {
          timerRef.current = window.setTimeout(() => {
            runVisualPacedSentence(sentences, 0, runId, opts);
          }, 950);
        } else {
          setStatus('idle');
          setActiveSentenceIndex(null);
        }
        return;
      }

      setIsVisualFallback(true);
      setActiveSentenceIndex(idx);
      const wordCount = Math.max(3, sentences[idx].split(/\s+/).length);
      const msPerWord = 60000 / (145 * Math.min(1.25, Math.max(0.75, opts.rate)));
      const durationMs = Math.max(1500, Math.round(wordCount * msPerWord));

      timerRef.current = window.setTimeout(() => {
        runVisualPacedSentence(sentences, idx + 1, runId, opts);
      }, durationMs);
    },
    []
  );

  const speakSentenceAt = useCallback(
    (sentences: string[], idx: number, runId: number, opts: Required<TTSPlayOptions>) => {
      if (runIdRef.current !== runId) return;

      if (idx >= sentences.length) {
        if (opts.loop) {
          timerRef.current = window.setTimeout(() => {
            speakSentenceAt(sentences, 0, runId, opts);
          }, 1000);
        } else {
          setStatus('idle');
          setActiveSentenceIndex(null);
        }
        return;
      }

      if (!supported) {
        runVisualPacedSentence(sentences, idx, runId, opts);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(sentences[idx]);
        utterance.lang = opts.preferredLang;
        utterance.rate = Math.min(1.2, Math.max(0.75, opts.rate));

        const chosen =
          (opts.voiceURI ? voices.find((v) => v.voiceURI === opts.voiceURI) : undefined) ??
          activeVoice;
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        }

        setIsVisualFallback(false);
        setActiveSentenceIndex(idx);

        utterance.onend = () => {
          if (runIdRef.current !== runId) return;
          speakSentenceAt(sentences, idx + 1, runId, opts);
        };

        utterance.onerror = (event) => {
          if (runIdRef.current !== runId) return;
          const errCode = (event as SpeechSynthesisErrorEvent | undefined)?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') {
            return;
          }
          // Fall back silently to visual pacing if OS has no voice engine
          runVisualPacedSentence(sentences, idx, runId, opts);
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        runVisualPacedSentence(sentences, idx, runId, opts);
      }
    },
    [activeVoice, runVisualPacedSentence, supported, voices]
  );

  const speakSentences = useCallback(
    (sentences: string[], options: TTSPlayOptions = {}) => {
      if (sentences.length === 0) return;

      const resolved: Required<TTSPlayOptions> = {
        startIndex: options.startIndex ?? 0,
        loop: options.loop ?? false,
        rate: options.rate ?? 1.0,
        voiceURI: options.voiceURI ?? preferredVoiceURI,
        preferredLang: options.preferredLang ?? preferredLang,
      };

      sentencesRef.current = sentences;
      optionsRef.current = resolved;

      const runId = ++runIdRef.current;
      clearTimers();
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }

      setStatus('speaking');
      speakSentenceAt(sentences, resolved.startIndex, runId, resolved);
    },
    [clearTimers, preferredLang, preferredVoiceURI, speakSentenceAt, supported]
  );

  const updateLiveOptions = useCallback(
    (patch: Pick<TTSPlayOptions, 'loop' | 'rate' | 'voiceURI' | 'preferredLang'>) => {
      const nextOpts: Required<TTSPlayOptions> = {
        ...optionsRef.current,
        ...patch,
      };
      optionsRef.current = nextOpts;

      if (status === 'speaking' && sentencesRef.current.length > 0 && (patch.rate !== undefined || patch.voiceURI !== undefined || patch.preferredLang !== undefined)) {
        const resumeIdx = activeSentenceIndex ?? 0;
        speakSentences(sentencesRef.current, { ...nextOpts, startIndex: resumeIdx });
      }
    },
    [activeSentenceIndex, speakSentences, status]
  );

  const speakPhrase = useCallback(
    (text: string, options: Pick<TTSPlayOptions, 'rate' | 'voiceURI' | 'preferredLang'> = {}) => {
      const runId = ++runIdRef.current;
      clearTimers();
      setActiveSentenceIndex(null);

      if (!supported) {
        setStatus('idle');
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const lang = options.preferredLang ?? preferredLang;
        utterance.lang = lang;
        utterance.rate = Math.min(1.2, Math.max(0.75, options.rate ?? 1.0));

        const chosen =
          (options.voiceURI ? voices.find((v) => v.voiceURI === options.voiceURI) : undefined) ??
          activeVoice;
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        }

        setStatus('speaking');
        utterance.onend = () => {
          if (runIdRef.current === runId) setStatus('idle');
        };
        utterance.onerror = () => {
          if (runIdRef.current === runId) setStatus('idle');
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        setStatus('idle');
      }
    },
    [activeVoice, clearTimers, preferredLang, supported, voices]
  );

  const pause = useCallback(() => {
    if (isVisualFallback) {
      clearTimers();
      setStatus('paused');
      return;
    }
    if (!supported) return;
    try {
      window.speechSynthesis.pause();
      setStatus('paused');
    } catch {
      // Ignore
    }
  }, [clearTimers, isVisualFallback, supported]);

  const resume = useCallback(() => {
    if (isVisualFallback) {
      const runId = ++runIdRef.current;
      setStatus('speaking');
      runVisualPacedSentence(
        sentencesRef.current,
        activeSentenceIndex ?? 0,
        runId,
        optionsRef.current
      );
      return;
    }
    if (!supported) return;
    try {
      window.speechSynthesis.resume();
      setStatus('speaking');
    } catch {
      // Ignore
    }
  }, [activeSentenceIndex, isVisualFallback, runVisualPacedSentence, supported]);

  return {
    supported,
    voices,
    activeVoice,
    status,
    activeSentenceIndex,
    isVisualFallback,
    speakSentences,
    updateLiveOptions,
    speakPhrase,
    pause,
    resume,
    stop,
  };
}
