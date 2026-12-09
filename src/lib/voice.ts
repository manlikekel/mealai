import { useEffect, useRef, useState } from "react";

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function recognitionCtor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const voiceSupported = () => recognitionCtor() !== null;

export type VoiceCommand = "next" | "back" | "repeat" | "start-timer" | "stop-timer" | "close";

/** Maps a heard phrase to a cook-mode command. Exported for tests. */
export function parseCommand(phrase: string): VoiceCommand | null {
  const p = phrase.toLowerCase();
  if (/\b(stop|pause|cancel)\s+(the\s+)?timer\b/.test(p)) return "stop-timer";
  if (/\b(start|set|begin)\s+(the\s+)?timer\b|^timer$/.test(p)) return "start-timer";
  if (/\b(next|continue|forward|done with this)\b/.test(p)) return "next";
  if (/\b(back|previous|go back|last step)\b/.test(p)) return "back";
  if (/\b(repeat|again|read( it)?|say (it|that) again)\b/.test(p)) return "repeat";
  if (/\b(exit|close|finish(ed)?|stop cooking)\b/.test(p)) return "close";
  return null;
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

/** Listens continuously while `on`, calling `onCommand` for each recognised command. */
export function useVoiceCommands(on: boolean, onCommand: (c: VoiceCommand) => void) {
  const handler = useRef(onCommand);
  handler.current = onCommand;
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const Ctor = recognitionCtor();
    if (!on || !Ctor) return;
    let alive = true;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = navigator.language || "en-GB";
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res?.isFinal) continue;
        // Ignore what the phone heard while it was reading a step aloud.
        if (window.speechSynthesis?.speaking) continue;
        const cmd = parseCommand(res[0]?.transcript ?? "");
        if (cmd) handler.current(cmd);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Microphone access was blocked. Allow it in your browser settings to use voice.");
        alive = false;
      }
    };
    rec.onend = () => {
      setListening(false);
      if (alive) {
        try {
          rec.start();
          setListening(true);
        } catch {
          /* already restarting */
        }
      }
    };
    try {
      rec.start();
      setListening(true);
      setError(null);
    } catch {
      setError("Couldn't start the microphone.");
    }
    return () => {
      alive = false;
      rec.onend = null;
      rec.abort();
      setListening(false);
      window.speechSynthesis?.cancel();
    };
  }, [on]);

  return { listening, error };
}
