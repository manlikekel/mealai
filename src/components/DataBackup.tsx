import { Download, ShieldCheck, Upload } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

const PREFIX = "obe.";

/** Everything lives on this device. These buttons move it to another phone via a small file. */
export function DataBackup() {
  const input = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const data: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) {
        try {
          data[k] = JSON.parse(localStorage.getItem(k) ?? "null");
        } catch {
          /* skip unreadable entry */
        }
      }
    }
    const blob = new Blob(
      [
        JSON.stringify(
          { app: "chopwell", version: 1, exportedAt: new Date().toISOString(), data },
          null,
          2,
        ),
      ],
      {
        type: "application/json",
      },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chopwell-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Backup saved — open it on your other phone to restore");
  };

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        app?: string;
        data?: Record<string, unknown>;
      };
      if ((parsed.app !== "chopwell" && parsed.app !== "obe") || !parsed.data)
        throw new Error("bad");
      let n = 0;
      for (const [k, v] of Object.entries(parsed.data)) {
        if (!k.startsWith(PREFIX) || !Array.isArray(v)) continue;
        localStorage.setItem(k, JSON.stringify(v.filter((x) => typeof x === "string")));
        n++;
      }
      toast.success(`Restored ${n} lists from your backup`);
      window.setTimeout(() => window.location.reload(), 700);
    } catch {
      toast.error("That file isn't a ChopWell backup.");
    }
  };

  return (
    <section className="mt-16 rounded-3xl border border-border bg-card p-6">
      <p className="flex items-center gap-2 font-display text-xl">
        <ShieldCheck className="h-5 w-5 text-primary" /> Your data stays on this phone
      </p>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        No account, no sign-in. Your kitchen, saved recipes, shopping list, meal plan and diet
        choices are stored only on this device. To move to a new phone, save a backup here and open
        it there.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={exportData}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Download className="h-4 w-4" /> Save backup
        </button>
        <button
          onClick={() => input.current?.click()}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium"
        >
          <Upload className="h-4 w-4" /> Restore backup
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void importData(f);
          }}
        />
      </div>
    </section>
  );
}
