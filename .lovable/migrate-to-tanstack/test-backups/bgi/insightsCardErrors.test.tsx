import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// O cartão «Análise IA» tem de mostrar a mensagem do servidor em todas as falhas da porta
// LLM, quer venha com 2xx + fallback (falha técnica, recusa) quer com 4xx/5xx (quota).

type InvokeResult = { data: unknown; error: unknown };
let nextInvoke: InvokeResult = { data: null, error: null };
const invoke = vi.fn(async () => nextInvoke);
const toastError = vi.fn();

const emptyQuery = () => {
  const c: Record<string, unknown> = {};
  for (const k of ["select", "eq", "order", "limit"]) c[k] = () => c;
  c.maybeSingle = async () => ({ data: null, error: null });
  return c;
};

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => emptyQuery(), functions: { invoke: () => invoke() } } }));
vi.mock("@/contexts/WorkspaceContext", () => ({ useWorkspace: () => ({ currentWorkspace: { id: "w1" } }) }));
vi.mock("sonner", () => ({ toast: { error: (m: string) => toastError(m), success: vi.fn() } }));

import { BgiInsightsCard } from "@/components/growth/BgiInsightsCard";

/** Como o supabase-js devolve uma resposta não-2xx: FunctionsHttpError com a Response em context. */
const httpError = (status: number, body: unknown): InvokeResult => ({
  data: null,
  error: Object.assign(new Error("Edge Function returned a non-2xx status code"), { context: new Response(JSON.stringify(body), { status }) }),
});

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <BgiInsightsCard period="month" periodStart="2026-12-01" anchor={null} indicators={[]} canManage />
    </QueryClientProvider>,
  );
}

async function generateAndExpect(message: string) {
  renderCard();
  fireEvent.click(await screen.findByRole("button", { name: /gerar análise/i }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(message));
  expect(toastError).toHaveBeenCalledWith(message);
}

describe("BgiInsightsCard: erros da porta LLM visíveis", () => {
  beforeEach(() => { toastError.mockReset(); });

  it("falha técnica em todos os modelos (200 + fallback ai_failed)", async () => {
    nextInvoke = { data: { fallback: true, error: "ai_failed", message: "Não foi possível gerar a análise agora." }, error: null };
    await generateAndExpect("Não foi possível gerar a análise agora.");
  });

  it("recusa do modelo (200 + fallback ai_refused)", async () => {
    const msg = "A IA recusou gerar esta análise. Nada foi guardado e o pedido não conta para a quota do plano.";
    nextInvoke = { data: { fallback: true, error: "ai_refused", message: msg }, error: null };
    await generateAndExpect(msg);
  });

  it("quota indisponível sem a 0242 (503 quota_unavailable)", async () => {
    const msg = "A análise com IA está indisponível: não foi possível verificar a quota de IA. Nada foi gerado nem cobrado. Se persistir, contacte o suporte.";
    nextInvoke = httpError(503, { fallback: true, error: "quota_unavailable", message: msg });
    await generateAndExpect(msg);
  });

  it("serviço ocupado (429 rate_limited)", async () => {
    const msg = "Serviço de IA ocupado. Tente dentro de alguns minutos.";
    nextInvoke = httpError(429, { error: "rate_limited", message: msg });
    await generateAndExpect(msg);
  });
});
