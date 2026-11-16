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

Object.assign(STRINGS, {
  authLogIn: { en: "Log in", pt: "Entrar" },
  authSignUp: { en: "Create account", pt: "Criar conta" },
  authForgot: { en: "Forgot password", pt: "Esqueci a senha" },
  authForgotHint: {
    en: "Enter your recovery e-mail and we'll send a link if an account exists.",
    pt: "Informe seu e-mail de recuperação e enviaremos um link se existir uma conta.",
  },
  authHint: {
    en: "Your tasks, routines and stats are saved to your account.",
    pt: "Suas tarefas, rotinas e estatísticas ficam salvas na sua conta.",
  },
  authName: { en: "Name", pt: "Nome" },
  authEmail: { en: "E-mail", pt: "E-mail" },
  authPassword: { en: "Password", pt: "Senha" },
  authSendLink: { en: "Send recovery link", pt: "Enviar link de recuperação" },
  authOr: { en: "or", pt: "ou" },
  authGoogle: { en: "Continue with Google", pt: "Continuar com Google" },
  authHaveAccount: { en: "I already have an account", pt: "Já tenho uma conta" },
  authNoAccount: { en: "Create an account", pt: "Criar uma conta" },
  authCheckEmail: {
    en: "Check your e-mail to confirm the account.",
    pt: "Confira seu e-mail para confirmar a conta.",
  },
  authResetSent: {
    en: "If that e-mail has an account, a recovery link is on the way.",
    pt: "Se esse e-mail tiver conta, o link de recuperação foi enviado.",
  },
  authGenericError: { en: "Something went wrong. Try again.", pt: "Algo deu errado. Tente de novo." },
  authNewPassword: { en: "Set a new password", pt: "Defina uma nova senha" },
  authPasswordUpdated: { en: "Password updated.", pt: "Senha atualizada." },
  authSave: { en: "Save", pt: "Salvar" },
  signOut: { en: "Sign out", pt: "Sair" },
  syncing: { en: "Loading your account…", pt: "Carregando sua conta…" },
  accountSynced: { en: "Saved to your account", pt: "Salvo na sua conta" },
  navCalendar: { en: "Calendar", pt: "Calendário" },
  navNotion: { en: "Notion", pt: "Notion" },
  calSubtitle: {
    en: "Appointments, deadlines, routine blocks and focus history in one place.",
    pt: "Compromissos, prazos, blocos da rotina e histórico de foco em um só lugar.",
  },
  calMonth: { en: "Month", pt: "Mês" },
  calWeek: { en: "Week", pt: "Semana" },
  calDay: { en: "Day", pt: "Dia" },
  calCreate: { en: "Create", pt: "Criar" },
  calNewEvent: { en: "New appointment", pt: "Novo compromisso" },
  calTitle: { en: "Title", pt: "Título" },
  calDate: { en: "Date", pt: "Data" },
  calDuration: { en: "Duration (min)", pt: "Duração (min)" },
  calDescription: { en: "Description", pt: "Descrição" },
  calLinkTask: { en: "Linked task (optional)", pt: "Tarefa vinculada (opcional)" },
  calShowRoutine: { en: "Show routine", pt: "Mostrar rotina" },
  calShowDeadlines: { en: "Show deadlines", pt: "Mostrar prazos" },
  calShowFocus: { en: "Show focus sessions", pt: "Mostrar sessões de foco" },
  calEmpty: { en: "Nothing scheduled.", pt: "Nada agendado." },
  calDelete: { en: "Delete", pt: "Excluir" },
  calStartFocus: { en: "Start focus", pt: "Iniciar foco" },
  calToday: { en: "Today", pt: "Hoje" },
  notionSubtitle: {
    en: "Connect your own Notion workspace. Tokens stay encrypted on the server.",
    pt: "Conecte seu próprio workspace do Notion. As credenciais ficam criptografadas no servidor.",
  },
  notionConnect: { en: "Connect Notion", pt: "Conectar Notion" },
  notionConnected: { en: "Notion connected", pt: "Notion conectado" },
  notionDisconnect: { en: "Disconnect Notion", pt: "Desconectar Notion" },
  notionWorkspace: { en: "Workspace", pt: "Workspace" },
  notionPick: { en: "Choose what to sync", pt: "Escolha o que sincronizar" },
  notionPickHint: {
    en: "Only the databases you pick are read or written.",
    pt: "Só os bancos que você escolher são lidos ou alterados.",
  },
  notionPull: { en: "Import from Notion", pt: "Importar do Notion" },
  notionPush: { en: "Send to Notion", pt: "Enviar para o Notion" },
  notionNotConnected: {
    en: "Not connected yet.",
    pt: "Ainda não conectado.",
  },
  notionRefresh: { en: "Refresh list", pt: "Atualizar lista" },
  notionConflict: { en: "Conflict — choose a version", pt: "Conflito — escolha uma versão" },
  notionKeepMine: { en: "Keep TIME TURN", pt: "Manter TIME TURN" },
  notionKeepTheirs: { en: "Keep Notion", pt: "Manter Notion" },
  navSomeday: { en: "Want to Do", pt: "Quero Fazer" },
  somedaySubtitle: {
    en: "Things you want to do or remember. No dates, no pressure — just don't forget.",
    pt: "Coisas que você quer fazer ou lembrar. Sem data, sem pressão — só para não esquecer.",
  },
  somedayNew: { en: "New item", pt: "Novo item" },
  somedayTitlePh: { en: "e.g. buy pre-workout", pt: "ex: comprar um pré-treino" },
  somedayDesc: { en: "Description (optional)", pt: "Descrição (opcional)" },
  somedayDescPh: { en: "Details, links, why… (optional)", pt: "Detalhes, links, por quê… (opcional)" },
  somedayAdd: { en: "Add to list", pt: "Adicionar à lista" },
  somedayEmpty: {
    en: "Nothing here yet. Add something you don't want to forget.",
    pt: "Nada aqui ainda. Adicione algo que você não quer esquecer.",
  },
  somedayDone: { en: "Done", pt: "Feito" },
  somedayAiPh: {
    en: "Speak or type everything on your mind: buy pre-workout, fix my iPhone, call the bank…",
    pt: "Fale ou digite tudo que está na cabeça: comprar pré-treino, arrumar meu iphone, ligar pro banco…",
  },
});

Object.assign(STRINGS, {
  modeLocal: { en: "This device only", pt: "Só neste dispositivo" },
  modeAccount: { en: "Saved to your account", pt: "Salvo na sua conta" },
  useWithoutAccount: { en: "Continue without an account", pt: "Continuar sem conta" },
  localHint: {
    en: "Everything stays in this browser. Nothing runs on a server, so it costs nothing.",
    pt: "Tudo fica neste navegador. Nada roda em servidor, então não custa nada.",
  },
  accountSection: { en: "Account", pt: "Conta" },
  whereData: { en: "Where your data lives", pt: "Onde seus dados ficam" },
  useThisDevice: { en: "Use this device only", pt: "Usar só este dispositivo" },
  useAccount: { en: "Use an account", pt: "Usar uma conta" },
  freeModeTitle: { en: "Free mode", pt: "Modo gratuito" },
  freeModeBody: {
    en: "No account and no server: tasks, routine, notes and alerts all run inside this browser. The AI buttons still use the free monthly AI allowance.",
    pt: "Sem conta e sem servidor: tarefas, rotina, notas e avisos rodam dentro deste navegador. Os botões de IA ainda usam a cota mensal gratuita de IA.",
  },
  pushClosedTitle: { en: "Alerts with the site closed", pt: "Avisos com o site fechado" },
  pushClosedHint: {
    en: "Off in free mode. On, the site checks every minute, which keeps the database awake 24/7 and spends credits. Alerts still play with the site open.",
    pt: "Desligado no modo gratuito. Ligado, o site verifica a cada minuto, o banco fica acordado 24h e isso gasta créditos. Os avisos continuam tocando com o site aberto.",
  },
  off: { en: "Off", pt: "Desligado" },
});
