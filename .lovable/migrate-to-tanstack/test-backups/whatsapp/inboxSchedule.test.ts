import { describe, expect, it } from "vitest";
import { buildInboxScheduleRow, scheduledTargetLabel } from "@/lib/whatsapp/inboxSchedule";
import { isReplySwipe, quotedReferenceId, replyTargetFromMessage } from "@/lib/inbox/messageReply";

const GROUP = "120363430376271432-group";
const at = "2026-12-16T10:00:00.000Z";

describe("agendar na conversa", () => {
  it("num grupo, o destino é o grupo, sem lead nem contacto, e leva a mensagem citada", () => {
    const row = buildInboxScheduleRow({
      conversationId: "c1",
      conversation: { external_thread_id: GROUP, lead_id: "l1", contact_id: "k1", channel_metadata: { is_group: true, group_name: "Salões" } },
      content: "Olá", scheduledAtIso: at, replyToMessageId: " 3EB0 ",
    });
    expect(row).toMatchObject({ target_type: "group", group_id: GROUP, to_phone: GROUP, lead_id: null, contact_id: null, reply_to_message_id: "3EB0" });
    expect(row?.metadata).toMatchObject({ dispatch: "browser", source: "inbox", is_group: true, group_name: "Salões" });
  });

  it("numa conversa privada mantém o destino individual e não marca grupo", () => {
    const row = buildInboxScheduleRow({
      conversationId: "c2",
      conversation: { external_thread_id: "351910000000", lead_id: "l1", channel_metadata: { phone: "351910000000" } },
      content: "Olá", scheduledAtIso: at, pauseConfirmed: true,
    });
    expect(row?.target_type).toBeUndefined();
    expect(row).toMatchObject({ to_phone: "351910000000", lead_id: "l1" });
    expect(row?.metadata).toMatchObject({ contact_pause_confirmed: true, entity_type: "lead" });
  });

  it("sem destino não agenda", () => {
    expect(buildInboxScheduleRow({ conversationId: "c3", conversation: { channel_metadata: {} }, content: "x", scheduledAtIso: at })).toBeNull();
  });

  it("a lista da fila mostra o nome do grupo", () => {
    expect(scheduledTargetLabel({ to_phone: GROUP, target_type: "group", metadata: { group_name: "Salões" } })).toMatchObject({ isGroup: true, label: "Salões" });
    expect(scheduledTargetLabel({ to_phone: GROUP, metadata: {} })).toMatchObject({ isGroup: true, label: "Grupo de WhatsApp" });
    expect(scheduledTargetLabel({ to_phone: "+351910000000", target_type: "lead", metadata: { entity_name: "Ana" } })).toEqual({ isGroup: false, label: "+351910000000", detail: "Ana" });
  });
});

describe("responder a uma mensagem", () => {
  it("só cita mensagens com identificador do WhatsApp", () => {
    expect(replyTargetFromMessage({ external_message_id: null, content: "a" }, "Ana")).toBeNull();
    expect(replyTargetFromMessage({ external_message_id: "X1", content: "" }, "Ana")).toEqual({ externalId: "X1", author: "Ana", preview: "Mensagem sem texto" });
  });
  it("lê a citação de mensagens enviadas e recebidas", () => {
    expect(quotedReferenceId({ reply_to_message_id: "A" })).toBe("A");
    expect(quotedReferenceId({ zapi_details: { reference_message_id: "B" } })).toBe("B");
    expect(quotedReferenceId({})).toBeNull();
  });
  it("deslizar na horizontal responde; na vertical não", () => {
    expect(isReplySwipe(70, 10)).toBe(true);
    expect(isReplySwipe(70, 60)).toBe(false);
    expect(isReplySwipe(20, 0)).toBe(false);
  });
});
