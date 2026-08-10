import { useEffect, useState } from "react";
import { ExternalLink, Volume2, VolumeX } from "lucide-react";
import { SOUNDS, playAmbient, setAmbientVolume, stopAmbient } from "@/lib/sound";
import { updateSettings, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export function SoundPlayer() {
  const settings = useStore((s) => s.settings);
  const [active, setActive] = useState<string | null>(null);
  const [url, setUrl] = useState(settings.musicUrl);

  useEffect(() => () => stopAmbient(), []);
  useEffect(() => setAmbientVolume(settings.volume), [settings.volume]);

  const toggle = (id: string) => {
    if (active === id) {
      stopAmbient();
      setActive(null);
      return;
    }
    playAmbient(id, settings.volume);
    setActive(id);
  };

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <p className="label-xs">Sounds</p>
        <button
          onClick={() => updateSettings({ soundsEnabled: !settings.soundsEnabled })}
          className="text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Toggle alert sounds"
        >
          {settings.soundsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {SOUNDS.map((s) => (
          <button
            key={s.id}
            onClick={() => toggle(s.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs transition-colors",
              active === s.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <span className="label-xs">Volume</span>
        <Slider
          value={[Math.round(settings.volume * 100)]}
          max={100}
          step={1}
          className="mt-3"
          onValueChange={([v]) => updateSettings({ volume: (v ?? 0) / 100 })}
        />
      </div>

      <div className="mt-5">
        <span className="label-xs">External music</span>
        <div className="mt-2 flex gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => updateSettings({ musicUrl: url })}
            placeholder="Paste a YouTube / Spotify link"
          />
          <Button
            variant="secondary"
            className="shrink-0 gap-2"
            disabled={!url.trim()}
            onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
          >
            <ExternalLink className="h-4 w-4" /> Open
          </Button>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Opens in a new tab — no embedded player, no account required.
        </p>
      </div>
    </section>
  );
}
