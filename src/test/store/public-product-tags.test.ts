import { beforeEach, describe, expect, it, vi } from "vitest";
const { rpc, queryOptions } = vi.hoisted(() => ({
  rpc: vi.fn(),
  queryOptions: { current: undefined as { queryFn: () => Promise<string[]> } | undefined },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-query")>(),
  useQuery: (options: { queryFn: () => Promise<string[]> }) => {
    queryOptions.current = options;
    return {};
  },
}));

import { findStoreProductIdsByTag, useStoreProductTags } from "@/hooks/store/useStoreProductTags";
import { buildStorefrontProductSearchFilter } from "@/lib/store/productSearch";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const productId = "22222222-2222-4222-8222-222222222222";

async function readTags() {
  useStoreProductTags(productId);
  if (!queryOptions.current) throw new Error("Query options missing");
  return queryOptions.current.queryFn();
}

describe("etiquetas públicas da loja", () => {
  beforeEach(() => rpc.mockReset());

  it("lê as etiquetas da ficha apenas pela função pública", async () => {
    rpc.mockResolvedValue({ data: ["ajax", "segurança"], error: null });
    expect(await readTags()).toEqual(["ajax", "segurança"]);
    expect(rpc).toHaveBeenCalledWith("get_public_product_tags", { p_product_id: productId });
  });

  it("não interrompe a ficha quando a leitura das etiquetas falha", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    expect(await readTags()).toEqual([]);
  });

  it("acrescenta correspondências por etiqueta sem substituir a pesquisa existente", async () => {
    rpc.mockResolvedValue({ data: [productId], error: null });
    const ids = await findStoreProductIdsByTag(workspaceId, "segurança");
    expect(rpc).toHaveBeenCalledWith("search_public_store_product_ids_by_tag", {
      p_workspace_id: workspaceId, p_term: "segurança",
    });
    const filter = buildStorefrontProductSearchFilter("segurança", ids);
    expect(filter).toContain(`id.in.(${productId})`);
    expect(filter).toContain("name.ilike.%segurança%");
    expect(filter).toContain("sku.ilike.%segurança%");
  });

  it("preserva a pesquisa existente se as etiquetas estiverem indisponíveis", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "unavailable" } });
    expect(await findStoreProductIdsByTag(workspaceId, "segurança")).toEqual([]);
  });
});