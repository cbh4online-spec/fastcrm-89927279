import { describe, expect, it } from "vitest";
import {
  cartShippingWeight,
  describeShippingIssue,
  lineUnitWeightKg,
  priceForWeight,
  quoteStoreShipping,
  type ShippingCartLine,
  type ShippingMethodConfig,
} from "../../../supabase/functions/_shared/storeShipping";

// Formato igual ao das definições reais da loja (escalões 0–2 / 2,01–5 kg,
// zona com preço fixo e escalões ao mesmo tempo), com valores fictícios.
const standard: ShippingMethodConfig = {
  id: "m-standard",
  name: "Standard",
  is_active: true,
  base_price: 3.5,
  free_shipping_threshold: 50,
  estimated_delivery: "1-2 dias úteis",
  sort_order: 0,
  shipping_zones: [
    {
      name: "Portugal Continental",
      countries: ["PT"],
      is_active: true,
      flat_price: 3.9,
      weight_rules: [
        { min_weight: 0, max_weight: 1, price: 3.5 },
        { min_weight: 1.01, max_weight: 5, price: 4.5 },
      ],
    },
    { name: "Espanha", countries: ["ES"], is_active: true, flat_price: 4.9, weight_rules: [] },
  ],
};
const europe: ShippingMethodConfig = {
  id: "m-eu",
  name: "Europa",
  is_active: true,
  base_price: 12,
  free_shipping_threshold: 250,
  estimated_delivery: null,
  sort_order: 1,
  shipping_zones: [
    { name: "Z1", countries: ["FR", "DE"], is_active: true, flat_price: null, weight_rules: [{ min_weight: 0, max_weight: 2, price: 12.9 }] },
  ],
};

const line = (over: Partial<ShippingCartLine> = {}): ShippingCartLine => ({
  productId: "p1",
  name: "Hub",
  quantity: 1,
  weightGrossKg: null,
  weightKg: 0.4,
  requiresShipping: true,
  ...over,
});

describe("peso de envio", () => {
  it("usa o peso bruto c/ embalagem e, sem ele, o peso do produto", () => {
    expect(lineUnitWeightKg({ weightGrossKg: 0.31, weightKg: 0.25 })).toBe(0.31);
    expect(lineUnitWeightKg({ weightGrossKg: null, weightKg: 0.25 })).toBe(0.25);
    expect(lineUnitWeightKg({ weightGrossKg: 0, weightKg: null })).toBeNull();
  });

  it("soma peso × quantidade de vários produtos e ignora subscrições", () => {
    const r = cartShippingWeight([
      line({ productId: "a", quantity: 3, weightKg: 0.4 }),
      line({ productId: "b", quantity: 2, weightGrossKg: 1.25 }),
      line({ productId: "s", quantity: 1, weightKg: null, requiresShipping: false }),
    ]);
    expect(r).toEqual({ totalWeightKg: 3.7, missing: [], requiresShipping: true });
  });

  it("não assume peso: lista os produtos sem peso", () => {
    const r = cartShippingWeight([line(), line({ productId: "x", name: "Sirene", weightKg: null })]);
    expect(r.totalWeightKg).toBeNull();
    expect(r.missing).toEqual([{ productId: "x", name: "Sirene" }]);
  });
});

describe("escalões de peso", () => {
  const rules = [
    { min_weight: 0, max_weight: 2, price: 4.9 },
    { min_weight: 2.01, max_weight: 5, price: 6.5 },
  ];
  it("aplica o escalão certo, incluindo os limites e o intervalo entre 2 e 2,01 kg", () => {
    expect(priceForWeight(rules, 2)).toBe(4.9);
    expect(priceForWeight(rules, 2.005)).toBe(6.5);
    expect(priceForWeight(rules, 5)).toBe(6.5);
  });
  it("acima do último escalão não há tarifa", () => {
    expect(priceForWeight(rules, 5.001)).toBeNull();
  });
});

describe("quoteStoreShipping", () => {
  const base = { methods: [standard, europe], subtotalForFreeShipping: 20 };

  it("PT: os escalões de peso têm prioridade sobre o preço fixo da zona", () => {
    const q = quoteStoreShipping({ ...base, lines: [line({ quantity: 3 })], country: "PT" });
    expect(q.totalWeightKg).toBe(1.2);
    expect(q.options).toEqual([
      expect.objectContaining({ id: "m-standard", price: 4.5, zoneName: "Portugal Continental", freeShippingApplied: false }),
    ]);
    expect(q.issues).toEqual([]);
    expect(q.servedCountries).toEqual(["DE", "ES", "FR", "PT"]);
  });

  it("zona sem escalões usa o preço fixo da zona", () => {
    const q = quoteStoreShipping({ ...base, lines: [line()], country: "es" });
    expect(q.options.map((o) => [o.id, o.price])).toEqual([["m-standard", 4.9]]);
  });

  it("portes grátis quando o valor (já com desconto) atinge o limiar do método", () => {
    const q = quoteStoreShipping({ ...base, lines: [line()], country: "PT", subtotalForFreeShipping: 50 });
    expect(q.options[0]).toMatchObject({ price: 0, freeShippingApplied: true });
  });

  it("falta o destino: pede o país e não calcula", () => {
    const q = quoteStoreShipping({ ...base, lines: [line()], country: "" });
    expect(q.options).toEqual([]);
    expect(q.issues).toEqual([{ code: "missing_destination" }]);
  });

  it("país sem zona configurada não recebe o preço base de um método com zonas", () => {
    const q = quoteStoreShipping({ ...base, lines: [line()], country: "US" });
    expect(q.options).toEqual([]);
    expect(q.issues).toEqual([{ code: "destination_not_served", country: "US" }]);
  });

  it("peso acima das tarifas: indica peso e destino em vez de inventar preço", () => {
    const q = quoteStoreShipping({ ...base, lines: [line({ weightKg: 1.5, quantity: 2 })], country: "FR" });
    expect(q.issues).toEqual([{ code: "no_rate_for_weight", country: "FR", totalWeightKg: 3, methods: ["Europa"] }]);
    expect(describeShippingIssue(q.issues[0])).toContain("3 kg");
  });

  it("produto sem peso bloqueia o cálculo e diz qual é", () => {
    const q = quoteStoreShipping({ ...base, lines: [line({ name: "Teclado", weightKg: null })], country: "PT" });
    expect(q.options).toEqual([]);
    expect(describeShippingIssue(q.issues[0])).toContain("«Teclado»");
  });

  it("preço fixo por zona não precisa do peso dos produtos", () => {
    const q = quoteStoreShipping({ ...base, lines: [line({ name: "Teclado", weightKg: null })], country: "ES" });
    expect(q.issues).toEqual([]);
    expect(q.options).toEqual([expect.objectContaining({ id: "m-standard", price: 4.9 })]);
  });

  it("produto sem peso: só os métodos por escalões ficam de fora", () => {
    const flat: ShippingMethodConfig = {
      ...standard,
      id: "m-flat",
      name: "Fixo",
      free_shipping_threshold: 100,
      shipping_zones: [{ name: "PT", countries: ["PT"], is_active: true, flat_price: 5.9, weight_rules: [] }],
    };
    const q = quoteStoreShipping({ methods: [standard, flat], lines: [line({ weightKg: null })], country: "PT", subtotalForFreeShipping: 120 });
    expect(q.issues).toEqual([]);
    expect(q.options).toEqual([expect.objectContaining({ id: "m-flat", price: 0, freeShippingApplied: true })]);
  });

  it("sem métodos configurados não usa nenhuma tabela por omissão", () => {
    const q = quoteStoreShipping({ methods: [], lines: [line()], country: "PT", subtotalForFreeShipping: 0 });
    expect(q.issues[0]).toEqual({ code: "no_methods" });
  });

  it("método sem zonas aplica o preço base a qualquer destino", () => {
    const pickup: ShippingMethodConfig = { ...standard, id: "m-pick", name: "Recolha", base_price: 0, free_shipping_threshold: null, shipping_zones: [] };
    const q = quoteStoreShipping({ methods: [pickup], lines: [line()], country: "US", subtotalForFreeShipping: 0 });
    expect(q.options).toEqual([expect.objectContaining({ id: "m-pick", price: 0, freeShippingApplied: false })]);
  });

  it("carrinho só com subscrições não precisa de portes", () => {
    const q = quoteStoreShipping({ methods: [], lines: [line({ requiresShipping: false, weightKg: null })], country: null, subtotalForFreeShipping: 0 });
    expect(q.requiresShipping).toBe(false);
    expect(q.issues).toEqual([]);
  });
});
