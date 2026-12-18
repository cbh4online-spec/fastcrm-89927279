// A única porta de entrada da app para a sessão do FastCRM. Os ecrãs importam daqui, nunca do cliente de autenticação.
// Nesta fase a ligação à conta ainda não está instalada: `signInAvailable` é false e os ecrãs mostram esse estado.
// Quando o cliente de autenticação existir, este ficheiro passa a reexportar `useSession`, `signIn` e `signOut` dele.

export const signInAvailable = false;

export interface AppSession {
  status: "loading" | "signedOut" | "signedIn";
  email: string | null;
}

export class SignInUnavailableError extends Error {
  constructor() {
    super("sign-in unavailable");
    this.name = "SignInUnavailableError";
  }
}

const SIGNED_OUT: AppSession = { status: "signedOut", email: null };

export function useAppSession(): AppSession {
  return SIGNED_OUT;
}

export async function signIn(_email: string, _password: string): Promise<void> {
  throw new SignInUnavailableError();
}

export async function signOut(): Promise<void> {}
