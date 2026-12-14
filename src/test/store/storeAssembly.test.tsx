import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  categoryChain,
  priceSelectedAssembly,
  productAssemblyPrice,
  quoteStoreAssembly,
  withStoreAssemblyPrice,
  type AssemblyLine,
} from "../../../supabase/functions/_shared/storeAssembly";
import { calculateOrderTotals, type NormalizedItem } from "../../../supabase/functions/_shared/store-pricing";
import { shippingSetupWarnings, type ShippingMethodConfig } from "../../../supabase/functions/_shared/storeShipping";
import { CheckoutAssemblySection } from "@/components/store/checkout/CheckoutAssemblySection";

/* Valores fictícios de teste: não são preços nem produtos de nenhuma loja real. */

const assemblyMethod = (over: Partial<ShippingMethodConfig> = {}): ShippingMethodConfig => ({
  id: "m-a",
  name: "Montagem A",
  is_active: true,
  base_price: 0,
  free_shipping_threshold: null,
  estimated_delivery: null,
  service_type: "assembly",
  assembly_pricing: {},
  shipping_zones: [],
  ...over,
});
const line = (over: Partial<AssemblyLine> = {}): AssemblyLine => ({
  productId: "p1",
  name: "Produto 1",
  quantity: 1,
  metadata: {},
  categoryId: null,
  availabilityMode: "in_stock",
  productType: "physical",
  ...over,
});

describe("preço da montagem", () => {
  it("lê e grava o preço da ficha sem apagar outras chaves; 0 ou vazio = sem preço", () => {
    const meta = withStoreAssemblyPrice({ store_availability: { mode: "made_to_order" } }, 40);
    expect(meta).toEqual({ store_availability: { mode: "made_to_order" }, store_assembly: { price: 40 } });
    expect(productAssemblyPrice(meta)).toBe(40);
    expect(withStoreAssemblyPrice(meta, null)).toEqual({ store_availability: { mode: "made_to_order" } });
    expect(productAssemblyPrice({ store_assembly: { price: 0 } })).toBeNull();
    expect(productAssemblyPrice({ store_assembly: { price: -5 } })).toBeNull();
  });

  it("ficha > categoria > categoria-mãe > sob orçamento", () => {
    const parents = new Map<string, string | null>([["sub", "top"], ["top", null]]);
    const method = assemblyMethod({ assembly_pricing: { by_category: { top: 30 } } });
    const offers = quoteStoreAssembly({
      methods: [method],
      categoryParents: parents,
      lines: [
        line({ productId: "own", name: "Com preço", metadata: { store_assembly: { price: 55 } }, categoryId: "sub" }),
        line({ productId: "cat", name: "Pela categoria", categoryId: "sub", quantity: 2 }),
        line({ productId: "none", name: "Sem preço", categoryId: "other" }),
      ],
    });
    expect(offers.map((o) => [o.productId, o.unitPrice, o.priceSource, o.onRequest])).toEqual([
      ["own", 55, "product", false],
      ["cat", 30, "category", false],
      ["none", null, null, true],
    ]);
    expect(categoryChain("a", new Map([["a", "b"], ["b", "a"]]))).toEqual(["a", "b"]);
  });

  it("sem método de montagem ativo não há ofertas; o método respeita as regras de aplicação", () => {
    expect(quoteStoreAssembly({ methods: [assemblyMethod({ is_active: false })], lines: [line()] })).toEqual([]);
    const onlyMto = assemblyMethod({ applies_to: { availability_modes: ["made_to_order"] } });
    expect(quoteStoreAssembly({ methods: [onlyMto], lines: [line()] })).toEqual([]);
    expect(quoteStoreAssembly({ methods: [onlyMto], lines: [line({ availabilityMode: "made_to_order" })] })).toHaveLength(1);
  });

  it("isolamento: cada loja usa só os seus métodos e preços", () => {
    const lojaA = [assemblyMethod({ id: "A", assembly_pricing: { by_category: { c: 20 } } })];
    const lojaB = [assemblyMethod({ id: "B", assembly_pricing: {} })];
    const l = [line({ categoryId: "c" })];
    expect(quoteStoreAssembly({ methods: lojaA, lines: l })[0].unitPrice).toBe(20);
    const b = quoteStoreAssembly({ methods: lojaB, lines: l })[0];
    expect(b.unitPrice).toBeNull();
    expect(b.methodId).toBe("B");
  });
});

describe("cobrança da montagem escolhida", () => {
  const offers = quoteStoreAssembly({
    methods: [assemblyMethod({ assembly_pricing: { by_category: { c: 25 } } })],
    lines: [line({ productId: "p1", categoryId: "c", quantity: 2 }), line({ productId: "p2", name: "Sem preço" })],
  });

  it("calcula a partir das ofertas do servidor (nunca de um valor do browser)", () => {
    const r = priceSelectedAssembly(offers, ["p1", "p1"]);
    expect(r.ok).toBe(true);
    if (r.ok !== true) return;
    expect(r.amount).toBe(50);
    expect(r.lines).toEqual([
      expect.objectContaining({ product_id: "p1", quantity: 2, unit_price: 25, total: 50, price_source: "category" }),
    ]);
  });

  it("recusa «sob orçamento» e produtos sem oferta; nunca cobra 0 €", () => {
    const onRequest = priceSelectedAssembly(offers, ["p2"]);
    expect(onRequest.ok).toBe(false);
    if (onRequest.ok === false) expect(onRequest.error).toContain("montagem sob orçamento");
    expect(priceSelectedAssembly(offers, ["outro"]).ok).toBe(false);
    const none = priceSelectedAssembly(offers, undefined);
    expect(none).toEqual({ ok: true, lines: [], amount: 0 });
  });

  it("entra no total como linha à parte, sem cupão", () => {
    const items: NormalizedItem[] = [{ product_id: "p1", name: "Produto 1", quantity: 2, unit_price: 100, sku: null, category_id: "c" }];
    const priced = priceSelectedAssembly(offers, ["p1"]);
    if (priced.ok !== true) throw new Error("esperado ok");
    const coupon = {
      id: "c1", code: "T10", discount_type: "percentage" as const, discount_value: 10, min_order_amount: 0,
      max_uses: null, used_count: 0, max_discount_amount: null, single_use_per_customer: false, category_ids: null,
    };
    const b = calculateOrderTotals(items, coupon, 5, 0, "eur", priced.lines);
    expect(b.discount_amount).toBe(20);
    expect(b.assembly_amount).toBe(50);
    expect(b.total_payable).toBe(200 - 20 + 5 + 50);
    expect(b.assembly_lines).toHaveLength(1);
    const without = calculateOrderTotals(items, null, 5, 0, "eur");
    expect(without.assembly_amount).toBeUndefined();
    expect(without.total_payable).toBe(205);
  });
});

describe("avisos e checkout", () => {
  it("método de montagem sem preços por categoria gera aviso, não preço presumido", () => {
    const w = shippingSetupWarnings([assemblyMethod()], []).map((x) => x.code);
    expect(w).toContain("assembly_without_prices");
    const ok = shippingSetupWarnings([assemblyMethod({ assembly_pricing: { by_category: { c: 10 } } })], []).map((x) => x.code);
    expect(ok).not.toContain("assembly_without_prices");
  });

  it("mostra «Montagem sob orçamento» sem caixa e só deixa escolher montagens com preço", () => {
    const onToggle = vi.fn();
    render(
      <CheckoutAssemblySection
        offers={[
          { productId: "p1", name: "Com preço", quantity: 1, methodId: "m", methodName: "M", details: null, unitPrice: 30, onRequest: false },
          { productId: "p2", name: "Sem preço", quantity: 1, methodId: "m", methodName: "M", details: null, unitPrice: null, onRequest: true },
        ]}
        selectedIds={[]}
        onToggle={onToggle}
      />,
    );
    expect(screen.getAllByTestId("checkout-assembly-option")).toHaveLength(1);
    expect(screen.getByTestId("checkout-assembly-on-request")).toHaveTextContent("Montagem sob orçamento");
    expect(screen.getByTestId("checkout-assembly-on-request").textContent).not.toContain("€");
    fireEvent.click(screen.getByTestId("checkout-assembly-option"));
    expect(onToggle).toHaveBeenCalledWith("p1", true);
  });

  it("não mostra nada quando a loja não tem montagem", () => {
    const { container } = render(<CheckoutAssemblySection offers={[]} selectedIds={[]} onToggle={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
