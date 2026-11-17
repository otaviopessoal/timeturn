import { getUserAiKey } from "@/lib/user-ai-key";
import { useState } from "react";
import { Check, Lightbulb, Pencil, Plus, Trash2, X } from "lucide-react";
import { addSomeday, removeSomeday, toggleSomeday, updateSomeday, useStore } from "@/lib/store";
import { organizeSomeday } from "@/lib/ai.functions";
import { useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VoiceAiPanel } from "@/components/VoiceAiPanel";

/** "Want to do" list — things to remember, no dates, AI-assisted. */
export function SomedayManager() {
  const t = useT();
  const lang = useLang();
  const items = useStore((s) => s.someday);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const add = () => {
    if (!title.trim()) return;
    addSomeday({ title: title.trim(), description: description.trim() });
    setTitle("");
    setDescription("");
  };

  const startEdit = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setEditing(id);
    setEditTitle(item.title);
    setEditDesc(item.description);
  };

  const saveEdit = () => {
    if (!editing || !editTitle.trim()) return;
    updateSomeday(editing, { title: editTitle.trim(), description: editDesc.trim() });
    setEditing(null);
  };

  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  const renderItem = (item: (typeof items)[number]) => (
    <div
      key={item.id}
      className={cn(
        "panel flex items-start gap-3 p-4 transition-opacity",
        item.done && "opacity-50",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        onClick={() => toggleSomeday(item.id)}
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
          item.done ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary",
        )}
      >
        {item.done && <Check className="h-3.5 w-3.5" />}
      </button>

      {editing === item.id ? (
        <div className="min-w-0 flex-1 space-y-2">
          <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} autoFocus />
          <Textarea
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            placeholder={t("somedayDesc")}
            className="min-h-[60px]"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={saveEdit} disabled={!editTitle.trim()}>
              {t("authSave")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm font-medium", item.done && "line-through")}>{item.title}</p>
          {item.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
          )}
        </div>
      )}

      {editing !== item.id && (
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => startEdit(item.id)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => removeSomeday(item.id)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
            aria-label="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="space-y-4">
        <div className="panel space-y-3 p-5">
          <p className="label-xs flex items-center gap-2">
            <Plus className="h-3.5 w-3.5 text-primary" />
            {t("somedayNew")}
          </p>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder={t("somedayTitlePh")}
          />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("somedayDescPh")}
            className="min-h-[70px]"
          />
          <Button onClick={add} disabled={!title.trim()} className="w-full">
            <Plus className="mr-1.5 h-4 w-4" />
            {t("somedayAdd")}
          </Button>
        </div>

        <VoiceAiPanel
          title={t("aiTitle")}
          placeholder={t("somedayAiPh")}
          run={async (text) => {
            const { items: parsed } = await organizeSomeday({ data: { apiKey: getUserAiKey(), text, lang } });
            for (const p of parsed) addSomeday({ title: p.title, description: p.description });
            return parsed.length;
          }}
        />
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="panel grid place-items-center gap-2 p-10 text-center">
            <Lightbulb className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t("somedayEmpty")}</p>
          </div>
        )}
        {open.map(renderItem)}
        {done.length > 0 && (
          <>
            <p className="label-xs pt-2">{t("somedayDone")}</p>
            {done.map(renderItem)}
          </>
        )}
      </div>
    </div>
  );
}
