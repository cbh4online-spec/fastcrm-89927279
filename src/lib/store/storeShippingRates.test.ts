import { describe, expect, it } from "vitest";
import {
  advertisedFreeShipping,
  cheapestTransport,
  priceMethod,
  quoteStoreShipping,
  type ShippingMethodConfig,
  type ShippingZoneConfig,
} from "@/lib/store/storeShipping";

const zone = (over: Partial<ShippingZoneConfig> = {}): ShippingZoneConfig => ({
  name: "Continente",
  countries: ["PT"],
  weight_rules: [
    { min_weight: 0, max_weight: 2, price: 9.35 },
    { min_weight: 2.001, max_weight: 5, price: 14.05 },
  ],
  flat_price: null,
  is_active: true,
  postal_codes: ["1000-8999"],
  ...over,
});
const method = (
  over: Partial<ShippingMethodConfig> = {},
): ShippingMethodConfig => ({
  id: "m1",
  name: "Envio Portugal Continental",
  is_active: true,
  base_price: 5.9,
  free_shipping_threshold: 100,
  estimated_delivery: "3 dias úteis",
  service_type: "transport",
  shipping_zones: [zone()],
  ...over,
});

describe("preço fixo e escalões de peso na mesma zona", () => {
  const both = method({ shipping_zones: [zone({ flat_price: 10 })] });

  it("o escalão tem prioridade dentro dos pesos configurados", () => {
    expect(priceMethod(both, "PT", 1, "1000-001")).toMatchObject({
      status: "ok",
      price: 9.35,
    });
  });
  it("fora dos escalões cobra o preço fixo em vez de o método desaparecer", () => {
    expect(priceMethod(both, "PT", 55.2, "1000-001")).toMatchObject({
      status: "ok",
      price: 10,
    });
  });
  it("sem preço fixo continua sem tarifa acima do último escalão", () => {
    expect(priceMethod(method(), "PT", 31, "1000-001")).toEqual({
      status: "no_rate",
    });
  });
});

describe("portes grátis", () => {
  const price = (subtotal: number) =>
    quoteStoreShipping({
      methods: [method()],
      lines: [
        {
          productId: "p",
          name: "P",
          quantity: 1,
          weightGrossKg: 1,
          weightKg: null,
          requiresShipping: true,
        },
      ],
      country: "PT",
      postalCode: "1000-001",
      subtotalForFreeShipping: subtotal,
    }).options[0]!.price;

  it("aplicam-se a partir do limiar, inclusive", () => {
    expect([price(99.99), price(100)]).toEqual([9.35, 0]);
    // Somas com casas decimais (99,99999999999999) contam como 100 €.
    expect(price(99.99999999999999)).toBe(0);
  });
  it("anuncia o limiar do transporte, nunca o da montagem ou de métodos restritos", () => {
    expect(
      advertisedFreeShipping([
        method(),
        method({
          name: "Montagem",
          service_type: "assembly",
          free_shipping_threshold: 10,
        }),
        method({
          name: "Só cabos",
          free_shipping_threshold: 20,
          applies_to: { category_ids: ["c"] },
        }),
        method({ name: "Ilhas", free_shipping_threshold: null }),
      ]),
    ).toEqual({ threshold: 100, methodName: "Envio Portugal Continental" });
    expect(
      advertisedFreeShipping([method({ free_shipping_threshold: 0 })]),
    ).toBeNull();
  });
});

it("cheapestTransport ignora a recolha", () => {
  expect(
    cheapestTransport([
      { price: 0, serviceType: "pickup" },
      { price: 9.35, serviceType: "transport" },
    ])?.price,
  ).toBe(9.35);
  expect(cheapestTransport([])).toBeNull();
});
