import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const cancel = vi.fn();
const rows = vi.hoisted(() => ({ value: [] as unknown[], error: null as Error | null }));
vi.mock("@/hooks/useWhatsAppScheduled", () => ({
  useConversationScheduledMessages: () => ({ data: rows.value, isLoading: false, error: rows.error, refetch: vi.fn(), isFetching: false }),
  useCancelScheduledMessage: () => ({ mutate: cancel, isPending: false }),
  useDeleteScheduledMessage: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateScheduledMessage: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { ConversationScheduledMessages } from "@/components/inbox/ConversationScheduledMessages";
import { MessageBubble } from "@/components/inbox/MessageBubble";

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
const base = { workspace_id: "w", created_by: "u", conversation_id: "c1", to_phone: "1-group", attempts: 0, metadata: {}, updated_at: new Date().toISOString() };

describe("conversa de grupo", () => {
  it("a mensagem tem «Responder» e mostra a mensagem citada", () => {
    const onReply = vi.fn();
    wrap(<MessageBubble message={{ id: "m1", content: "Bom dia", direction: "inbound", created_at: new Date().toISOString() }}
      senderName="Ana" onReply={onReply} quoted={{ author: "Rui", preview: "Quando é a reunião?" }} />);
    expect(screen.getByText("Quando é a reunião?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Responder" }));
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it("sem ação de resposta não há botão", () => {
    wrap(<MessageBubble message={{ id: "m1", content: "Bom dia", direction: "inbound", created_at: new Date().toISOString() }} senderName="Ana" />);
    expect(screen.queryByRole("button", { name: "Responder" })).toBeNull();
  });

  it("a agendada pendente mostra a hora, Editar e Cancelar; a que está a sair não tem ações", () => {
    rows.error = null;
    rows.value = [
      { ...base, id: "s1", body: "Lembrete", status: "pending", scheduled_at: "2099-03-02T10:00:00.000Z", reply_to_message_id: "X1" },
      { ...base, id: "s2", body: "A sair", status: "pending", scheduled_at: "2099-03-02T10:00:00.000Z", metadata: { browser_state: "sending" } },
      { ...base, id: "s3", body: "Falhou", status: "failed", scheduled_at: "2099-03-02T10:00:00.000Z", last_error: "Grupo indisponível" },
    ];
    wrap(<ConversationScheduledMessages conversationId="c1" resolveQuote={() => ({ author: "Rui", preview: "Pergunta" })} />);
    expect(screen.getByText("Agendada para 02/03 às 10:00")).toBeInTheDocument();
    expect(screen.getByText("Pergunta")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Editar" })).toHaveLength(1);
    expect(screen.getByText("A enviar…")).toBeInTheDocument();
    expect(screen.getByText("Não enviada: Grupo indisponível")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(cancel).toHaveBeenCalledWith("s1");
  });

  it("mostra o motivo quando a lista não carrega", () => {
    rows.value = [];
    rows.error = new Error("sem rede");
    wrap(<ConversationScheduledMessages conversationId="c1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("sem rede");
  });
});
