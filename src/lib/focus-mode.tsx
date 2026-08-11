import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTimer } from "./timer";

type FocusModeApi = {
  /** True while a focus session is running and the user hasn't opted out. */
  immersive: boolean;
  exit: () => void;
  enter: () => void;
};

const Ctx = createContext<FocusModeApi | null>(null);

export function FocusModeProvider({ children }: { children: ReactNode }) {
  const timer = useTimer();
  const [optOut, setOptOut] = useState(false);

  useEffect(() => {
    if (!timer.running) setOptOut(false);
  }, [timer.running]);

  const immersive = timer.running && timer.kind === "focus" && !optOut;

  return (
    <Ctx.Provider value={{ immersive, exit: () => setOptOut(true), enter: () => setOptOut(false) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useFocusMode(): FocusModeApi {
  return useContext(Ctx) ?? { immersive: false, exit: () => {}, enter: () => {} };
}
