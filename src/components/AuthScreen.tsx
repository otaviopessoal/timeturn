import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { AmbientBackground } from "./AmbientBackground";

type Mode = "login" | "signup" | "forgot";

export function AuthScreen() {
  const t = useT();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim() || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success(t("authCheckEmail"));
        setMode("login");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else {
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        // Never reveal whether the account exists.
        toast.success(t("authResetSent"));
        setMode("login");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("authGenericError"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) toast.error(t("authGenericError"));
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <AmbientBackground />
      <div className="panel pop-in relative z-10 w-full max-w-md p-8">
        <p className="label-xs">TIME TURN</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          {mode === "signup" ? t("authSignUp") : mode === "forgot" ? t("authForgot") : t("authLogIn")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "forgot" ? t("authForgotHint") : t("authHint")}
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("authName")}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("authEmail")}</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("authPassword")}</Label>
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
          )}
          <Button type="submit" className="h-11 w-full font-semibold" disabled={busy}>
            {mode === "signup" ? t("authSignUp") : mode === "forgot" ? t("authSendLink") : t("authLogIn")}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> {t("authOr")} <span className="h-px flex-1 bg-border" />
        </div>

        <Button variant="outline" className="h-11 w-full" onClick={google} type="button">
          {t("authGoogle")}
        </Button>

        <div className="mt-6 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          {mode !== "login" ? (
            <button type="button" className="hover:text-foreground" onClick={() => setMode("login")}>
              {t("authHaveAccount")}
            </button>
          ) : (
            <button type="button" className="hover:text-foreground" onClick={() => setMode("signup")}>
              {t("authNoAccount")}
            </button>
          )}
          {mode !== "forgot" && (
            <button type="button" className="hover:text-foreground" onClick={() => setMode("forgot")}>
              {t("authForgot")}
            </button>
          )}
        </div>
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
