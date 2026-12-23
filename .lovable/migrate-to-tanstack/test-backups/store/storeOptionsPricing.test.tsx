import { describe, it, expect, beforeEach } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { resolveStoreProducts } from "../../../supabase/functions/_shared/store-pricing";
import {
  cartLineId,
  combineOptionAvailability,
  formatStoreOptions,
  parseStoreOptions,
  roundMoney,
  validateStoreOptionSelection,
  withOptionAvailability,
  withStoreOptions,
} from "@/lib/store/productOptions";
import { storeAvailabilityDisplay } from "@/lib/store/storeAvailability";
import { StoreProductOptionsPicker, type OptionSelection } from "@/components/store/purchase/StoreProductOptionsPicker";
import { lineDeliveryDetail } from "@/hooks/useStoreCartOffers";
import { draftToGroups } from "@/components/products/ProductStoreOptionsEditor";
import { getStoreCartStore } from "@/stores/useStoreCartStore";

/*
 * Valores de teste (fictícios): não são dados de nenhuma loja real.
 * Loja A: cama com Tamanho (acréscimo), Estrado incluído no preço base, Cor com
 * disponibilidade por valor (uma em entrega rápida, outra por encomenda, outra indisponível).
 */
const storeAConfig = {
  version: 2,
  groups: [
    {
      id: "tamanho",
      kind: "size",
      required: true,
      included_in_base_price: false,
      values: [{ label: "Medida A" }, { label: "Medida B", price_delta: 80 }],
    },
    {
      id: "estrado",
      kind: "bed_base",
      required: false,
      included_in_base_price: true,
      values: [{ label: "Estrado base" }],
    },
    {
      id: "cor",
      kind: "color",
      label: "Cor do tecido",
      required: true,
      included_in_base_price: false,
      values: [
        { label: "Cor X", availability: { mode: "quick_delivery", lead_time: "Prazo X" } },
        { label: "Cor Y", price_delta: "25,50", availability: { mode: "made_to_order" } },
        { label: "Cor Z", availability: { mode: "unavailable" } },
      ],
    },
    {
      id: "colchao",
      kind: "mattress",
      required: false,
      values: [{ label: "Com colchão", price_delta: 150 }],
    },
  ],
};

const productA = (over: Record<string, unknown> = {}) => ({
  id: "pa",
  workspace_id: "ws-a",
  name: "Cama Teste A",
  base_price: 300,
  tax_included: true,
  currency: "EUR",
  sku: "TA-1",
  track_stock: true,
  stock_quantity: 1,
  stock_reserved: 0,
  stock_status: "in_stock",
  category_id: null,
  metadata: { store_options: storeAConfig, store_availability: { mode: "in_stock" } },
  ...over,
});

/** Loja B: mesmo nome de grupo, valores e acréscimos diferentes. */
const productB = () => ({
  id: "pb",
  workspace_id: "ws-b",
  name: "Cama Teste B",
  base_price: 500,
  tax_included: true,
  currency: "EUR",
  sku: "TB-1",
  track_stock: false,
  stock_status: "in_stock",
  category_id: null,
  metadata: {
    store_options: {
      version: 2,
      groups: [{ id: "tamanho", kind: "size", required: true, values: [{ label: "Medida B", price_delta: 10 }] }],
    },
  },
});

/** Supabase falso que respeita o filtro por workspace (como a base, por workspace_id). */
function fakeSupabase(rows: Array<Record<string, any>>, settingsByWs: Record<string, unknown> = {}) {
  return {
    from: (table: string) => {
      const filters: Record<string, unknown> = {};
      const chain: any = {
        select: () => chain,
        eq: (col: string, val: unknown) => {
          filters[col] = val;
          return chain;
        },
        in: (_col: string, ids: string[]) =>
          Promise.resolve({
            data: rows.filter((r) => r.workspace_id === filters.workspace_id && ids.includes(r.id)),
            error: null,
          }),
        maybeSingle: () =>
          Promise.resolve({
            data: table === "store_settings" ? { product_page_config: settingsByWs[filters.workspace_id as string] ?? null } : null,
            error: null,
          }),
      };
      return chain;
    },
  };
}

describe("opções v2: grupos, valores, incluído no preço base, acréscimos", () => {
  const groups = parseStoreOptions({ store_options: storeAConfig });

  it("lê grupos pela ordem configurada, com nome, incluído e valores com acréscimo e disponibilidade", () => {
    expect(groups.map((g) => g.id)).toEqual(["tamanho", "estrado", "cor", "colchao"]);
    expect(groups[1]).toMatchObject({ kind: "bed_base", label: "Estrado", includedInBasePrice: true, required: false });
    expect(groups[2].label).toBe("Cor do tecido");
    expect(groups[2].values[1]).toEqual({ label: "Cor Y", priceDelta: 25.5, availability: { mode: "made_to_order", leadTime: null } });
    expect(groups[2].values[0].availability).toEqual({ mode: "quick_delivery", leadTime: "Prazo X" });
  });

  it("soma os acréscimos das escolhas e guarda-os em cada escolha", () => {
    const v = validateStoreOptionSelection(groups, { tamanho: "Medida B", cor: "Cor Y", colchao: "Com colchão" });
    expect(v.ok).toBe(true);
    expect(v.priceDelta).toBe(255.5);
    expect(v.options).toEqual([
      { kind: "size", label: "Tamanho", value: "Medida B", group: "tamanho", price_delta: 80 },
      { kind: "color", label: "Cor do tecido", value: "Cor Y", group: "cor", price_delta: 25.5 },
      { kind: "mattress", label: "Colchão", value: "Com colchão", group: "colchao", price_delta: 150 },
    ]);
    expect(formatStoreOptions(v.options)).toBe(
      "Tamanho: Medida B (+80,00 €) · Cor do tecido: Cor Y (+25,50 €) · Colchão: Com colchão (+150,00 €)",
    );
  });

  it("recusa um valor indisponível e valores de grupos que o produto não tem", () => {
    const unavailable = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor Z" });
    expect(unavailable.ok).toBe(false);
    expect(unavailable.unavailable).toEqual(["Cor do tecido"]);
    const foreign = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor X", gaveta: "Sim" });
    expect(foreign.ok).toBe(false);
    expect(foreign.invalid).toEqual(["gaveta"]);
  });

  it("a disponibilidade do valor escolhido substitui a do produto (a mais restritiva ganha)", () => {
    const quick = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor X" });
    expect(quick.availability).toEqual({ mode: "quick_delivery", leadTime: "Prazo X" });
    const display = storeAvailabilityDisplay(withOptionAvailability(productA(), quick.availability), null);
    expect(display.detail).toBe("Entrega rápida — entrega: Prazo X");

    const mto = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor Y" });
    // Sem prazo no valor nem na loja → nunca inventa: «prazo a confirmar»
    expect(storeAvailabilityDisplay(withOptionAvailability(productA(), mto.availability), null).detail).toBe(
      "Por encomenda — prazo a confirmar",
    );
    expect(
      combineOptionAvailability([
        { mode: "quick_delivery", leadTime: "a" },
        { mode: "made_to_order", leadTime: null },
      ]),
    ).toEqual({ mode: "made_to_order", leadTime: null });
  });

  it("v1 continua a ser lido e validado como antes (carrinhos e encomendas antigas)", () => {
    const v1 = parseStoreOptions({ store_options: { version: 1, groups: [{ kind: "fabric", values: ["Linho"] }] } });
    expect(v1[0]).toMatchObject({ id: "fabric", kind: "fabric", includedInBasePrice: false });
    // Linha antiga só com kind
    expect(validateStoreOptionSelection(v1, [{ kind: "fabric", value: "Linho" }]).ok).toBe(true);
    // A linha do carrinho é a mesma com e sem grupo
    expect(cartLineId("p", [{ kind: "fabric", label: "Tecido", value: "Linho" }])).toBe(
      cartLineId("p", [{ kind: "fabric", label: "Tecido", value: "Linho", group: "fabric" }]),
    );
  });

  it("gravar (editor) mantém outras chaves e guarda só o que foi indicado", () => {
    const { groups: input, error } = draftToGroups([
      {
        key: 1,
        kind: "color",
        label: "Cor do tecido",
        required: true,
        included: false,
        values: [
          { key: 2, label: "Cor X", delta: "", availability: "quick_delivery", leadTime: "Prazo X" },
          { key: 3, label: "Cor Y", delta: "12,5", availability: "product", leadTime: "" },
          { key: 4, label: "  ", delta: "", availability: "product", leadTime: "" },
        ],
      },
    ]);
    expect(error).toBeNull();
    const saved = withStoreOptions({ offer_page: { enabled: true } }, input);
    expect(saved.offer_page).toEqual({ enabled: true });
    expect(saved.store_options).toEqual({
      version: 2,
      groups: [
        {
          id: "color",
          kind: "color",
          label: "Cor do tecido",
          required: true,
          included_in_base_price: false,
          values: [
            { label: "Cor X", availability: { mode: "quick_delivery", lead_time: "Prazo X" } },
            { label: "Cor Y", price_delta: 12.5 },
          ],
        },
      ],
    });
    expect(
      draftToGroups([{ key: 1, kind: "size", label: "", required: true, included: false, values: [] }]).error,
    ).toBe("Indique pelo menos um valor em Tamanho.");
    expect(
      draftToGroups([
        { key: 1, kind: "size", label: "", required: true, included: false, values: [{ key: 2, label: "A", delta: "abc", availability: "product", leadTime: "" }] },
      ]).error,
    ).toMatch(/Acréscimo inválido/);
  });
});

describe("ficha do produto: escolhas com acréscimo e disponibilidade por valor", () => {
  const groups = parseStoreOptions({ store_options: storeAConfig });

  function Harness({ onAdd }: { onAdd: (price: number, r: ReturnType<typeof validateStoreOptionSelection>) => void }) {
    const [value, setValue] = useState<OptionSelection>({});
    const check = validateStoreOptionSelection(groups, value);
    const unit = roundMoney(300 + check.priceDelta);
    return (
      <>
        <StoreProductOptionsPicker groups={groups} value={value} onChange={setValue} currency="EUR" />
        <span data-testid="price">{unit.toFixed(2)}</span>
        <button onClick={() => onAdd(unit, check)}>Adicionar ao carrinho</button>
      </>
    );
  }

  it("mostra acréscimos, «incluído no preço base», desativa o valor indisponível e atualiza o preço", () => {
    const added: Array<[number, any]> = [];
    render(<Harness onAdd={(p, r) => added.push([p, r])} />);
    expect(screen.getByTestId("store-option-included-estrado").textContent).toBe("Incluído no preço base.");
    expect(screen.getByRole("radio", { name: /Medida B \(\+80,00 €\)/ })).toBeTruthy();
    expect((screen.getByRole("radio", { name: /Cor Z/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("radio", { name: /Cor X/ }).textContent).toContain("Entrega rápida: Prazo X");

    fireEvent.click(screen.getByRole("radio", { name: /Medida B/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Cor Y/ }));
    expect(screen.getByTestId("price").textContent).toBe("405.50");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ao carrinho" }));
    expect(added[0][0]).toBe(405.5);
    expect(added[0][1].ok).toBe(true);
  });
});

describe("carrinho: linhas por escolha, prazo por linha", () => {
  const useStoreCartStore = getStoreCartStore("loja-teste-a");
  beforeEach(() => {
    useStoreCartStore.setState({ items: [] } as any);
  });

  it("o mesmo produto com cores diferentes fica em linhas separadas, cada uma com o seu prazo", () => {
    const groups = parseStoreOptions({ store_options: storeAConfig });
    const quick = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor X" });
    const mto = validateStoreOptionSelection(groups, { tamanho: "Medida A", cor: "Cor Y" });
    const add = (useStoreCartStore.getState() as any).addItem as (i: any, q: number) => void;
    add({ productId: "pa", name: "Cama Teste A", price: 300, currency: "EUR", options: quick.options }, 1);
    add({ productId: "pa", name: "Cama Teste A", price: 325.5, currency: "EUR", options: mto.options }, 2);
    const items = (useStoreCartStore.getState() as any).items as any[];
    expect(items).toHaveLength(2);
    const details: Record<string, string> = {
      [items[0].lineId]: "Entrega rápida — entrega: Prazo X",
      [items[1].lineId]: "Por encomenda — prazo a confirmar",
    };
    expect(lineDeliveryDetail(items[0], details)).toBe("Entrega rápida — entrega: Prazo X");
    expect(lineDeliveryDetail(items[1], details)).toBe("Por encomenda — prazo a confirmar");
  });
});

describe("checkout no servidor: preço recalculado e escolhas na linha da encomenda", () => {
  it("ignora o preço do browser e soma os acréscimos da ficha", async () => {
    const { normalized } = await resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
      {
        productId: "pa",
        quantity: 1,
        price: 1, // preço adulterado no browser: ignorado
        options: [
          { group: "tamanho", kind: "size", value: "Medida B", price_delta: 0.01 } as any, // acréscimo do browser ignorado
          { group: "cor", kind: "color", value: "Cor X" },
          { group: "colchao", kind: "mattress", value: "Com colchão" },
        ],
      },
    ]);
    expect(normalized[0]).toMatchObject({
      unit_price: 530,
      base_unit_price: 300,
      options_price_delta: 230,
      fulfilment: "quick_delivery",
      lead_time: "Prazo X",
    });
    expect(normalized[0].options).toEqual([
      { kind: "size", label: "Tamanho", value: "Medida B", group: "tamanho", price_delta: 80 },
      { kind: "color", label: "Cor do tecido", value: "Cor X", group: "cor" },
      { kind: "mattress", label: "Colchão", value: "Com colchão", group: "colchao", price_delta: 150 },
    ]);
  });

  it("sem acréscimos a linha fica como antes (sem base_unit_price)", async () => {
    const { normalized } = await resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
      { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor X" }] },
    ]);
    expect(normalized[0].unit_price).toBe(300);
    expect(normalized[0]).not.toHaveProperty("base_unit_price");
  });

  it("por encomenda num valor vende sem stock; a outra cor continua limitada ao stock", async () => {
    const { normalized } = await resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
      { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor X" }] },
      { productId: "pa", quantity: 5, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor Y" }] },
    ]);
    expect(normalized[0].fulfilment).toBe("quick_delivery");
    expect(normalized[1]).toMatchObject({ fulfilment: "made_to_order", lead_time_missing: true, unit_price: 325.5 });

    await expect(
      resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
        { productId: "pa", quantity: 2, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor X" }] },
      ]),
    ).rejects.toThrow(/Stock insuficiente/);
  });

  it("recusa o valor indisponível e a escolha obrigatória em falta", async () => {
    await expect(
      resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
        { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor Z" }] },
      ]),
    ).rejects.toThrow(/indisponível/);
    await expect(
      resolveStoreProducts(fakeSupabase([productA()]), "ws-a", [
        { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }] },
      ]),
    ).rejects.toThrow('Escolha Cor do tecido para "Cama Teste A".');
  });

  it("produto com preço sem IVA: o acréscimo soma-se ao preço com IVA que a loja mostra", async () => {
    const { normalized } = await resolveStoreProducts(
      fakeSupabase([productA({ base_price: 100, tax_included: false, tax_rate_estimate_pct: 23 })]),
      "ws-a",
      [{ productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida B" }, { group: "cor", value: "Cor X" }] }],
    );
    expect(normalized[0].unit_price).toBe(203);
  });
});

describe("isolamento entre lojas", () => {
  const rows = [productA(), productB()];

  it("cada loja usa só os seus produtos e os seus acréscimos", async () => {
    const a = await resolveStoreProducts(fakeSupabase(rows), "ws-a", [
      { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida B" }, { group: "cor", value: "Cor X" }] },
    ]);
    const b = await resolveStoreProducts(fakeSupabase(rows), "ws-b", [
      { productId: "pb", quantity: 1, options: [{ group: "tamanho", value: "Medida B" }] },
    ]);
    expect(a.normalized[0].unit_price).toBe(380);
    expect(b.normalized[0].unit_price).toBe(510);
    expect(b.normalized[0].options).toEqual([
      { kind: "size", label: "Tamanho", value: "Medida B", group: "tamanho", price_delta: 10 },
    ]);
  });

  it("um produto de outra loja não entra no checkout desta", async () => {
    await expect(
      resolveStoreProducts(fakeSupabase(rows), "ws-a", [
        { productId: "pb", quantity: 1, options: [{ group: "tamanho", value: "Medida B" }] },
      ]),
    ).rejects.toThrow(/Nenhum produto válido|não encontrado/);
  });

  it("a predefinição de prazo vem só da loja do produto", async () => {
    const settings = { "ws-a": { lead_times: { made_to_order: "Prazo da loja A" } } };
    const a = await resolveStoreProducts(fakeSupabase(rows, settings), "ws-a", [
      { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor Y" }] },
    ]);
    expect(a.normalized[0]).toMatchObject({ fulfilment: "made_to_order", lead_time: "Prazo da loja A" });
    const b = await resolveStoreProducts(fakeSupabase([productA({ workspace_id: "ws-b" })], settings), "ws-b", [
      { productId: "pa", quantity: 1, options: [{ group: "tamanho", value: "Medida A" }, { group: "cor", value: "Cor Y" }] },
    ]);
    expect(b.normalized[0]).toMatchObject({ fulfilment: "made_to_order", lead_time_missing: true });
  });
});
