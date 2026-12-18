import { describe, expect, it } from "vitest";
import {
  describeShippingIssue,
  isValidPtPostalCode,
  postalCodeMatches,
  quoteStoreShipping,
  shippingPostalCheck,
  type ShippingCartLine,
  type ShippingMethodConfig,
} from "../../../supabase/functions/_shared/storeShipping";

// Continente e ilhas são ambos «PT»: as ilhas distinguem-se pelo código postal (9000-9999).
const ctt: ShippingMethodConfig = {
  id: "m-ctt",
  name: "Envio CTT",
  is_active: true,
  base_price: 0,
  free_shipping_threshold: 100,
  estimated_delivery: "2 dias úteis",
  sort_order: 0,
  shipping_zones: [
    {
      name: "Portugal Continental",
      countries: ["PT"],
      is_active: true,
      flat_price: null,
      weight_rules: [
        { min_weight: 0, max_weight: 2, price: 9.35 },
        { min_weight: 2.001, max_weight: 5, price: 14.05 },
      ],
    },
    {
      name: "Madeira e Açores",
      countries: ["PT"],
      postal_codes: ["9000-9999"],
      is_active: true,
      flat_price: null,
      weight_rules: [
        { min_weight: 0, max_weight: 2, price: 18.19 },
        { min_weight: 2.001, max_weight: 5, price: 26.06 },
      ],
    },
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

const quote = (postalCode: string | null, lines = [line()], subtotal = 10) =>
  quoteStoreShipping({ methods: [ctt], lines, country: "PT", postalCode, subtotalForFreeShipping: subtotal });

describe("códigos postais", () => {
  it("intervalos e prefixos", () => {
    expect(postalCodeMatches("9000-018", "9000-9999")).toBe(true);
    expect(postalCodeMatches("9500-150", "9000-9999")).toBe(true);
    expect(postalCodeMatches("2785-064", "9000-9999")).toBe(false);
    expect(postalCodeMatches("9760-400", "9")).toBe(true);
    expect(postalCodeMatches("", "9")).toBe(false);
    expect(isValidPtPostalCode("2785-064")).toBe(true);
    expect(isValidPtPostalCode("2785064")).toBe(true);
    expect(isValidPtPostalCode("2785")).toBe(false);
  });

  it("sem código postal pede-o antes de mostrar portes", () => {
    const q = quote(null);
    expect(q.options).toEqual([]);
    expect(q.issues).toEqual([{ code: "missing_postal_code", country: "PT" }]);
    expect(q.postalCodeCountries).toEqual(["PT"]);
    expect(describeShippingIssue(q.issues[0])).toMatch(/código postal/);
  });

  it("Continente e ilhas com preços diferentes, pelo peso total", () => {
    expect(quote("2785-064").options[0]).toMatchObject({ price: 9.35, zoneName: "Portugal Continental" });
    expect(quote("9500-150").options[0]).toMatchObject({ price: 18.19, zoneName: "Madeira e Açores" });
    // 6 × 0,4 kg = 2,4 kg → 2.º escalão
    expect(quote("9000-018", [line({ quantity: 6 })]).options[0]).toMatchObject({ price: 26.06 });
  });

  it("zona sem códigos postais continua a servir o país todo", () => {
    const simple: ShippingMethodConfig = { ...ctt, shipping_zones: [ctt.shipping_zones![0]] };
    const q = quoteStoreShipping({ methods: [simple], lines: [line()], country: "PT", postalCode: null, subtotalForFreeShipping: 10 });
    expect(q.options[0]).toMatchObject({ price: 9.35 });
    expect(q.postalCodeCountries).toEqual([]);
  });

  it("compara o código postal dos portes com a morada do pagamento", () => {
    expect(shippingPostalCheck("2785-064", "2785-064")).toEqual({ quoted_postal_code: "2785-064" });
    expect(shippingPostalCheck("2785-064", "9000-018")).toEqual({ quoted_postal_code: "2785-064", postal_code_mismatch: true });
    expect(shippingPostalCheck("", "9000-018")).toEqual({});
  });
});
