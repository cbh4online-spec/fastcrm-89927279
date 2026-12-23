import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Conversation } from "@/hooks/useConversations";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import {
  ConversationRow,
  type ConversationRowActions,
} from "./ConversationRow";

const actions = (): ConversationRowActions => ({
  select: vi.fn(),
  toggleSelect: vi.fn(),
  togglePin: vi.fn(),
  markRead: vi.fn(),
  archive: vi.fn(),
  snooze: vi.fn(),
});

function renderRow(conv: Record<string, unknown>, rowActions = actions()) {
  render(
    <TooltipProvider>
      <ConversationRow
        conv={
          {
            id: "c1",
            channel: "whatsapp",
            status: "open",
            unread_count: 0,
            last_message_at: new Date().toISOString(),
            last_message_preview: "Bom dia",
            ...conv,
          } as unknown as Conversation
        }
        isOpen={false}
        isSelected={false}
        isPinned={false}
        showPinnedDivider={false}
        showUnpinnedDivider={false}
        selectionMode={false}
        density="normal"
        wrapMode="truncate"
        communityLabel={null}
        pause={null}
        snoozeSupported
        now={new Date()}
        actions={rowActions}
      />
    </TooltipProvider>,
  );
  return rowActions;
}

describe("ConversationRow", () => {
  it("mostra o nome da lead e abre a conversa ao clicar", () => {
    const rowActions = renderRow({ lead: { id: "l1", name: "Cliente Um" } });
    fireEvent.click(screen.getByText("Cliente Um"));
    expect(rowActions.select).toHaveBeenCalledWith("c1");
  });

  it("numa conversa de grupo mostra o nome do grupo", () => {
    renderRow({
      lead: { id: "l1", name: "Cliente Um" },
      channel_metadata: { is_group: true, group_name: "Equipa Porto" },
    });
    expect(screen.getByText("Equipa Porto")).toBeTruthy();
  });

  it("sem ficha, usa o nome que veio com a mensagem", () => {
    renderRow({ channel_metadata: { from_name: "Visitante" } });
    expect(screen.getByText("Visitante")).toBeTruthy();
  });
});
