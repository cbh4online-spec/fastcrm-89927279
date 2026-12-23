import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";
import * as clients from "../supabaseClient";
import * as access from "../safeRead";
import enroll from "../tools/enroll-in-task-sequence";
import complete from "../tools/complete-task";
import stop from "../tools/stop-task-sequence";
import list from "../tools/list-task-sequences";
import openTasks from "../tools/list-my-open-tasks";

const WS = "11111111-1111-4111-8111-111111111111";
const ID = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const ctx = new ToolContext(undefined);
const enrollShape = enroll.inputSchema;
const stopShape = stop.inputSchema;
const openShape = openTasks.inputSchema;
if (!enrollShape || !stopShape || !openShape) throw new Error("Ferramenta sem esquema de entrada.");
const enrollSchema = z.object(enrollShape);
const stopSchema = z.object(stopShape);
const openSchema = z.object(openShape);
type Reply = { data: unknown; error: unknown; count?: number | undefined };
function fakeClient(replies: Reply[] = []) {
  const calls: Array<{ table: string; operation: string; args: unknown[] }> = [];
  const from = vi.fn((table: string) => {
    const response = replies.shift() ?? { data: null, error: null };
    const builder: Record<string, unknown> = {};
    for (const operation of ["select", "eq", "not", "is", "in", "or", "order", "limit", "range", "update", "insert", "maybeSingle"]) {
      builder[operation] = (...args: unknown[]) => { calls.push({ table, operation, args }); return builder; };
    }
    builder["then"] = (resolve: (value: Reply) => unknown) => Promise.resolve(response).then(resolve);
    return builder;
  });
  const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
  const client = { from, rpc } as unknown as ReturnType<typeof clients.supabaseForUser>;
  vi.spyOn(clients, "supabaseForUser").mockReturnValue(client);
  return { calls, from, rpc };
}
beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(ctx, "isAuthenticated").mockReturnValue(true);
  vi.spyOn(ctx, "getUserId").mockReturnValue("user-test");
  vi.spyOn(access, "isWorkspaceMember").mockResolvedValue(true);
  vi.spyOn(access, "auditCall").mockResolvedValue(undefined);
});
describe("chamadas de ferramentas de sequências", () => {
  it("inscrição elimina repetidos, delega na RPC e preserva os resultados", async () => {
    const db = fakeClient();
    db.rpc.mockResolvedValueOnce({ data: { created: 2, skipped: 0, created_task_ids: [ID, OTHER], skipped_related_ids: [] }, error: null });
    const args = enrollSchema.parse({ workspace_id: WS, sequence_id: ID, related_type: "lead", related_ids: [ID, OTHER, ID] });
    const response = await enroll.handler({ workspace_id: WS, sequence_id: ID, related_type: "lead", related_ids: args.related_ids ?? [], first_due_at: args.first_due_at }, ctx);
    expect(db.rpc).toHaveBeenCalledWith("task_sequence_enroll", { p_workspace_id: WS, p_sequence_id: ID, p_related_type: "lead", p_related_ids: [ID, OTHER], p_first_due_at: null });
    expect(response.structuredContent).toEqual({ sequence_id: ID, requested: 2, created: 2, skipped: 0, created_task_ids: [ID, OTHER], skipped_related_ids: [] });
    expect(db.from).not.toHaveBeenCalled();
    expect(access.auditCall).toHaveBeenCalledWith(expect.anything(), ctx, "enroll_in_task_sequence", WS, expect.any(Number), true);
  });
  it("201 ids são rejeitados pela definição da ferramenta antes da chamada", () => {
    const db = fakeClient();
    expect(enrollSchema.safeParse({ workspace_id: WS, sequence_id: ID, related_type: "lead", related_ids: Array(201).fill(ID) }).success).toBe(false);
    expect(db.rpc).not.toHaveBeenCalled();
  });
  it("concluir escreve done uma vez e lê a mesma sucessora ao repetir", async () => {
    const task = { id: ID, title: "Primeiro passo", status: "pending" };
    const done = { ...task, status: "done" };
    const next = { id: OTHER, title: "Segundo passo", due_at: "2026-12-08T18:00:00Z", priority: "medium", status: "pending", related_type: "lead", related_id: ID, sequence_id: OTHER };
    const db = fakeClient([{ data: task, error: null }, { data: done, error: null }, { data: next, error: null }, { data: done, error: null }, { data: next, error: null }]);
    const first = await complete.handler({ workspace_id: WS, task_id: ID }, ctx);
    const second = await complete.handler({ workspace_id: WS, task_id: ID }, ctx);
    expect(first.structuredContent).toEqual({ task: done, already_done: false, next_task: next });
    expect(second.structuredContent).toEqual({ task: done, already_done: true, next_task: next });
    expect(db.calls.filter((c) => c.operation === "update")).toEqual([{ table: "tasks", operation: "update", args: [{ status: "done" }] }]);
    expect(db.calls.filter((c) => c.operation === "insert")).toHaveLength(0);
    expect(db.calls).toContainEqual({ table: "tasks", operation: "eq", args: ["chained_from_task_id", ID] });
    expect(db.calls).toContainEqual({ table: "tasks", operation: "eq", args: ["workspace_id", WS] });
  });
  it("último passo ou sequência parada devolve next_task null", async () => {
    fakeClient([{ data: { id: ID, title: "Fim", status: "done" }, error: null }, { data: null, error: null }]);
    expect((await complete.handler({ workspace_id: WS, task_id: ID }, ctx)).structuredContent?.["next_task"]).toBeNull();
  });
  it("uma conclusão concorrente é relida sem criar tarefas", async () => {
    const db = fakeClient([{ data: { id: ID, title: "Passo", status: "pending" }, error: null }, { data: null, error: null }, { data: { id: ID, title: "Passo", status: "done" }, error: null }, { data: null, error: null }]);
    expect((await complete.handler({ workspace_id: WS, task_id: ID }, ctx)).structuredContent?.["already_done"]).toBe(true);
    expect(db.calls.some((call) => call.operation === "insert")).toBe(false);
  });
  it("tarefa invisível é rejeitada e auditada como falha", async () => {
    fakeClient([{ data: null, error: null }]);
    const response = await complete.handler({ workspace_id: WS, task_id: ID }, ctx);
    expect(response.isError).toBe(true);
    expect(response.content).toEqual([{ type: "text", text: "Tarefa não encontrada neste workspace." }]);
    expect(access.auditCall).toHaveBeenLastCalledWith(expect.anything(), ctx, "complete_task", WS, expect.any(Number), false);
  });
  it("paragem sem sequência delega null e é repetível", async () => {
    const db = fakeClient();
    db.rpc.mockResolvedValueOnce({ data: 2, error: null }).mockResolvedValueOnce({ data: 0, error: null });
    const args = stopSchema.parse({ workspace_id: WS, related_type: "contact", related_id: ID });
    expect((await stop.handler({ workspace_id: WS, related_type: "contact", related_id: ID, sequence_id: args.sequence_id }, ctx)).structuredContent?.["stopped_tasks"]).toBe(2);
    expect((await stop.handler({ workspace_id: WS, related_type: "contact", related_id: ID, sequence_id: args.sequence_id }, ctx)).structuredContent?.["stopped_tasks"]).toBe(0);
    expect(db.rpc).toHaveBeenCalledWith("task_sequence_stop", { p_workspace_id: WS, p_related_type: "contact", p_related_id: ID, p_sequence_id: null });
    expect(db.from).not.toHaveBeenCalled();
  });
  it("paragem de uma sequência passa só o id indicado", async () => {
    const db = fakeClient(); db.rpc.mockResolvedValue({ data: 1, error: null });
    await stop.handler({ workspace_id: WS, related_type: "company", related_id: ID, sequence_id: OTHER }, ctx);
    expect(db.rpc).toHaveBeenCalledWith("task_sequence_stop", { p_workspace_id: WS, p_related_type: "company", p_related_id: ID, p_sequence_id: OTHER });
  });
  it("lista sequências ativas e passos com uma consulta em lote", async () => {
    const db = fakeClient([{ data: [{ id: ID, name: "Cadência", description: null }], error: null }, { data: [{ id: OTHER, sequence_id: ID, position: 1, title_template: "Passo", channel: "call", delay_days: 0, due_time: "18:00", priority: "medium" }], error: null }]);
    const response = await list.handler({ workspace_id: WS }, ctx);
    expect(response.structuredContent?.["count"]).toBe(1);
    expect(db.from).toHaveBeenCalledTimes(2);
    expect(db.calls).toContainEqual({ table: "task_sequences", operation: "eq", args: ["is_active", true] });
    expect(db.calls).toContainEqual({ table: "task_sequences", operation: "is", args: ["archived_at", null] });
    expect(db.calls).toContainEqual({ table: "task_sequence_steps", operation: "in", args: ["sequence_id", [ID]] });
    expect(db.calls).toContainEqual({ table: "task_sequence_steps", operation: "eq", args: ["workspace_id", WS] });
  });
  it("lista vazia não consulta os passos", async () => {
    const db = fakeClient([{ data: [], error: null }]);
    expect((await list.handler({ workspace_id: WS }, ctx)).structuredContent).toEqual({ count: 0, sequences: [] });
    expect(db.from).toHaveBeenCalledTimes(1);
  });
  it("paginação e filtros ocorrem na consulta e o passo é lido em lote", async () => {
    const db = fakeClient([{ data: [{ id: ID, title: "Passo", due_at: null, status: "pending", priority: "medium", related_type: "lead", related_id: OTHER, sequence_id: ID, sequence_step_id: OTHER }], count: 120, error: null }, { data: [{ id: OTHER, position: 2 }], error: null }]);
    const response = await openTasks.handler({ workspace_id: WS, limit: 50, offset: 50, sequence_id: ID, due: "today" }, ctx);
    expect(response.structuredContent).toMatchObject({ total: 120, offset: 50, count: 1, next_offset: 51, tasks: [{ related_id: OTHER, sequence_id: ID, sequence_step_position: 2, due_state: null }] });
    expect(db.calls).toContainEqual({ table: "tasks", operation: "range", args: [50, 99] });
    expect(db.calls).toContainEqual({ table: "tasks", operation: "eq", args: ["assigned_to", "user-test"] });
    expect(db.calls).toContainEqual({ table: "tasks", operation: "eq", args: ["sequence_id", ID] });
    expect(db.calls.some((c) => c.operation === "or")).toBe(true);
    expect(db.calls).toContainEqual({ table: "tasks", operation: "order", args: ["id", { ascending: true }] });
  });
  it("limit 200 aceite, 201 rejeitado e omissões usam 20/0", () => {
    const schema = openSchema;
    expect(schema.parse({ workspace_id: WS })).toMatchObject({ limit: 20, offset: 0 });
    expect(schema.safeParse({ workspace_id: WS, limit: 200 }).success).toBe(true);
    expect(schema.safeParse({ workspace_id: WS, limit: 201 }).success).toBe(false);
  });
  it("nega o acesso antes de qualquer leitura ou RPC e audita a falha", async () => {
    const db = fakeClient(); vi.mocked(access.isWorkspaceMember).mockResolvedValue(false);
    const response = await list.handler({ workspace_id: WS }, ctx);
    expect(response.isError).toBe(true);
    expect(response.content).toEqual([{ type: "text", text: "Sem acesso a este workspace." }]);
    expect(db.from).not.toHaveBeenCalled(); expect(db.rpc).not.toHaveBeenCalled();
    expect(access.auditCall).toHaveBeenCalledWith(expect.anything(), ctx, "list_task_sequences", null, expect.any(Number), false);
  });
  it("não autenticado nem constrói cliente", async () => {
    const db = fakeClient(); vi.mocked(ctx.isAuthenticated).mockReturnValue(false);
    expect((await list.handler({ workspace_id: WS }, ctx)).isError).toBe(true);
    expect(clients.supabaseForUser).not.toHaveBeenCalled();
    expect(db.from).not.toHaveBeenCalled();
  });
  it("falha inesperada da RPC não expõe detalhes e é auditada", async () => {
    const db = fakeClient(); db.rpc.mockRejectedValue(new Error("SQL interno"));
    const args = stopSchema.parse({ workspace_id: WS, related_type: "lead", related_id: ID });
    const response = await stop.handler({ workspace_id: WS, related_type: "lead", related_id: ID, sequence_id: args.sequence_id }, ctx);
    expect(response.isError).toBe(true);
    expect(JSON.stringify(response)).not.toContain("SQL interno");
    expect(access.auditCall).toHaveBeenCalledWith(expect.anything(), ctx, "stop_task_sequence", WS, expect.any(Number), false);
  });
});