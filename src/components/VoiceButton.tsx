import { getUserAiKey } from "@/lib/user-ai-key";
import { useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { transcribeAudio } from "@/lib/ai.functions";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Records your voice, transcribes it with AI and hands back the text. */
export function VoiceButton({ onText, className }: { onText: (t: string) => void; className?: string }) {
  const lang = useLang();
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = (mr.mimeType || "audio/webm").replace(/^video\//, "audio/");
        const blob = new Blob(chunks.current, { type: mime });
        if (!blob.size) return setState("idle");
        setState("busy");
        try {
          const buf = new Uint8Array(await blob.arrayBuffer());
          let bin = "";
          for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          const { text } = await transcribeAudio({ data: { apiKey: getUserAiKey(), audio: btoa(bin), mime, lang } });
          if (text) onText(text);
          else toast.error(lang === "pt" ? "Não entendi o áudio." : "Couldn't understand the audio.");
        } catch {
          toast.error(lang === "pt" ? "Falha ao transcrever o áudio." : "Transcription failed.");
        } finally {
          setState("idle");
        }
      };
      mr.start();
      rec.current = mr;
      setState("rec");
    } catch {
      toast.error(lang === "pt" ? "Permita o acesso ao microfone." : "Allow microphone access.");
    }
  }

  const label = state === "rec" ? (lang === "pt" ? "Parar" : "Stop") : lang === "pt" ? "Falar" : "Speak";
  return (
    <Button
      type="button"
      size="sm"
      variant={state === "rec" ? "default" : "outline"}
      disabled={state === "busy"}
      onClick={() => (state === "rec" ? rec.current?.stop() : start())}
      className={cn(state === "rec" && "animate-pulse", className)}
    >
      {state === "busy" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : state === "rec" ? <Square className="mr-1.5 h-4 w-4" /> : <Mic className="mr-1.5 h-4 w-4" />}
      {state === "busy" ? (lang === "pt" ? "Ouvindo…" : "Transcribing…") : label}
    </Button>
  );
}
