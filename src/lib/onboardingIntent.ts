const KEY = "onboardingIntent";

export interface OnboardingIntent {
  /** Nome indicado no registo (usado como nome da organização por defeito) */
  name?: string | undefined;
  email?: string | undefined;
  /** Plano do teste grátis escolhido no site (código em billing_plans) */
  trialPlan?: TrialPlanCode | undefined;
  /** Modelo de negócio vindo do link de registo (`?modelo=distribuicao`). */
  businessModel?: string | undefined;
  savedAt: string;
}

export type TrialPlanCode = "starter" | "growth" | "pro";

/** Converte o `?plano=` do site (start/grow/pro) no código do plano em billing_plans. */
export function parseTrialPlanParam(value: string | null | undefined): TrialPlanCode | null {
  switch ((value ?? "").trim().toLowerCase()) {
    case "start":
    case "starter":
      return "starter";
    case "grow":
    case "growth":
      return "growth";
    case "pro":
      return "pro";
    default:
      return null;
  }
}

export function saveOnboardingIntent(intent: Omit<OnboardingIntent, "savedAt">) {
  try {
    // Junta à intenção existente, para o plano do teste escolhido no site não se perder no registo
    const previous = readOnboardingIntent();
    const merged = { ...(previous ?? {}), ...stripUndefined(intent) };
    localStorage.setItem(KEY, JSON.stringify({ ...merged, savedAt: new Date().toISOString() }));
  } catch {
    /* localStorage indisponível — ignorar */
  }
}

export function readOnboardingIntent(): OnboardingIntent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingIntent;
    // Intenções com mais de 30 dias deixam de ser relevantes
    if (parsed.savedAt && Date.now() - new Date(parsed.savedAt).getTime() > 30 * 24 * 3600 * 1000) {
      clearOnboardingIntent();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Destino depois de iniciar sessão quando a pessoa veio do botão do teste grátis. */
export function pendingTrialPath(): string | null {
  return readOnboardingIntent()?.trialPlan ? "/dashboard/comecar-teste" : null;
}

export function clearOnboardingIntent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignorar */
  }
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
