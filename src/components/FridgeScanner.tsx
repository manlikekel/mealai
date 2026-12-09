import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Check, ImagePlus, Loader2, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { scanIngredients } from "@/lib/chef.functions";

/** Shrinks a photo in the browser to a ~1024px JPEG so uploads are quick on mobile data. */
async function shrink(file: File, max = 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Couldn't read that photo"));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function FridgeScanner({
  have,
  onAdd,
}: {
  have: string[];
  onAdd: (items: string[]) => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [found, setFound] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const scanFn = useServerFn(scanIngredients);

  const scan = useMutation({
    mutationFn: async (file: File) => {
      const image = await shrink(file);
      setPreview(image);
      return scanFn({ data: { image } });
    },
    onSuccess: ({ ingredients }) => {
      setFound(ingredients);
      setPicked(new Set(ingredients.filter((i) => !have.includes(i))));
      if (!ingredients.length) toast("No ingredients spotted — try a closer, brighter photo.");
    },
    onError: () =>
      toast.error("Couldn't scan that photo right now. You can still add ingredients by typing."),
  });

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) {
      setFound(null);
      scan.mutate(f);
    }
  };

  const reset = () => {
    setFound(null);
    setPreview(null);
    setPicked(new Set());
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
      />
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={onFile} />

      {!preview ? (
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold/20 text-accent-foreground">
            <Camera className="h-7 w-7" />
          </div>
          <div className="flex-1">
            <p className="font-display text-xl">Snap your fridge</p>
            <p className="text-sm text-muted-foreground">
              Take a photo of your fridge, shelf or market bag and we'll fill in your ingredients.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => camera.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Camera className="h-4 w-4" /> Take photo
            </button>
            <button
              onClick={() => gallery.current?.click()}
              aria-label="Choose a photo"
              className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2.5 text-sm font-medium"
            >
              <ImagePlus className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-[200px_1fr]">
          <div className="relative aspect-[4/3] bg-muted sm:aspect-auto">
            <img
              src={preview}
              alt="Your photo"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {scan.isPending && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/60 text-ink-foreground">
                <Loader2 className="h-7 w-7 animate-spin" />
                <span className="text-sm">Looking for ingredients…</span>
              </div>
            )}
          </div>
          <div className="p-5">
            {found && (
              <>
                <p className="font-display text-xl">
                  {found.length
                    ? `Found ${found.length} ingredient${found.length === 1 ? "" : "s"}`
                    : "Nothing spotted"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Untick anything that's wrong, then add.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {found.map((i) => {
                    const on = picked.has(i);
                    const already = have.includes(i);
                    return (
                      <button
                        key={i}
                        disabled={already}
                        onClick={() =>
                          setPicked((s) => {
                            const n = new Set(s);
                            if (n.has(i)) n.delete(i);
                            else n.add(i);
                            return n;
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition ${already ? "border-border text-muted-foreground" : on ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                      >
                        {(on || already) && <Check className="h-3.5 w-3.5" />} {i}
                        {already && <span className="text-xs">(have)</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {found && picked.size > 0 && (
                <button
                  onClick={() => {
                    onAdd([...picked]);
                    toast.success(
                      `Added ${picked.size} ingredient${picked.size === 1 ? "" : "s"} to your kitchen`,
                    );
                    reset();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  <Check className="h-4 w-4" /> Add {picked.size}
                </button>
              )}
              {!scan.isPending && (
                <button
                  onClick={() => camera.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium"
                >
                  <RotateCcw className="h-4 w-4" /> Another photo
                </button>
              )}
              {!scan.isPending && (
                <button onClick={reset} className="px-2 text-sm text-muted-foreground">
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
