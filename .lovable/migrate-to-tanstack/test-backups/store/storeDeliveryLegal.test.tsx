import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import {
  describeShippingIssue,
  methodAppliesToLine,
  quoteStoreShipping,
  shippingSetupWarnings,
  type ShippingCartLine,
  type ShippingMethodConfig,
} from "../../../supabase/functions/_shared/storeShipping";
import {
  isMissingColumnError,
  lineAvailabilityMode,
  loadShippingMethods,
  toShippingLines,
} from "../../../supabase/functions/_shared/storeShippingData";
import {
  parseStorePolicies,
  safeHttpUrl,
  storeLegalChecklist,
  storePoliciesPayload,
} from "@/lib/store/storePolicies";

/* Valores fictícios de teste: não são métodos nem textos de nenhuma loja real. */

const transport = (over: Partial<ShippingMethodConfig> = {}): ShippingMethodConfig => ({
  id: "t1",
  name: "Transporte A",
  is_active: true,
  base_price: 10,
  free_shipping_threshold: null,
  estimated_delivery: "Prazo A",
  sort_order: 1,
  shipping_zones: [
    { name: "Zona A", countries: ["PT"], is_active: true, flat_price: null, weight_rules: [{ min_weight: 0, max_weight: 50, price: 20 }] },
  ],
  ...over,
});
const pickup = (over: Partial<ShippingMethodConfig> = {}): ShippingMethodConfig => ({
  id: "p1",
  name: "Recolha A",
  is_active: true,
  base_price: 0,
  free_shipping_threshold: null,
  estimated_delivery: null,
  sort_order: 0,
  service_type: "pickup",
  description: "Local de teste",
  shipping_zones: [],
  ...over,
});
const assembly = (over: Partial<ShippingMethodConfig> = {}): ShippingMethodConfig => ({
  id: "a1",
  name: "Montagem A",
  is_active: true,
  base_price: 0,
  free_shipping_threshold: null,
  estimated_delivery: null,
  sort_order: 2,
  service_type: "assembly",
  shipping_zones: [],
  ...over,
});
const line = (over: Partial<ShippingCartLine> = {}): ShippingCartLine => ({
  productId: "x",
  name: "Produto X",
  quantity: 1,
  weightGrossKg: null,
  weightKg: 10,
  requiresShipping: true,
  ...over,
});

describe("métodos de entrega: transporte, recolha e montagem", () => {
  it("métodos antigos (sem tipo nem regras) continuam a ser transporte, como antes", () => {
    const q = quoteStoreShipping({ methods: [transport()], lines: [line()], country: "PT", subtotalForFreeShipping: 0 });
    expect(q.options).toEqual([
      { id: "t1", name: "Transporte A", price: 20, estimate: "Prazo A", zoneName: "Zona A", freeShippingApplied: false, serviceType: "transport" },
    ]);
    expect(q.issues).toEqual([]);
  });

  it("recolha não precisa de destino nem de peso e usa só o preço configurado", () => {
    const q = quoteStoreShipping({
      methods: [transport(), pickup()],
      lines: [line({ weightKg: null })],
      country: null,
      subtotalForFreeShipping: 0,
    });
    expect(q.options).toEqual([
      expect.objectContaining({ id: "p1", serviceType: "pickup", price: 0, details: "Local de teste", estimate: null }),
    ]);
    // O transporte continua a dizer o que falta
    expect(q.issues.map((i) => i.code)).toEqual(["missing_weight", "missing_destination"]);
  });

  it("montagem nunca é oferecida como forma de entrega", () => {
    const q = quoteStoreShipping({ methods: [assembly()], lines: [line()], country: "PT", subtotalForFreeShipping: 0 });
    expect(q.options).toEqual([]);
    expect(q.issues).toEqual([{ code: "no_methods" }]);
    const both = quoteStoreShipping({ methods: [assembly(), transport()], lines: [line()], country: "PT", subtotalForFreeShipping: 0 });
    expect(both.options.map((o) => o.id)).toEqual(["t1"]);
  });

  it("portes grátis continuam a respeitar o limiar do método", () => {
    const q = quoteStoreShipping({
      methods: [transport({ free_shipping_threshold: 100 })],
      lines: [line()],
      country: "PT",
      subtotalForFreeShipping: 150,
    });
    expect(q.options[0]).toMatchObject({ price: 0, freeShippingApplied: true });
  });
});

describe("métodos por disponibilidade, tipo de produto e categoria", () => {
  const onlyMto = transport({ id: "mto", name: "Entrega por encomenda", applies_to: { availability_modes: ["made_to_order"] } });
  const onlyStock = transport({ id: "stk", name: "Entrega de stock", applies_to: { availability_modes: ["in_stock", "quick_delivery"] } });

  it("cada carrinho só vê os métodos que servem todas as linhas", () => {
    const mto = quoteStoreShipping({
      methods: [onlyMto, onlyStock],
      lines: [line({ availabilityMode: "made_to_order" })],
      country: "PT",
      subtotalForFreeShipping: 0,
    });
    expect(mto.options.map((o) => o.id)).toEqual(["mto"]);
    const stock = quoteStoreShipping({ methods: [onlyMto, onlyStock], lines: [line()], country: "PT", subtotalForFreeShipping: 0 });
    expect(stock.options.map((o) => o.id)).toEqual(["stk"]);
  });

  it("carrinho misto sem método comum diz claramente o que falta", () => {
    const q = quoteStoreShipping({
      methods: [onlyMto],
      lines: [line({ productId: "a", name: "Sofá A", availabilityMode: "made_to_order" }), line({ productId: "b", name: "Mesa B" })],
      country: "PT",
      subtotalForFreeShipping: 0,
    });
    expect(q.options).toEqual([]);
    expect(q.issues).toEqual([{ code: "no_method_for_cart", products: [{ productId: "b", name: "Mesa B" }] }]);
    expect(describeShippingIssue(q.issues[0])).toBe(
      "A loja não tem um método de entrega configurado para «Mesa B». Contacte-nos para combinar a entrega.",
    );
  });

  it("filtra por tipo de produto e por categoria (vazio = todos)", () => {
    const m = { applies_to: { product_types: ["physical"], category_ids: ["cat-1"] } };
    expect(methodAppliesToLine(m, { productType: "physical", categoryId: "cat-1" })).toBe(true);
    expect(methodAppliesToLine(m, { productType: "physical", categoryId: "cat-2" })).toBe(false);
    expect(methodAppliesToLine(m, { productType: "service", categoryId: "cat-1" })).toBe(false);
    expect(methodAppliesToLine({ applies_to: {} }, { productType: null, categoryId: null })).toBe(true);
    expect(methodAppliesToLine({ applies_to: { availability_modes: ["bogus" as any] } }, {})).toBe(true);
  });

  it("toShippingLines leva a disponibilidade, o tipo e a categoria de cada linha", () => {
    const lines = toShippingLines(
      [{ productId: "p", quantity: 2, availabilityMode: "made_to_order" }],
      [{ id: "p", name: "P", weight: 3, product_type: "physical", store_category_id: "cat-9" }],
    );
    expect(lines[0]).toMatchObject({ availabilityMode: "made_to_order", productType: "physical", categoryId: "cat-9", quantity: 2 });
  });

  it("a disponibilidade da linha segue o valor escolhido, o produto e a predefinição da loja", () => {
    const product = {
      metadata: {
        store_options: {
          version: 2,
          groups: [{ id: "cor", kind: "color", required: true, values: [{ label: "Cor X" }, { label: "Cor Y", availability: { mode: "made_to_order" } }] }],
        },
      },
    };
    expect(lineAvailabilityMode(product, [{ group: "cor", value: "Cor Y" }], null)).toBe("made_to_order");
    expect(lineAvailabilityMode(product, [{ group: "cor", value: "Cor X" }], null)).toBe("in_stock");
    expect(lineAvailabilityMode({ metadata: {} }, undefined, { mode: "quick_delivery", leadTime: null, leadTimes: {} })).toBe("quick_delivery");
  });
});

describe("avisos de configuração dos envios", () => {
  const codes = (w: ReturnType<typeof shippingSetupWarnings>) => w.map((x) => x.code).sort();

  it("loja bem configurada não tem avisos", () => {
    expect(shippingSetupWarnings([transport()], [{ id: "a", name: "A", weight: 2 }])).toEqual([]);
  });

  it("sem métodos de entrega é um erro", () => {
    expect(codes(shippingSetupWarnings([assembly({ base_price: 25 })], [{ id: "a", name: "A", weight: 1 }]))).toEqual([
      "assembly_without_prices",
      "no_delivery_methods",
    ]);
  });

  it("assinala peso, prazo, zona, regra de custo e preço 0 € por confirmar", () => {
    const methods: ShippingMethodConfig[] = [
      transport({ id: "no-zones", name: "Sem zonas", base_price: 0, estimated_delivery: null, shipping_zones: [] }),
      transport({
        id: "zones",
        name: "Com zonas",
        shipping_zones: [
          { name: "Vazia", countries: [], is_active: true, flat_price: 5, weight_rules: [] },
          { name: "Sem custo", countries: ["ES"], is_active: true, flat_price: null, weight_rules: [] },
          { name: "Começa em 5", countries: ["FR"], is_active: true, flat_price: null, weight_rules: [{ min_weight: 5, max_weight: 30, price: 9 }] },
        ],
      }),
      pickup({ description: null, estimated_delivery: "Prazo P" }),
      assembly(),
    ];
    const w = shippingSetupWarnings(methods, [
      { id: "a", name: "Cama A", weight: null, weight_gross: null },
      { id: "b", name: "Mesa B", weight: 4 },
      { id: "s", name: "Subscrição", billing_type: "recurring" },
    ]);
    expect(codes(w)).toEqual(
      [
        "assembly_without_prices",
        "missing_estimate",
        "no_zones_any_country",
        "pickup_without_location",
        "products_missing_weight",
        "weight_rules_start_above_zero",
        "zero_price_unconfirmed",
        "zone_without_cost_rule",
        "zone_without_countries",
      ].sort(),
    );
    const weight = w.find((x) => x.code === "products_missing_weight")!;
    expect(weight.severity).toBe("error");
    expect(weight.products).toEqual([{ id: "a", name: "Cama A" }]);
  });

  it("produtos sem nenhum método aplicável", () => {
    const w = shippingSetupWarnings(
      [transport({ applies_to: { availability_modes: ["in_stock"] } })],
      [
        { id: "a", name: "Sofá por encomenda", weight: 30, availabilityMode: "made_to_order" },
        { id: "b", name: "Mesa", weight: 3, availabilityMode: "in_stock" },
      ],
    );
    expect(w).toEqual([
      expect.objectContaining({ code: "products_without_method", products: [{ id: "a", name: "Sofá por encomenda" }] }),
    ]);
  });
});

describe("leitura dos métodos por loja", () => {
  function fakeSupabase(rowsByWs: Record<string, unknown[]>, missingColumns = false) {
    const calls: Array<{ fields: string; ws: unknown }> = [];
    const client = {
      from: () => {
        const q: any = { fields: "", filters: {} as Record<string, unknown> };
        q.select = (f: string) => ((q.fields = f), q);
        q.eq = (c: string, v: unknown) => {
          q.filters[c] = v;
          if (c === "is_active") {
            calls.push({ fields: q.fields, ws: q.filters.workspace_id });
            if (missingColumns && q.fields.includes("service_type")) {
              return Promise.resolve({ data: null, error: { code: "42703", message: "column shipping_methods.service_type does not exist" } });
            }
            return Promise.resolve({ data: rowsByWs[q.filters.workspace_id as string] ?? [], error: null });
          }
          return q;
        };
        return q;
      },
    };
    return { client, calls };
  }

  it("só lê os métodos da loja pedida", async () => {
    const { client, calls } = fakeSupabase({ "ws-a": [transport({ id: "a" })], "ws-b": [transport({ id: "b" })] });
    expect((await loadShippingMethods(client, "ws-a")).map((m) => m.id)).toEqual(["a"]);
    expect((await loadShippingMethods(client, "ws-b")).map((m) => m.id)).toEqual(["b"]);
    expect(calls.map((c) => c.ws)).toEqual(["ws-a", "ws-b"]);
  });

  it("sem a migração 0252 lê sem as colunas novas (o checkout não parte)", async () => {
    const { client, calls } = fakeSupabase({ "ws-a": [transport({ id: "a" })] }, true);
    expect((await loadShippingMethods(client, "ws-a")).map((m) => m.id)).toEqual(["a"]);
    // 0271 (postal_codes) → 0252 (service_type) → colunas base
    expect(calls).toHaveLength(3);
    expect(calls[0].fields).toContain("postal_codes");
    expect(calls[2].fields).not.toContain("service_type");
    expect(isMissingColumnError({ code: "PGRST204" })).toBe(true);
    expect(isMissingColumnError({ code: "23505" })).toBe(false);
  });
});

describe("informação legal por loja", () => {
  it("limpa os campos, recusa email inválido e links que não são http(s)", () => {
    const p = parseStorePolicies({
      contact: { email: "nao-e-email", phone: "  " },
      returns: { text: "  Texto de teste  ", address: "Morada de teste" },
      ral: { name: "Entidade de teste", website: "javascript:alert(1)" },
      extra: { anything: true },
    });
    expect(p.contact).toEqual({ email: null, phone: null });
    expect(p.returns).toEqual({ text: "Texto de teste", address: "Morada de teste", costs: null });
    expect(p.ral.website).toBeNull();
    expect(safeHttpUrl("exemplo.pt")).toBe("https://exemplo.pt/");
    expect(storePoliciesPayload(p)).toEqual({ returns: { text: "Texto de teste", address: "Morada de teste" }, ral: { name: "Entidade de teste" } });
  });

  it("lista o que falta, incluindo montagem quando a loja tem esse serviço", () => {
    const empty = parseStorePolicies({});
    const list = storeLegalChecklist({}, empty, { hasAssembly: true });
    expect(list.filter((i) => !i.done).map((i) => i.key)).toEqual([
      "seller_legal_name",
      "seller_tax_id",
      "seller_address",
      "contact",
      "returns",
      "ral",
      "delivery_terms",
      "assembly_terms",
    ]);
    expect(storeLegalChecklist({}, empty).some((i) => i.key === "assembly_terms")).toBe(false);
  });
});

/* Página pública «Condições de Venda»: duas lojas com configurações diferentes. */
const settingsByWs: Record<string, any> = {
  "ws-a": { store_name: "Loja A", seller_legal_name: "Empresa A Lda", seller_tax_id: "123456789", seller_address: "Rua A", payment_methods: {} },
  "ws-b": { store_name: "Loja B", payment_methods: {} },
};
const policiesByWs: Record<string, unknown> = {
  "ws-a": {
    contact: { email: "loja-a@example.com" },
    returns: { text: "Devolução de teste A", address: "Armazém A" },
    ral: { name: "Entidade RAL de teste", website: "https://ral.example" },
    assembly_terms: { text: "Montagem de teste A" },
  },
  "ws-b": {},
};
vi.mock("@/hooks/useResolveStoreWorkspace", () => ({
  useResolveStoreWorkspace: (slug: string) => ({ workspaceId: slug === "loja-a" ? "ws-a" : "ws-b", slug, isLoading: false }),
}));
vi.mock("@/hooks/useStoreSettings", () => ({
  usePublicStoreSettings: (ws: string) => ({ data: settingsByWs[ws], isLoading: false }),
}));
vi.mock("@/hooks/useStorePolicies", async () => {
  const { parseStorePolicies } = await import("@/lib/store/storePolicies");
  return {
    usePublicStorePolicies: (ws: string) => ({ data: { policies: parseStorePolicies(policiesByWs[ws]), available: true }, isLoading: false }),
  };
});
import StoreTermsPage from "@/pages/store/StoreTermsPage";

function renderTerms(slug: string) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/store/${slug}/terms`]}>
        <Routes>
          <Route path="/store/:workspaceSlug/terms" element={<StoreTermsPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe("Condições de Venda: cada loja mostra só o que configurou", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("loja A mostra os seus dados, devolução, montagem e entidade RAL", () => {
    renderTerms("loja-a");
    expect(screen.getByText(/Empresa A Lda/)).toBeTruthy();
    expect(screen.getByText("Devolução de teste A")).toBeTruthy();
    expect(screen.getByText(/Morada de devolução: Armazém A/)).toBeTruthy();
    expect(screen.getByText("Montagem de teste A")).toBeTruthy();
    expect(screen.getByTestId("store-terms-ral").textContent).toContain("Entidade RAL de teste");
    expect(screen.queryByText(/Loja B/)).toBeNull();
    // Só falta o texto de condições de entrega
    expect(screen.getAllByTestId("store-terms-missing").map((e) => e.textContent)).toEqual([
      "A loja ainda não indicou as condições de entrega.",
    ]);
  });

  it("loja B, sem configuração, diz claramente o que falta e não herda nada da loja A", () => {
    renderTerms("loja-b");
    const missing = screen.getAllByTestId("store-terms-missing").map((e) => e.textContent);
    expect(missing).toEqual([
      "A loja ainda não indicou: nome legal, NIF, morada do vendedor.",
      "A loja ainda não indicou um contacto para clientes.",
      "A loja ainda não indicou as condições de entrega.",
      "A loja ainda não indicou como e para onde devolver. Contacte a loja antes de enviar.",
      "A loja ainda não indicou a entidade RAL competente.",
    ]);
    expect(screen.queryByText(/Entidade RAL de teste|Armazém A|Empresa A/)).toBeNull();
    expect(screen.queryByText("Montagem")).toBeNull();
  });
});
