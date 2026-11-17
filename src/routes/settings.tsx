import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ACCENTS, exportData, importData, resetData, setName, updateSettings, useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { playAlert } from "@/lib/sound";
import { notifyPermission, playUrgency, requestNotifyPermission, speak } from "@/lib/notify";
import { isLocalMode, leaveLocalMode, setLocalMode } from "@/lib/local-mode";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { BACKGROUNDS } from "@/lib/backgrounds";
import { useLang, useT } from "@/lib/i18n";
import { getUserAiKey, setUserAiKey } from "@/lib/user-ai-key";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — TIME TURN" },
      { name: "description", content: "Tune timer durations, sounds, theme, accent colour and export or import your data." },
      { property: "og:title", content: "Settings — TIME TURN" },
      { property: "og:description", content: "Timer, sounds, appearance, clock, notifications and local data controls." },
    ],
  }),
  component: SettingsPage,
});

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-3 last:border-0">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5">
      <p className="label-xs">{title}</p>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function SettingsPage() {
  const state = useStore((s) => s);
  const settings = state.settings;
  const timer = useTimer();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setNameValue] = useState(state.userName ?? "");
  const t = useT();
  const lang = useLang();
  const { session } = useAuth();
  const [local, setLocal] = useState(false);
  useEffect(() => setLocal(isLocalMode()), []);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Everything is stored locally in your browser.</p>
      </header>

      <Section title="Profile">
        <Row label="Your name">
          <div className="flex gap-2">
            <Input value={name} onChange={(e) => setNameValue(e.target.value)} className="w-44" />
            <Button
              variant="secondary"
              onClick={() => {
                if (name.trim()) {
                  setName(name.trim());
                  toast.success("Name updated");
                }
              }}
            >
              Save
            </Button>
          </div>
        </Row>
      </Section>

      <Section title={t("accountSection")}>
        <Row label={t("whereData")} hint={local ? t("freeModeBody") : t("accountSynced")}>
          <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            {local ? t("modeLocal") : t("modeAccount")}
          </span>
        </Row>
        <Row
          label={local ? t("useAccount") : t("useThisDevice")}
          hint={local ? "" : t("localHint")}
        >
          <Button
            variant="secondary"
            onClick={() => {
              if (local) {
                leaveLocalMode();
                return;
              }
              setLocalMode(true);
              window.location.reload();
            }}
          >
            {local ? t("useAccount") : t("useThisDevice")}
          </Button>
        </Row>
        {!local && session && (
          <Row label={t("signOut")}>
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await supabase.auth.signOut();
                } catch {
                  /* backend unreachable — still leave the account */
                }
                window.location.reload();
              }}
            >
              {t("signOut")}
            </Button>
          </Row>
        )}
      </Section>

      <Section title={lang === "pt" ? "IA (sua chave do ChatGPT)" : "AI (your ChatGPT key)"}>
        <AiKeyRow pt={lang === "pt"} />
      </Section>

      <Section title="Timer">
        <Row label="Focus duration" hint="minutes">
          <Input
            type="number"
            min={1}
            value={state.timer.focusMin}
            onChange={(e) => timer.configure({ focusMin: Math.max(1, Number(e.target.value) || 1) })}
            className="w-24"
          />
        </Row>
        <Row label="Break duration" hint="minutes">
          <Input
            type="number"
            min={1}
            value={state.timer.breakMin}
            onChange={(e) => timer.configure({ breakMin: Math.max(1, Number(e.target.value) || 1) })}
            className="w-24"
          />
        </Row>
        <Row label="Auto-start break">
          <Switch checked={settings.autoStartBreak} onCheckedChange={(v) => updateSettings({ autoStartBreak: v })} />
        </Row>
        <Row label="Auto-start next session">
          <Switch checked={settings.autoStartNext} onCheckedChange={(v) => updateSettings({ autoStartNext: v })} />
        </Row>
      </Section>

      <Section title="Sounds">
        <Row label="Enable sounds">
          <Switch checked={settings.soundsEnabled} onCheckedChange={(v) => updateSettings({ soundsEnabled: v })} />
        </Row>
        <Row label="Alert sound">
          <div className="flex gap-2">
            {(["chime", "beep", "bell"] as const).map((a) => (
              <button
                key={a}
                onClick={() => {
                  updateSettings({ alertSound: a });
                  playAlert(a, settings.volume);
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs capitalize transition-colors",
                  settings.alertSound === a ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                {a}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Volume">
          <Slider
            value={[Math.round(settings.volume * 100)]}
            max={100}
            step={1}
            className="w-40"
            onValueChange={([v]) => updateSettings({ volume: (v ?? 0) / 100 })}
          />
        </Row>
      </Section>

      <Section title="Appearance">
        <Row label="Theme">
          <div className="flex gap-2">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                onClick={() => updateSettings({ theme: t })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs capitalize transition-colors",
                  settings.theme === t ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                {t} mode
              </button>
            ))}
          </div>
        </Row>
        <Row label="Accent color">
          <div className="flex gap-2">
            {ACCENTS.map((a) => {
              const [h, c] = a.value.split(" ");
              return (
                <button
                  key={a.id}
                  aria-label={a.label}
                  onClick={() => updateSettings({ accent: a.id })}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    settings.accent === a.id ? "border-foreground" : "border-transparent",
                  )}
                  style={{ backgroundColor: `oklch(0.79 ${c} ${h})` }}
                />
              );
            })}
          </div>
        </Row>
        <Row label={t("background")} hint={t("backgroundHint")}>
          <div className="flex flex-wrap justify-end gap-2">
            {BACKGROUNDS.map((b) => (
              <button
                key={b.id}
                onClick={() => updateSettings({ background: b.id })}
                title={b.label[lang]}
                className={cn(
                  "h-10 w-16 overflow-hidden rounded-md border-2 bg-surface transition-transform hover:scale-105",
                  settings.background === b.id ? "border-primary" : "border-border",
                )}
              >
                {b.src ? (
                  <img src={b.src} alt={b.label[lang]} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center text-[10px] text-muted-foreground">
                    {b.label[lang]}
                  </span>
                )}
              </button>
            ))}
          </div>
        </Row>
        <Row label={t("language")}>
          <div className="flex gap-2">
            {(["en", "pt"] as const).map((l) => (
              <button
                key={l}
                onClick={() => updateSettings({ language: l })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs uppercase transition-colors",
                  settings.language === l ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                {l === "en" ? "English" : "Português"}
              </button>
            ))}
          </div>
        </Row>
      </Section>

      <Section title="Clock">
        <Row label="12-hour clock">
          <Switch checked={settings.hour12} onCheckedChange={(v) => updateSettings({ hour12: v })} />
        </Row>
        <Row label="Show date">
          <Switch checked={settings.showDate} onCheckedChange={(v) => updateSettings({ showDate: v })} />
        </Row>
      </Section>

      <Section title="Notifications">
        <Row label="Timer finished" hint="Plays the alert sound">
          <Switch checked={settings.notifyTimer} onCheckedChange={(v) => updateSettings({ notifyTimer: v })} />
        </Row>
        <Row label="Break finished">
          <Switch checked={settings.notifyBreak} onCheckedChange={(v) => updateSettings({ notifyBreak: v })} />
        </Row>
        <Row label="Deadline approaching" hint="Highlights the deadline bar on Focus">
          <Switch checked={settings.notifyDeadline} onCheckedChange={(v) => updateSettings({ notifyDeadline: v })} />
        </Row>
        <NotifyExtras />
      </Section>

      <Section title="Data">
        <Row label="Export data" hint="Download everything as JSON">
          <Button
            variant="secondary"
            onClick={() => {
              const blob = new Blob([exportData()], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `time-turn-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            Export
          </Button>
        </Row>
        <Row label="Import data" hint="Restore from a JSON backup">
          <>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  importData(await file.text());
                  toast.success("Data imported");
                } catch {
                  toast.error("Invalid backup file");
                }
                e.target.value = "";
              }}
            />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              Import
            </Button>
          </>
        </Row>
        <Row label="Reset data" hint="Deletes tasks, notes, habits and sessions">
          <Button
            variant="destructive"
            onClick={() => {
              if (confirm("Delete all TIME TURN data on this device?")) {
                resetData();
                toast.success("All data reset");
              }
            }}
          >
            Reset
          </Button>
        </Row>
      </Section>
    </div>
  );
}

function NotifyExtras() {
  const settings = useStore((s) => s.settings);
  const pt = settings.language === "pt";
  const [perm, setPerm] = useState(() => (typeof window === "undefined" ? "default" : notifyPermission()));
  const L = (en: string, p: string) => (pt ? p : en);
  return (
    <>
      <Row
        label={L("Device notifications", "Notificações no aparelho")}
        hint={L("Show alerts even when the tab is in the background", "Mostra avisos mesmo com a aba em segundo plano")}
      >
        {perm === "granted" ? (
          <span className="text-xs text-primary">{L("Allowed", "Permitido")}</span>
        ) : perm === "unsupported" ? (
          <span className="text-xs text-muted-foreground">{L("Not supported", "Não suportado")}</span>
        ) : (
          <Button size="sm" variant="secondary" onClick={async () => setPerm(await requestNotifyPermission())}>
            {perm === "denied" ? L("Blocked in browser", "Bloqueado no navegador") : L("Allow", "Permitir")}
          </Button>
        )}
      </Row>
      <PushRow L={L} />
      <Row
        label={L("Reminders", "Lembretes")}
        hint={L(
          "Routine start, appointments 10 min before, task deadlines. Sound changes with priority.",
          "Início da rotina, compromissos 10 min antes, prazos de tarefas. O som muda com a prioridade.",
        )}
      >
        <Switch checked={settings.notifyReminders} onCheckedChange={(v) => updateSettings({ notifyReminders: v })} />
      </Row>
      <Row label={L("Speak reminders", "Falar os lembretes")} hint={L("Reads the reminder out loud", "Lê o lembrete em voz alta")}>
        <Switch checked={settings.notifySpeak} onCheckedChange={(v) => updateSettings({ notifySpeak: v })} />
      </Row>
      <Row
        label={L("Daily check-ins", "Check-ins do dia")}
        hint={L(
          "Max 3 a day: habits at 13:00, your list at 18:00, reflection at 21:30 — only when relevant.",
          "No máximo 3 por dia: hábitos às 13h, sua lista às 18h, reflexão às 21h30 — só quando fizer sentido.",
        )}
      >
        <Switch checked={settings.notifyCheckins} onCheckedChange={(v) => updateSettings({ notifyCheckins: v })} />
      </Row>
      <Row label={L("Test sounds", "Testar sons")}>
        <div className="flex flex-wrap gap-1.5">
          {(["low", "medium", "high"] as const).map((lv) => (
            <Button
              key={lv}
              size="sm"
              variant="secondary"
              onClick={() => {
                playUrgency(lv, settings.volume);
                if (settings.notifySpeak)
                  setTimeout(() => speak(L(`${lv} priority reminder`, `Lembrete de prioridade ${lv === "low" ? "baixa" : lv === "medium" ? "média" : "alta"}`), settings.language), 1200);
              }}
            >
              {lv === "low" ? L("Low", "Baixa") : lv === "medium" ? L("Medium", "Média") : L("High", "Alta")}
            </Button>
          ))}
        </div>
      </Row>
    </>
  );
}

function PushRow({ L }: { L: (en: string, p: string) => string }) {
  return (
    <Row
      label={L("Alerts with the site closed", "Avisos com o site fechado")}
      hint={L(
        "Off in free mode. On, the site checks every minute, which keeps the database awake 24/7 and spends credits. Alerts still play with the site open.",
        "Desligado no modo gratuito. Ligado, o site verifica a cada minuto, o banco fica acordado 24h e isso gasta créditos. Os avisos continuam tocando com o site aberto.",
      )}
    >
      <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
        {L("Off", "Desligado")}
      </span>
    </Row>
  );
}

function AiKeyRow({ pt }: { pt: boolean }) {
  const [val, setVal] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(!!getUserAiKey()), []);
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {pt
          ? "Os botões de IA usam a sua própria chave da OpenAI. Ela fica salva só neste navegador. Crie a sua em platform.openai.com → API keys."
          : "AI buttons use your own OpenAI key. It stays only in this browser. Create one at platform.openai.com → API keys."}
      </p>
      <div className="flex gap-2">
        <Input
          type="password"
          autoComplete="off"
          placeholder={saved ? (pt ? "Chave salva ••••" : "Key saved ••••") : "sk-..."}
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
        <Button
          onClick={() => {
            setUserAiKey(val);
            setSaved(!!val.trim());
            setVal("");
            toast.success(pt ? "Chave salva" : "Key saved");
          }}
          disabled={!val.trim()}
        >
          {pt ? "Salvar" : "Save"}
        </Button>
        {saved && (
          <Button
            variant="outline"
            onClick={() => {
              setUserAiKey("");
              setSaved(false);
            }}
          >
            {pt ? "Remover" : "Remove"}
          </Button>
        )}
      </div>
    </div>
  );
}
