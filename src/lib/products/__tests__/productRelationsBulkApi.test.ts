import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { reviewFilterPayload, reviewRelations } from "../productRelationsBulkApi";

describe("revisão em massa das relações", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: 3, error: null });
  });

  it("«todas do filtro» só com o estado Pendentes nunca envia um filtro vazio", async () => {
    const n = await reviewRelations("ws", "approve", { filters: { validation_status: "pending" } });
    expect(n).toBe(3);
    const args = rpc.mock.calls[0]?.[1] as { p_ids: unknown; p_filters: Record<string, unknown> };
    expect(args.p_ids).toBeNull();
    expect(args.p_filters).toEqual({ validation_status: "pending" });
  });

  it("mantém origem, tipo, execução e categorias escolhidas", () => {
    expect(reviewFilterPayload({ source: "ai", relation_type: "accessory", run_id: "r1", category_ids: ["c1"] })).toEqual({
      validation_status: "pending", source: "ai", relation_type: "accessory", run_id: "r1", category_ids: ["c1"],
    });
    expect(reviewFilterPayload({ category_ids: [] })).toEqual({ validation_status: "pending" });
  });

  it("por selecção envia só os ids", async () => {
    await reviewRelations("ws", "reject", { ids: ["a", "b"] });
    const args = rpc.mock.calls[0]?.[1] as { p_ids: unknown; p_filters: unknown };
    expect(args.p_ids).toEqual(["a", "b"]);
    expect(args.p_filters).toEqual({});
  });
});
