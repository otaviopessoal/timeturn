import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useLang, useT } from "@/lib/i18n";
import { AmbientBackground } from "./AmbientBackground";
import { Logo } from "@/components/Logo";

type Mode = "login" | "signup";

const normalize = (v: string) => v.trim().toLowerCase();
const VALID = /^[a-z0-9_.]{3,24}$/;
/** Nicknames are turned into a private internal login id; no e-mail is ever sent. */
const loginId = (nick: string) => `${normalize(nick)}@users.timeturn.app`;

const TXT = {
  en: {
    login: "Log in",
    signup: "Create account",
    hint: "Just a nickname and a password. Everything is saved to your account.",
    nick: "Nickname",
    nickHint: "3–24 characters: letters, numbers, _ or .",
    pass: "Password",
    recovery: "Recovery e-mail (optional)",
    have: "I already have an account",
    none: "Create an account",
    taken: "That nickname is already taken.",
    invalid: "Nickname must be 3–24 characters: letters, numbers, _ or .",
    wrong: "Wrong nickname or password.",
    created: "Account created!",
    localGo: "Continue without an account",
    localHint: "Everything stays in this browser. Nothing runs on a server, so it costs nothing.",
  },
  pt: {
    login: "Entrar",
    signup: "Criar conta",
    hint: "Só um apelido e uma senha. Tudo fica salvo na sua conta.",
    nick: "Apelido",
    nickHint: "3–24 caracteres: letras, números, _ ou .",
    pass: "Senha",
    recovery: "E-mail de recuperação (opcional)",
    have: "Já tenho uma conta",
    none: "Criar uma conta",
    taken: "Esse apelido já está em uso.",
    invalid: "O apelido precisa ter 3–24 caracteres: letras, números, _ ou .",
    wrong: "Apelido ou senha incorretos.",
    created: "Conta criada!",
    localGo: "Continuar sem conta",
    localHint: "Tudo fica neste navegador. Nada roda em servidor, então não custa nada.",
  },
};

export function AuthScreen({ onLocalMode }: { onLocalMode?: () => void }) {
  const s = TXT[useLang()];
  const [mode, setMode] = useState<Mode>("login");
  const [nick, setNick] = useState("");
  const [password, setPassword] = useState("");
  const [recovery, setRecovery] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = normalize(nick);
    if (!VALID.test(n)) {
      toast.error(s.invalid);
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: loginId(n),
          password,
          options: {
            data: { username: n, display_name: nick.trim(), recovery_email: recovery.trim() },
          },
        });
        if (error) {
          toast.error(/registered|exists/i.test(error.message) ? s.taken : error.message);
          return;
        }
        if (data.user && data.user.identities?.length === 0) {
          toast.error(s.taken);
          return;
        }
        toast.success(s.created);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: loginId(n), password });
        if (error) toast.error(s.wrong);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <AmbientBackground />
      <div className="panel pop-in relative z-10 w-full max-w-md p-8 backdrop-blur-xl">
        <Logo size="lg" />
        <div className="mx-auto mt-6 h-px w-16 bg-primary/40" />
        <h1 className="mt-6 text-center font-display text-2xl font-bold tracking-tight">
          {mode === "signup" ? s.signup : s.login}
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">{s.hint}</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label htmlFor="nick">{s.nick}</Label>
            <Input
              id="nick"
              required
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              autoComplete="username"
              placeholder="seu_apelido"
            />
            {mode === "signup" && <p className="text-[11px] text-muted-foreground">{s.nickHint}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">{s.pass}</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </div>
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="recovery">{s.recovery}</Label>
              <Input
                id="recovery"
                type="email"
                value={recovery}
                onChange={(e) => setRecovery(e.target.value)}
                autoComplete="email"
              />
            </div>
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={busy}>
            {mode === "signup" ? s.signup : s.login}
          </Button>
        </form>

        <div className="mt-6 text-xs text-muted-foreground">
          <button
            type="button"
            className="hover:text-foreground"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
          >
            {mode === "login" ? s.none : s.have}
          </button>
        </div>

        {onLocalMode && (
          <div className="mt-6 border-t border-border pt-5">
            <Button type="button" variant="secondary" className="h-11 w-full" onClick={onLocalMode}>
              {s.localGo}
            </Button>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">{s.localHint}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function PasswordResetScreen({ onDone }: { onDone: () => void }) {
  const t = useT();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("authPasswordUpdated"));
    onDone();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6">
      <AmbientBackground />
      <form className="panel pop-in relative z-10 w-full max-w-md p-8" onSubmit={submit}>
        <p className="label-xs">TIME TURN</p>
        <h1 className="mt-2 font-display text-2xl font-bold">{t("authNewPassword")}</h1>
        <Input
          type="password"
          required
          minLength={6}
          className="mt-6 h-11"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <Button type="submit" className="mt-4 h-11 w-full font-semibold" disabled={busy}>
          {t("authSave")}
        </Button>
      </form>
    </div>
  );
}
