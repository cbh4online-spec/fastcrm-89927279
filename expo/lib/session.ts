// A única porta de entrada da app para a sessão do FastCRM. Os ecrãs importam daqui, nunca do cliente de autenticação.
// A sessão fica guardada cifrada no telemóvel (chave no cofre do sistema) e o acesso renova-se sozinho enquanto a app está aberta.
import { useEffect, useRef, useSyncExternalStore } from "react";

import { supabase } from "../integrations/supabase/client";
import { classifySignInError, SESSION_EXPIRED_MESSAGE, SIGN_IN_MESSAGES, type SignInProblem } from "./session-messages";
import { getAccessToken, signIn as signInWithPassword, signOut as signOutEverywhere, useSession } from "./supabase-auth";

export { useSession };

export const signInAvailable = true;

export interface AppSession {
  status: "loading" | "signedOut" | "signedIn";
  email: string | null;
  userId: string | null;
}

/** Erro de entrada já com a mensagem a mostrar à pessoa. */
export class SignInError extends Error {
  readonly problem: SignInProblem;
  constructor(problem: SignInProblem) {
    super(SIGN_IN_MESSAGES[problem]);
    this.name = "SignInError";
    this.problem = problem;
  }
}

// Aviso de sessão expirada, partilhado por todos os ecrãs.
let notice: string | null = null;
let leavingOnPurpose = false;
const noticeListeners = new Set<() => void>();

function setNotice(next: string | null): void {
  if (notice === next) return;
  notice = next;
  for (const listener of noticeListeners) listener();
}

function subscribeNotice(listener: () => void): () => void {
  noticeListeners.add(listener);
  return () => {
    noticeListeners.delete(listener);
  };
}

/** Texto a mostrar quando a sessão terminou sem a pessoa pedir; null no resto do tempo. */
export function useSessionNotice(): string | null {
  return useSyncExternalStore(
    subscribeNotice,
    () => notice,
    () => notice,
  );
}

export function useAppSession(): AppSession {
  const { session, loading } = useSession();
  const status: AppSession["status"] = loading ? "loading" : session ? "signedIn" : "signedOut";
  const previous = useRef(status);

  useEffect(() => {
    if (status === "signedIn") {
      leavingOnPurpose = false;
      setNotice(null);
    } else if (status === "signedOut" && previous.current === "signedIn" && !leavingOnPurpose) {
      // A sessão acabou sem a pessoa carregar em «Terminar sessão»: o acesso já não pôde ser renovado.
      setNotice(SESSION_EXPIRED_MESSAGE);
    }
    previous.current = status;
  }, [status]);

  return { status, email: session?.user.email ?? null, userId: session?.user.id ?? null };
}

export async function signIn(email: string, password: string): Promise<void> {
  try {
    await signInWithPassword(email, password);
    setNotice(null);
  } catch (error) {
    throw new SignInError(classifySignInError(error));
  }
}

// Apaga sempre a sessão guardada neste telemóvel, mesmo sem ligação para avisar o servidor.
async function clearStoredSession(): Promise<void> {
  try {
    await signOutEverywhere();
  } catch {
    // Sem ligação: segue para a limpeza local.
  }
  if (await getAccessToken().catch(() => null)) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
}

export async function signOut(): Promise<void> {
  leavingOnPurpose = true;
  setNotice(null);
  await clearStoredSession();
}

/** O servidor recusou a sessão (401): termina-a aqui e avisa a pessoa para entrar de novo. */
export async function expireSession(): Promise<void> {
  if (leavingOnPurpose) return;
  setNotice(SESSION_EXPIRED_MESSAGE);
  await clearStoredSession();
}
