import { describe, it, expect } from "vitest";
import type { WhatsAppMcpGateway, ResolvedEntity } from "@/lib/mcp/whatsapp/gateway";
import {
  clampToSendingHours,
  nextQueueSlot,
  queueLisbonDay,
  samePhoneTail,
  validateQueueMessage,
  waitingMinutes,
} from "@/lib/mcp/whatsapp/browserQueue";
import { publicQueuedRow, queueWhatsAppMessage, type QueuedRow, type QueueStore } from "@/lib/mcp/whatsapp/queueService";
import { McpWhatsAppError } from "@/lib/mcp/whatsapp/policy";

const WS = "11111111-1111-1111-1111-111111111111";
const LEAD: ResolvedEntity = { kind: "lead", id: "l1", name: "Ana Silva", phone: "912345678" };
// Dezembro: Lisboa está em UTC.
const NOON = new Date("2026-12-10T12:00:00Z");

describe("regras da fila do conector", () => {
  it("mantém a hora dentro do horário e empurra a noite para as 8h00 seguintes", () => {
    expect(clampToSendingHours(NOON).toISOString()).toBe("2026-12-10T12:00:00.000Z");
    expect(clampToSendingHours(new Date("2026-12-10T06:30:00Z")).toISOString()).toBe("2026-12-10T08:00:00.000Z");
    expect(clampToSendingHours(new Date("2026-12-10T22:00:00Z")).toISOString()).toBe("2026-12-11T08:00:00.000Z");
    expect(clampToSendingHours(new Date("2026-12-10T23:40:00Z")).toISOString()).toBe("2026-12-11T08:00:00.000Z");
  });

  it("usa a hora de Lisboa no verão (UTC+1)", () => {
    // 21h30 UTC são 22h30 em Lisboa: fica para as 8h00 de Lisboa (7h00 UTC) do dia seguinte.
    expect(clampToSendingHours(new Date("2026-07-10T21:30:00Z")).toISOString()).toBe("2026-07-11T07:00:00.000Z");
    expect(queueLisbonDay(new Date("2026-07-10T23:30:00Z"))).toBe("2026-07-11");
  });

  it("envia já quando a fila está vazia", () => {
    const slot = nextQueueSlot({ now: NOON, taken: [] });
    expect(slot).toEqual({ ok: true, scheduledAt: NOON.toISOString(), delayed: false });
  });

  it("respeita o intervalo entre mensagens", () => {
    const slot = nextQueueSlot({
      now: NOON,
      taken: ["2026-12-10T12:00:30Z", "2026-12-10T12:02:30Z"],
      gapSeconds: 120,
    });
    expect(slot).toEqual({ ok: true, scheduledAt: "2026-12-10T12:04:30.000Z", delayed: true });
  });

  it("passa para o dia seguinte quando o máximo diário está atingido", () => {
    const taken = Array.from({ length: 3 }, (_, i) => new Date(Date.UTC(2026, 11, 10, 9, i * 5)).toISOString());
    const slot = nextQueueSlot({ now: NOON, taken, dailyLimit: 3 });
    expect(slot).toEqual({ ok: true, scheduledAt: "2026-12-11T08:00:00.000Z", delayed: true });
  });

  it("aceita uma hora pedida e recusa datas inválidas ou demasiado distantes", () => {
    expect(nextQueueSlot({ now: NOON, requestedAt: "2026-12-12T10:45:00Z", taken: [] })).toMatchObject({
      ok: true,
      scheduledAt: "2026-12-12T10:45:00.000Z",
    });
    expect(nextQueueSlot({ now: NOON, requestedAt: "amanhã", taken: [] }).ok).toBe(false);
    expect(nextQueueSlot({ now: NOON, requestedAt: "2027-06-01T10:00:00Z", taken: [] }).ok).toBe(false);
  });

  it("nunca marca uma hora no passado", () => {
    const slot = nextQueueSlot({ now: NOON, requestedAt: "2026-12-01T10:00:00Z", taken: [] });
    expect(slot).toMatchObject({ ok: true, scheduledAt: NOON.toISOString() });
  });

  it("recusa texto vazio, longo ou com campos por preencher", () => {
    expect(validateQueueMessage("  ").ok).toBe(false);
    expect(validateQueueMessage("a".repeat(1001)).ok).toBe(false);
    expect(validateQueueMessage("Olá {{primeiro_nome}}").ok).toBe(false);
    expect(validateQueueMessage("Olá [nome]. Sou o Jorge.").ok).toBe(false);
    expect(validateQueueMessage(" Olá Ana. ")).toEqual({ ok: true, text: "Olá Ana." });
  });

  it("compara números pelos últimos nove algarismos", () => {
    expect(samePhoneTail("+351912345678", "912 345 678")).toBe(true);
    expect(samePhoneTail("+351912345678", "+351912345679")).toBe(false);
    expect(samePhoneTail("", "")).toBe(false);
  });

  it("calcula os minutos de espera", () => {
    expect(waitingMinutes("2026-12-10T11:15:00Z", NOON)).toBe(45);
    expect(waitingMinutes(null, NOON)).toBeNull();
  });
});

function setup(opts: { stopped?: boolean; rows?: QueuedRow[]; role?: "admin" | null; lead?: ResolvedEntity | null; taskStatus?: string; taskRelated?: string } = {}) {
  const inserted: Record<string, unknown>[] = [];
  const gateway = {
    getUserId: () => "u1",
    async getMembership() { return { role: opts.role === undefined ? "admin" : opts.role, isSuperAdmin: false }; },
    async getLead() { return opts.lead === undefined ? LEAD : opts.lead; },
    async getContact() { return null; },
    async findEntitiesByPhone() { return []; },
    async findConversationId() { return "conv1"; },
  } as unknown as WhatsAppMcpGateway;
  const store: QueueStore = {
    async listMine() { return opts.rows ?? []; },
    async getLimits() { return { gapSeconds: 120, dailyLimit: 30 }; },
    async isStopped() { return !!opts.stopped; },
    async getTask(_ws, id) { return { id, status: opts.taskStatus ?? "pending", related_type: "lead", related_id: opts.taskRelated ?? "l1" }; },
    async insert(row) { inserted.push(row); return { id: "q1" }; },
  };
  return { gateway, store, inserted };
}

const row = (patch: Partial<QueuedRow>): QueuedRow => ({
  id: "q0", to_phone: "+351912345678", body: "Olá", scheduled_at: "2026-12-10T12:00:00Z", status: "pending",
  sent_at: null, last_error: null, lead_id: "l1", contact_id: null, metadata: { dispatch: "browser", source: "mcp" }, ...patch,
});

describe("queueWhatsAppMessage", () => {
  it("guarda a mensagem para o FastCRM enviar na sessão do utilizador", async () => {
    const { gateway, store, inserted } = setup();
    const result = await queueWhatsAppMessage(gateway, store, { workspace_id: WS, lead_id: "l1", message: "Olá Ana.", task_id: "t1" }, NOON);
    expect(result).toMatchObject({ status: "queued", queued_message_id: "q1", phone: "+351912345678", completes_task_id: "t1" });
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({
      workspace_id: WS,
      created_by: "u1",
      to_phone: "+351912345678",
      body: "Olá Ana.",
      status: "pending",
      lead_id: "l1",
      contact_id: null,
      conversation_id: "conv1",
      scheduled_at: NOON.toISOString(),
      metadata: { dispatch: "browser", source: "mcp", entity_type: "lead", entity_id: "l1", entity_name: "Ana Silva", task_id: "t1" },
    });
  });

  it("não põe em fila para quem pediu para não ser contactado", async () => {
    const { gateway, store, inserted } = setup({ stopped: true });
    await expect(queueWhatsAppMessage(gateway, store, { workspace_id: WS, lead_id: "l1", message: "Olá" }, NOON))
      .rejects.toMatchObject({ code: "opted_out" });
    expect(inserted).toHaveLength(0);
  });

  it("não duplica quando já há uma mensagem pendente para o mesmo número", async () => {
    const { gateway, store, inserted } = setup({ rows: [row({})] });
    const result = await queueWhatsAppMessage(gateway, store, { workspace_id: WS, lead_id: "l1", message: "Outra" }, NOON);
    expect(result).toMatchObject({ status: "already_queued", queued_message_id: "q0" });
    expect(inserted).toHaveLength(0);
  });

  it("marca depois das mensagens de outros números já em fila", async () => {
    const { gateway, store, inserted } = setup({ rows: [row({ to_phone: "+351930000000" })] });
    await queueWhatsAppMessage(gateway, store, { workspace_id: WS, lead_id: "l1", message: "Olá" }, NOON);
    expect(inserted[0].scheduled_at).toBe("2026-12-10T12:02:00.000Z");
  });

  it("exige permissão, registo existente e tarefa válida", async () => {
    const noRole = setup({ role: null });
    await expect(queueWhatsAppMessage(noRole.gateway, noRole.store, { workspace_id: WS, lead_id: "l1", message: "Olá" }, NOON))
      .rejects.toBeInstanceOf(McpWhatsAppError);
    const noLead = setup({ lead: null });
    await expect(queueWhatsAppMessage(noLead.gateway, noLead.store, { workspace_id: WS, lead_id: "l1", message: "Olá" }, NOON))
      .rejects.toMatchObject({ code: "target_not_found" });
    const unknownPhone = setup();
    await expect(queueWhatsAppMessage(unknownPhone.gateway, unknownPhone.store, { workspace_id: WS, phone: "+351912345678", message: "Olá" }, NOON))
      .rejects.toMatchObject({ code: "target_not_found" });
    const doneTask = setup({ taskStatus: "done" });
    await expect(queueWhatsAppMessage(doneTask.gateway, doneTask.store, { workspace_id: WS, lead_id: "l1", message: "Olá", task_id: "t1" }, NOON))
      .rejects.toBeInstanceOf(McpWhatsAppError);
    const otherTask = setup({ taskRelated: "l2" });
    await expect(queueWhatsAppMessage(otherTask.gateway, otherTask.store, { workspace_id: WS, lead_id: "l1", message: "Olá", task_id: "t1" }, NOON))
      .rejects.toMatchObject({ code: "target_ambiguous" });
    expect([noRole, noLead, unknownPhone, doneTask, otherTask].every((s) => s.inserted.length === 0)).toBe(true);
  });

  it("devolve só os dados públicos de cada mensagem da fila", () => {
    const out = publicQueuedRow(row({ metadata: { dispatch: "browser", source: "mcp", entity_name: "Ana", browser_state: "sending", task_id: "t1" } }));
    expect(out).toEqual({
      id: "q0", phone: "+351912345678", name: "Ana", lead_id: "l1", contact_id: null, message: "Olá",
      scheduled_at: "2026-12-10T12:00:00Z", status: "sending", sent_at: null, error: null, task_id: "t1",
    });
  });
});
