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
  navRoutine: { en: "Routine", pt: "Rotina" },
  routineSubtitle: {
    en: "Plan your day the way you want. Blocks, times and a check for what you actually did.",
    pt: "Planeje seu dia do seu jeito. Blocos, horários e um check do que você realmente fez.",
  },
  routineDay: { en: "Day", pt: "Dia" },
  today: { en: "Today", pt: "Hoje" },
  tomorrow: { en: "Tomorrow", pt: "Amanhã" },
  copyYesterday: { en: "Copy previous day", pt: "Copiar dia anterior" },
  newActivity: { en: "New activity", pt: "Nova atividade" },
  activityName: { en: "What will you do?", pt: "O que você vai fazer?" },
  startTime: { en: "Start", pt: "Início" },
  endTime: { en: "End", pt: "Término" },
  activityNote: { en: "Note or goal (optional)", pt: "Nota ou meta (opcional)" },
  addActivity: { en: "Add activity", pt: "Adicionar atividade" },
  dayProgress: { en: "Day progress", pt: "Progresso do dia" },
  planned: { en: "planned", pt: "planejado" },
  routineEmpty: {
    en: "No activities yet. Add your first block on the left.",
    pt: "Nenhuma atividade ainda. Adicione seu primeiro bloco à esquerda.",
  },
  dayReflection: { en: "End of day reflection", pt: "Reflexão do fim do dia" },
  reflectionHint: {
    en: "What worked, what didn't, what changes tomorrow?",
    pt: "O que funcionou, o que não funcionou, o que muda amanhã?",
  },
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

Object.assign(STRINGS, {
  aiTitle: { en: "Organize with AI", pt: "Organizar com IA" },
  aiHint: {
    en: "Describe your day in your own words. Only runs when you click.",
    pt: "Descreva seu dia do seu jeito. Só roda quando você clicar.",
  },
  aiPlaceholder: {
    en: "e.g. wake at 7, gym, study english 2h in the afternoon, work 9 to 6, read before bed",
    pt: "ex: acordar 7h, academia, estudar inglês 2h à tarde, trabalho das 9 às 18, ler antes de dormir",
  },
  aiRun: { en: "Organize my day", pt: "Organizar meu dia" },
  aiRunning: { en: "Organizing…", pt: "Organizando…" },
  aiReplace: { en: "Replace the day", pt: "Substituir o dia" },
  aiError: { en: "Couldn't organize right now. Try again.", pt: "Não deu para organizar agora. Tente de novo." },
  aiAdded: { en: "activities added", pt: "atividades adicionadas" },
});
