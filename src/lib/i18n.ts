import { useStore } from "./store";

export type Lang = "en" | "pt";

type Dict = Record<string, { en: string; pt: string }>;

export const STRINGS: Dict = {
  tagline: { en: "Don't wait for pressure. Create it.", pt: "Não espere a pressão. Crie ela." },
  startFocus: { en: "Start focus", pt: "Iniciar foco" },
  openWorkspace: { en: "Open workspace", pt: "Abrir painel" },
  backToClock: { en: "Back to clock", pt: "Voltar ao relógio" },
  start: { en: "Start", pt: "Iniciar" },
  pause: { en: "Pause", pt: "Pausar" },
  reset: { en: "Reset", pt: "Reiniciar" },
  stop: { en: "Stop", pt: "Parar" },
  focusMode: { en: "Focus mode", pt: "Modo foco" },
  showPanels: { en: "Show panels", pt: "Mostrar painéis" },
  focusSession: { en: "Focus session", pt: "Sessão de foco" },
  breakLabel: { en: "Break", pt: "Pausa" },
  finalStretch: { en: "Final stretch", pt: "Reta final" },
  wellDone: { en: "Well done", pt: "Muito bem" },
  breakOver: { en: "Break over", pt: "Pausa encerrada" },
  focusComplete: { en: "FOCUS SESSION COMPLETE", pt: "SESSÃO DE FOCO CONCLUÍDA" },
  breakComplete: { en: "BREAK COMPLETE", pt: "PAUSA CONCLUÍDA" },
  focusCompleteBody: {
    en: "Logged to your statistics. Take the break, then go again.",
    pt: "Registrado nas suas estatísticas. Faça a pausa e volte.",
  },
  breakCompleteBody: {
    en: "Back to work — the clock is running.",
    pt: "De volta ao trabalho — o relógio está correndo.",
  },
  continueLabel: { en: "Continue", pt: "Continuar" },
  goodMorning: { en: "Good morning", pt: "Bom dia" },
  goodAfternoon: { en: "Good afternoon", pt: "Boa tarde" },
  goodEvening: { en: "Good evening", pt: "Boa noite" },
  language: { en: "Language", pt: "Idioma" },
  background: { en: "Background", pt: "Plano de fundo" },
  backgroundHint: {
    en: "Ambient scene behind the clock and focus screen.",
    pt: "Cena ambiente atrás do relógio e da tela de foco.",
  },
  navFocus: { en: "Focus", pt: "Foco" },
  navTasks: { en: "Tasks", pt: "Tarefas" },
  navHabits: { en: "Habits", pt: "Hábitos" },
  navInterests: { en: "Interests", pt: "Interesses" },
  navNotes: { en: "Notes", pt: "Notas" },
  navStatistics: { en: "Statistics", pt: "Estatísticas" },
  navSettings: { en: "Settings", pt: "Configurações" },
  forProcrastinators: { en: "For procrastinators.", pt: "Para procrastinadores." },
  timeIsPressure: { en: "TIME IS THE PRESSURE.", pt: "O TEMPO É A PRESSÃO." },
  localFirst: { en: "Local-first · no account needed.", pt: "Local · sem precisar de conta." },
  focusReady: { en: "Focus mode ready", pt: "Modo foco pronto" },
  yourName: { en: "What's your name?", pt: "Qual é o seu nome?" },
  nameHint: {
    en: "Don't wait for pressure. Create it. Everything stays on this device.",
    pt: "Não espere a pressão. Crie ela. Tudo fica neste dispositivo.",
  },
  namePlaceholder: { en: "Your name", pt: "Seu nome" },
  enterApp: { en: "Enter TIME TURN", pt: "Entrar no TIME TURN" },
};


export function useLang(): Lang {
  return useStore((s) => s.settings.language ?? "en");
}

export function useT() {
  const lang = useLang();
  return (key: keyof typeof STRINGS | string) => {
    const entry = STRINGS[key as string];
    return entry ? entry[lang] : (key as string);
  };
}

export const localeFor = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en-US");
