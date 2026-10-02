import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VoiceButton } from "@/components/VoiceButton";

/** Speak or type, then let the AI turn it into items. Runs only when clicked. */
export function VoiceAiPanel({
  title,
  placeholder,
  run,
}: {
  title: string;
  placeholder: string;
  run: (text: string) => Promise<number>;
}) {
  const lang = useLang();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function go() {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const n = await run(text.trim());
      if (n) {
        toast.success(lang === "pt" ? `${n} item(s) adicionado(s)` : `${n} item(s) added`);
        setText("");
      } else toast.error(lang === "pt" ? "A IA não encontrou nada para adicionar." : "Nothing to add.");
    } catch {
      toast.error(lang === "pt" ? "A IA falhou. Tente de novo." : "AI failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel space-y-3 p-5">
      <p className="label-xs flex items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        {title}
      </p>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="min-h-[80px]" />
      <div className="flex flex-wrap gap-2">
        <VoiceButton onText={(t) => setText((v) => (v ? `${v} ${t}` : t))} />
        <Button type="button" size="sm" onClick={go} disabled={!text.trim() || busy} className="ml-auto">
          <Sparkles className="mr-1.5 h-4 w-4" />
          {busy ? (lang === "pt" ? "Organizando…" : "Organizing…") : lang === "pt" ? "Organizar com IA" : "Organize with AI"}
        </Button>
      </div>
    </div>
  );
}
