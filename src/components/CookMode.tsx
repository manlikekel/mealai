import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { speak, useVoiceCommands, voiceSupported } from "@/lib/voice";
import type { Recipe } from "@/lib/recipes";

/** Finds a cooking time in a step, e.g. "cook for 10-15 minutes" → 15 min. Returns seconds. */
export function stepTimer(step: string): number | null {
  const m = step.match(
    /(\d+(?:\.\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*)?(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/i,
  );
  if (!m) return null;
  const n = Number(m[2] ?? m[1]);
  const unit = (m[3] ?? "").toLowerCase();
  const secs = unit.startsWith("h") ? n * 3600 : unit.startsWith("s") ? n : n * 60;
  return secs > 0 && secs <= 6 * 3600 ? Math.round(secs) : null;
}

const fmt = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
};

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
    navigator.vibrate?.([300, 150, 300]);
  } catch {
    /* audio unavailable */
  }
}

function StepTimer({ seconds, signal }: { seconds: number; signal: { n: number; run: boolean } }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (signal.n > 0) setRunning(signal.run);
  }, [signal]);
  useEffect(() => {
    setLeft(seconds);
    setRunning(false);
  }, [seconds]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          window.clearInterval(id);
          setRunning(false);
          beep();
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div className="mt-8 inline-flex items-center gap-3 rounded-full bg-ink-foreground/10 p-2 pl-5">
      <Timer className="h-5 w-5 text-gold" />
      <span className={`font-display text-3xl tabular-nums ${left === 0 ? "text-gold" : ""}`}>
        {left === 0 ? "Done!" : fmt(left)}
      </span>
      <button
        onClick={() => (left === 0 ? setLeft(seconds) : setRunning((r) => !r))}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-accent-foreground"
        aria-label={running ? "Pause timer" : "Start timer"}
      >
        {left === 0 ? (
          <RotateCcw className="h-5 w-5" />
        ) : running ? (
          <Pause className="h-5 w-5" />
        ) : (
          <Play className="h-5 w-5" />
        )}
      </button>
      {left !== seconds && left !== 0 && (
        <button
          onClick={() => {
            setRunning(false);
            setLeft(seconds);
          }}
          className="mr-1 rounded-full p-2 hover:bg-ink-foreground/10"
          aria-label="Reset timer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Full-screen, one-step-at-a-time cooking view. Keeps the screen awake while open. */
export function CookMode({
  recipe,
  onClose,
  onFinish,
}: {
  recipe: Recipe;
  onClose: () => void;
  onFinish?: () => void;
}) {
  const steps = [
    ...recipe.beforeYouCook.map((t) => ({ t, prep: true })),
    ...recipe.directions.map((t) => ({ t, prep: false })),
  ];
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const step = steps[i];
  const secs = step ? stepTimer(step.t) : null;
  const [voiceOn, setVoiceOn] = useState(false);
  const [timerSignal, setTimerSignal] = useState({ n: 0, run: false });
  const [heard, setHeard] = useState<string | null>(null);
  const canVoice = typeof window !== "undefined" && voiceSupported();

  const voice = useVoiceCommands(voiceOn, (c) => {
    setHeard(c.replace("-", " "));
    window.setTimeout(() => setHeard(null), 1500);
    if (c === "next") setI((x) => Math.min(x + 1, steps.length - 1));
    if (c === "back") setI((x) => Math.max(x - 1, 0));
    if (c === "repeat" && step) speak(step.t);
    if (c === "start-timer") setTimerSignal((s) => ({ n: s.n + 1, run: true }));
    if (c === "stop-timer") setTimerSignal((s) => ({ n: s.n + 1, run: false }));
    if (c === "close") onClose();
  });

  // A voice "start timer" only applies to the step it was said on.
  useEffect(() => setTimerSignal({ n: 0, run: false }), [i]);

  // In hands-free mode, read each step aloud as it comes up.
  useEffect(() => {
    if (voiceOn && step) speak(step.t);
  }, [voiceOn, i]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request("screen")
      .then((l) => (lock = l))
      .catch(() => {});
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lock?.release().catch(() => {});
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, steps.length]);

  if (!step) return null;
  const directionNo = step.prep ? null : i - recipe.beforeYouCook.length + 1;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-ink text-ink-foreground"
      onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touch.current;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        if (start - end > 60) setI((x) => Math.min(x + 1, steps.length - 1));
        if (end - start > 60) setI((x) => Math.max(x - 1, 0));
      }}
    >
      <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <p className="min-w-0 flex-1 truncate font-display text-lg">{recipe.title}</p>
        {step && (
          <button
            onClick={() => speak(step.t)}
            aria-label="Read step aloud"
            className="rounded-full bg-ink-foreground/10 p-2.5"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        )}
        {canVoice && (
          <button
            onClick={() => setVoiceOn((v) => !v)}
            aria-pressed={voiceOn}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-medium transition ${voiceOn ? "bg-gold text-accent-foreground" : "bg-ink-foreground/10"}`}
          >
            {voiceOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            {voiceOn ? (voice.listening ? "Listening" : "Starting…") : "Hands-free"}
          </button>
        )}
        <button
          onClick={onClose}
          aria-label="Exit cook mode"
          className="rounded-full bg-ink-foreground/10 p-2.5"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="h-1 bg-ink-foreground/10">
        <div
          className="h-full bg-gold transition-all duration-500"
          style={{ width: `${((i + 1) / steps.length) * 100}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col justify-center overflow-y-auto px-6 py-10 md:px-16">
        <div className="mx-auto w-full max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
            {step.prep ? "Before you cook" : `Step ${directionNo} of ${recipe.directions.length}`}
          </p>
          <p
            key={i}
            className="mt-5 animate-in fade-in slide-in-from-right-4 font-display text-3xl leading-snug duration-300 md:text-5xl md:leading-tight"
          >
            {step.t}
          </p>
          {secs && <StepTimer key={i} seconds={secs} signal={timerSignal} />}
          {voiceOn && (
            <p className="mt-8 text-sm text-ink-foreground/60">
              {voice.error ??
                (heard
                  ? `Heard: “${heard}”`
                  : "Say “next”, “back”, “repeat”, “start timer” or “stop timer”.")}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <button
          onClick={() => setI((x) => Math.max(x - 1, 0))}
          disabled={i === 0}
          className="flex h-14 items-center gap-1 rounded-full bg-ink-foreground/10 px-5 font-medium disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" /> Back
        </button>
        {i < steps.length - 1 ? (
          <button
            onClick={() => setI((x) => x + 1)}
            className="flex h-14 flex-1 items-center justify-center gap-1 rounded-full bg-gold font-semibold text-accent-foreground"
          >
            Next step <ChevronRight className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={onFinish ?? onClose}
            className="flex h-14 flex-1 items-center justify-center rounded-full bg-gold font-semibold text-accent-foreground"
          >
            Done — enjoy your meal 🍲
          </button>
        )}
      </div>
    </div>
  );
}
