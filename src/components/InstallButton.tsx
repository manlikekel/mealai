import { Download, Share, SquarePlus, X } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useInstall } from "@/lib/pwa";

/** Shows "Install app" when the browser allows it; on iPhone it explains Add to Home Screen. */
export function InstallButton({ variant = "pill" }: { variant?: "pill" | "card" }) {
  const { state, install } = useInstall();
  const [iosHelp, setIosHelp] = useState(false);
  if (state === "installed" || state === "unavailable") return null;

  const onClick = () => (state === "ios" ? setIosHelp(true) : void install());

  return (
    <>
      {variant === "pill" ? (
        <button
          onClick={onClick}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink-foreground/20 px-3 py-1.5 text-sm font-medium text-ink-foreground transition hover:bg-ink-foreground/10"
        >
          <Download className="h-4 w-4" /> Install app
        </button>
      ) : (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-3xl bg-ink p-6 text-ink-foreground sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div className="flex items-center gap-4">
            <img src="/icon-192.png" alt="" className="h-14 w-14 rounded-2xl" />
            <div>
              <p className="font-display text-2xl">Get ChopWell on your phone</p>
              <p className="text-sm text-ink-foreground/70">
                Opens full-screen, works offline in the kitchen, no app store needed.
              </p>
            </div>
          </div>
          <button
            onClick={onClick}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gold px-5 py-2.5 font-semibold text-accent-foreground transition hover:opacity-90"
          >
            <Download className="h-4 w-4" /> Install app
          </button>
        </div>
      )}

      {iosHelp &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 backdrop-blur-sm sm:items-center"
            onClick={() => setIosHelp(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-card p-6 text-foreground shadow-soft pb-[max(1.5rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <p className="font-display text-2xl">Install on iPhone</p>
                <button
                  aria-label="Close"
                  onClick={() => setIosHelp(false)}
                  className="rounded-full p-1 hover:bg-muted"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm">
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                    <Share className="h-4 w-4" />
                  </span>
                  Tap the <strong>Share</strong> button in Safari's toolbar
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
                    <SquarePlus className="h-4 w-4" />
                  </span>
                  Choose <strong>Add to Home Screen</strong>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-display">
                    Ọ
                  </span>
                  Open ChopWell from your home screen
                </li>
              </ol>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
