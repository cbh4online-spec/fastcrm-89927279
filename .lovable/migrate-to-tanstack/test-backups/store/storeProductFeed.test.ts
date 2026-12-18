import { describe, expect, it } from "vitest";
import {
  buildProductFeedXml,
  defaultGoogleCategoryForStore,
  feedShippingPt,
  googleProductCategory,
  isValidGtin,
  normalizeBrand,
  type FeedProduct,
} from "../../../supabase/functions/_shared/storeProductFeed";
import type { ShippingMethodConfig } from "../../../supabase/functions/_shared/storeShipping";

const continente: ShippingMethodConfig = {
  id: "m1",
  name: "Envio Portugal Continental",
  is_active: true,
  base_price: 0,
  free_shipping_threshold: 100,
  estimated_delivery: null,
  service_type: "transport",
  shipping_zones: [
    {
      name: "Continente",
      countries: ["PT"],
      postal_codes: ["1000-8999"],
      flat_price: null,
      is_active: true,
      weight_rules: [
        { min_weight: 0, max_weight: 2, price: 9.35 },
        { min_weight: 2.01, max_weight: 5, price: 14.05 },
      ],
    },
  ],
};
const ilhas: ShippingMethodConfig = {
  ...continente,
  id: "m2",
  name: "Envio Madeira e Açores",
  free_shipping_threshold: null,
  shipping_zones: [{ ...continente.shipping_zones![0], name: "Ilhas", postal_codes: ["9000-9999"], weight_rules: [{ min_weight: 0, max_weight: 2, price: 18.19 }] }],
};

const base: FeedProduct = {
  id: "p1",
  name: "Hub 2 Ajax",
  short_description: "Central de alarme sem fios",
  base_price: 189.9,
  sku: "HUB2",
  brand: "Ajax Systems",
  gtin: "8435325498256",
  category: "Centrais de alarme",
  images: ["https://x/a.jpg", "https://x/b.jpg"],
  stock_status: "available",
  store_slug: "hub-2",
  weight: 0.4,
};

const build = (products: FeedProduct[], methods: ShippingMethodConfig[] = [continente, ilhas]) =>
  buildProductFeedXml({
    slug: "ajax",
    settings: { workspace_id: "w", store_name: "Vigia Total", custom_domain: "https://VigiaTotal.com/", hide_out_of_stock: true },
    products,
    categories: [],
    shippingMethods: methods,
  });

describe("storeProductFeed", () => {
  it("valida o dígito de controlo do GTIN", () => {
    expect(isValidGtin("8435325498256")).toBe(true);
    expect(isValidGtin("8435325498257")).toBe(false);
    expect(isValidGtin("202504300082")).toBe(false);
    expect(isValidGtin("12345")).toBe(false);
    expect(isValidGtin("0000000000000")).toBe(false);
    expect(isValidGtin(null)).toBe(false);
  });

  it("normaliza marcas em maiúsculas", () => {
    expect(normalizeBrand("HIKVISION")).toBe("Hikvision");
    expect(normalizeBrand("Hikvision")).toBe("Hikvision");
    expect(normalizeBrand("AKUVOX")).toBe("Akuvox");
    expect(normalizeBrand("TVT")).toBe("TVT");
    expect(normalizeBrand("Ajax Systems")).toBe("Ajax Systems");
    expect(normalizeBrand("  ")).toBe("");
  });

  it("mapeia categorias da loja para a taxonomia Google", () => {
    expect(googleProductCategory("Câmaras bullet", "")).toBe("Cameras & Optics > Cameras > Surveillance Cameras");
    expect(googleProductCategory("Gravadores NVR", "")).toBe("Home & Garden > Business & Home Security > Security Monitors & Recorders");
    expect(googleProductCategory("Detetores de fumo", "")).toBe("Home & Garden > Flood, Fire & Gas Safety");
    expect(googleProductCategory("Centrais de alarme", "")).toBe("Home & Garden > Business & Home Security > Home Alarm Systems");
    expect(googleProductCategory("Videoporteiros", "")).toBe("Electronics > Communications > Intercoms");
    expect(googleProductCategory(null, "Detetor de movimento MotionProtect")).toBe(
      "Home & Garden > Business & Home Security > Security System Sensors",
    );
    expect(googleProductCategory("Acessórios", "Suporte de parede")).toBeNull();
    expect(googleProductCategory("Camas", "Cama Estofada Concept")).toBeNull();
    expect(googleProductCategory("Suportes de parede", "Suporte")).toBeNull();
    expect(googleProductCategory(null, "Suporte de parede para DS-2CD2143G2-I")).toBeNull();
    expect(googleProductCategory("Cabos de rede", "")).toBe("Electronics > Electronics Accessories > Cables");
    expect(googleProductCategory("Equipamento de rede", "")).toBe("Electronics > Networking");
  });

  it("categoria geral de segurança só em lojas de segurança", () => {
    const seguranca = [{ category: "Câmaras dome", name: "" }, { category: "Sirenes", name: "" }, { category: "Racks", name: "" }];
    expect(defaultGoogleCategoryForStore(seguranca)).toBe("Home & Garden > Business & Home Security");
    const moveis = [{ category: "Camas", name: "" }, { category: "Sofás", name: "" }, { category: "Monitores", name: "" }];
    expect(defaultGoogleCategoryForStore(moveis)).toBeNull();
    const { xml } = build([{ ...base, category: "Camas", name: "Cama" }]);
    expect(xml).not.toContain("google_product_category");
  });

  it("portes do Continente com o mesmo motor do checkout", () => {
    const p = { id: "p", name: "X" };
    expect(feedShippingPt([continente, ilhas], { ...p, weight: 0.4 }, 50)).toEqual({ price: 9.35, service: "Envio Portugal Continental" });
    expect(feedShippingPt([continente, ilhas], { ...p, weight: 3 }, 50)?.price).toBe(14.05);
    expect(feedShippingPt([continente, ilhas], { ...p, weight: 0.4 }, 150)).toEqual({ price: 0, service: "Envio Portugal Continental" });
    // Como no checkout: sem peso não há tarifa, mesmo acima do limiar.
    expect(feedShippingPt([continente, ilhas], { ...p, weight: null }, 150)).toBeNull();
    expect(feedShippingPt([continente], { ...p, weight: 40 }, 50)).toBeNull();
  });

  it("um método só das ilhas com portes grátis não conta para o Continente", () => {
    const ilhasGratis = { ...ilhas, free_shipping_threshold: 100 };
    expect(feedShippingPt([ilhasGratis], { id: "p", name: "X", weight: 0.4 }, 150)).toBeNull();
    expect(feedShippingPt([continente, { ...ilhasGratis, free_shipping_threshold: 10 }], { id: "p", name: "X", weight: 3 }, 50)?.price).toBe(14.05);
  });

  it("respeita os métodos restritos a outras categorias", () => {
    const soCamaras: ShippingMethodConfig = {
      ...continente,
      id: "m3",
      name: "Barato só câmaras",
      applies_to: { category_ids: ["cat-camaras"] },
      shipping_zones: [{ ...continente.shipping_zones![0], weight_rules: [{ min_weight: 0, max_weight: 2, price: 1 }] }],
    };
    const p = { id: "p", name: "X", weight: 0.4 };
    expect(feedShippingPt([continente, soCamaras], { ...p, store_category_id: "cat-alarmes" }, 50)?.price).toBe(9.35);
    expect(feedShippingPt([continente, soCamaras], { ...p, store_category_id: "cat-camaras" }, 50)?.price).toBe(1);
  });

  it("usa a disponibilidade da ficha para escolher o método, como o checkout", () => {
    const soStock: ShippingMethodConfig = {
      ...continente,
      id: "m4",
      name: "Barato só em stock",
      applies_to: { availability_modes: ["in_stock"] },
      shipping_zones: [{ ...continente.shipping_zones![0], weight_rules: [{ min_weight: 0, max_weight: 2, price: 1 }] }],
    };
    const porEncomenda: ShippingMethodConfig = { ...continente, id: "m5", name: "Por encomenda", applies_to: { availability_modes: ["made_to_order"] } };
    const p = { id: "p", name: "X", weight: 0.4 };
    expect(feedShippingPt([soStock, porEncomenda], p, 50)?.price).toBe(1);
    expect(feedShippingPt([soStock, porEncomenda], { ...p, store_availability: { mode: "made_to_order" } }, 50)).toEqual({
      price: 9.35,
      service: "Por encomenda",
    });
  });

  it("gera o item com os campos exigidos pelo Google e pelo Meta", () => {
    const { xml, itemCount } = build([base]);
    expect(itemCount).toBe(1);
    expect(xml).toContain("<g:link>https://vigiatotal.com/store/ajax/product/hub-2</g:link>");
    expect(xml).toContain("<g:price>189.90 EUR</g:price>");
    expect(xml).toContain("<g:brand>Ajax Systems</g:brand>");
    expect(xml).toContain("<g:gtin>8435325498256</g:gtin>");
    expect(xml).toContain("<g:google_product_category>Home &amp; Garden &gt; Business &amp; Home Security &gt; Home Alarm Systems</g:google_product_category>");
    expect(xml).toContain("<g:shipping_weight>0.4 kg</g:shipping_weight>");
    expect(xml).toContain("<g:shipping><g:country>PT</g:country><g:service>Envio Portugal Continental</g:service><g:price>0.00 EUR</g:price></g:shipping>");
    expect(xml).not.toContain("identifier_exists");
  });

  it("não usa o nome da loja como marca nem GTIN inválido", () => {
    const { xml } = build([{ ...base, brand: null, gtin: "202504300082", sku: null, mpn: null }]);
    expect(xml).not.toContain("<g:brand>");
    expect(xml).not.toContain("Vigia Total</g:brand>");
    expect(xml).not.toContain("<g:gtin>");
    expect(xml).toContain("<g:identifier_exists>no</g:identifier_exists>");
  });

  it("deixa fora os produtos sem stock quando a loja os esconde", () => {
    const { itemCount } = build([base, { ...base, id: "p2", sku: "X", stock_status: "out_of_stock" }]);
    expect(itemCount).toBe(1);
  });
});
