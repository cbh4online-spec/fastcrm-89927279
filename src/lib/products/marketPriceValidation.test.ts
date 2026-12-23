import { describe, expect, it } from "vitest";
import {
  checkVat,
  decideMarketPrice,
  evaluateSourcePage,
  excludedHostReason,
  hasUsableReference,
  referencePattern,
  storeKey,
  type ReferenceTarget,
  type SourceVerdict,
} from "./marketPriceValidation";

const TARGET: ReferenceTarget = { sku: "DS-2CD2143G2-I", barcode: "6941264098436", productName: "Câmara IP 4MP" };

function page(opts: { ld?: unknown | unknown[]; text?: string | undefined }) {
  const blocks = (Array.isArray(opts.ld) ? opts.ld : opts.ld ? [opts.ld] : [])
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`)
    .join("\n");
  return `<html><head>${blocks}</head><body><h1>Produto</h1><p>${opts.text ?? ""}</p></body></html>`;
}

function product(extra: Record<string, unknown> = {}, offer: Record<string, unknown> = {}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Hikvision DS-2CD2143G2-I Câmara IP 4MP",
    sku: "DS-2CD2143G2-I",
    offers: { "@type": "Offer", price: "129.90", priceCurrency: "EUR", itemCondition: "https://schema.org/NewCondition", ...offer },
    ...extra,
  };
}

const URL_A = "https://www.loja-a.pt/camara-ds-2cd2143g2-i";

describe("referência exata", () => {
  it("não aceita códigos mais longos nem prefixados (variantes)", () => {
    const re = referencePattern("DS-2CD2143G2-I")!;
    expect(re.test("Ref.: DS-2CD2143G2-I.")).toBe(true);
    expect(re.test("ds 2cd2143g2 i")).toBe(true);
    expect(re.test("DS-2CD2143G2-IS")).toBe(false);
    expect(re.test("DS-2CD2143G2-I-W")).toBe(false);
    expect(re.test("XDS-2CD2143G2-I")).toBe(false);
  });

  it("recusa referências demasiado curtas para pesquisar", () => {
    expect(hasUsableReference({ sku: "A1", barcode: null, productName: "x" })).toBe(false);
    expect(hasUsableReference({ sku: "A1", barcode: "5601234567890", productName: "x" })).toBe(true);
  });
});

describe("páginas com referência errada ou sem referência", () => {
  it("rejeita a página quando os dados estruturados descrevem outro SKU", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: product({ sku: "DS-2CD2143G2-IS" }), text: "Todos os preços incluem IVA." }), TARGET);
    expect(v.status).toBe("rejected");
    expect(v.reason).toContain("outro artigo");
  });

  it("rejeita a variante cujo nome contém a referência mas o SKU é outro", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({ name: "DS-2CD2143G2-I (versão IS)", sku: "DS-2CD2143G2-IS" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("rejeita a página sem a referência e nunca usa o preço como alternativa", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: { "@type": "Product", name: "Câmara IP 4MP", offers: { price: "50", priceCurrency: "EUR" } }, text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
    expect(v.price).toBeUndefined();
  });

  it("rejeita a página que só menciona a referência no texto, sem dados de produto", () => {
    const v = evaluateSourcePage(URL_A, page({ text: "DS-2CD2143G2-I por 99,00 € IVA incluído" }), TARGET);
    expect(v.status).toBe("rejected");
    expect(v.price).toBeUndefined();
  });

  it("aceita pelo código de barras exato", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({ sku: "LOJA-123", gtin13: "6941264098436" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("accepted");
    expect(v.matched_by).toBe("barcode");
  });

  it("rejeita a nossa própria loja, comparadores e PDFs", () => {
    expect(excludedHostReason("https://vigiatotal.com/produto/x")).toBeTruthy();
    expect(excludedHostReason("https://fastcrm.metodopare.ai/store/ajax/p/1")).toBeTruthy();
    expect(excludedHostReason("https://www.kuantokusta.pt/p/123")).toBeTruthy();
    expect(excludedHostReason("https://loja.pt/tabela-precos.pdf")).toBeTruthy();
    expect(excludedHostReason(URL_A)).toBeNull();
  });
});

describe("IVA", () => {
  it("aceita quando a página confirma IVA incluído", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: product(), text: "129,90 € IVA incluído" }), TARGET);
    expect(v.status).toBe("accepted");
    expect(v.price).toBe(129.9);
    expect(v.vat_included).toBe(true);
  });

  it("aceita quando os dados estruturados declaram valueAddedTaxIncluded", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { priceSpecification: { "@type": "UnitPriceSpecification", price: "129.90", priceCurrency: "EUR", valueAddedTaxIncluded: true } }) }),
      TARGET,
    );
    expect(v.status).toBe("accepted");
  });

  it("marca como não validado quando a página não diz se inclui IVA", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: product(), text: "Envio grátis" }), TARGET);
    expect(v.status).toBe("unverified");
    expect(v.reason).toMatch(/^Não validado/);
  });

  it("rejeita preços sem IVA (distribuidor)", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: product(), text: "129,90 € s/IVA" }), TARGET);
    expect(v.status).toBe("rejected");
    expect(v.vat_included).toBe(false);
  });

  it("não decide quando a página mostra preços com e sem IVA", () => {
    expect(checkVat(null, "Preço c/ IVA 129,90 € — 105,61 € sem IVA").included).toBeNull();
    expect(checkVat(false, "IVA incluído").included).toBe(false);
  });
});

describe("variantes, packs, usados, intervalos e preços de tabela", () => {
  it("rejeita intervalos (AggregateOffer)", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { "@type": "AggregateOffer", price: undefined, lowPrice: "99", highPrice: "149" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
    expect(v.reason).toContain("agregada");
  });

  it("rejeita várias ofertas com preços diferentes", () => {
    const ld = product();
    (ld as Record<string, unknown>)["offers"] = [
      { "@type": "Offer", price: "129.90", priceCurrency: "EUR" },
      { "@type": "Offer", price: "139.90", priceCurrency: "EUR" },
    ];
    const v = evaluateSourcePage(URL_A, page({ ld, text: "Todos os preços incluem IVA." }), TARGET);
    expect(v.status).toBe("rejected");
  });

  it("rejeita ProductGroup com variantes", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({ "@type": "ProductGroup", productGroupID: "x" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
    expect(v.reason).toContain("variantes");
  });

  it("rejeita packs e usados", () => {
    const pack = evaluateSourcePage(URL_A, page({ ld: product({ name: "Pack 4 câmaras DS-2CD2143G2-I" }), text: "Todos os preços incluem IVA." }), TARGET);
    expect(pack.status).toBe("rejected");
    const used = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { itemCondition: "https://schema.org/UsedCondition" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(used.status).toBe("rejected");
  });

  it("rejeita acessórios identificados só pelo nome", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: { "@type": "Product", name: "Suporte de parede para DS-2CD2143G2-I", offers: { price: "9.90", priceCurrency: "EUR" } }, text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("ignora o preço de tabela (ListPrice) e usa o preço de venda", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          price: "119.00",
          priceSpecification: [{ "@type": "UnitPriceSpecification", priceType: "https://schema.org/ListPrice", price: "159.00", priceCurrency: "EUR" }],
        }),
        text: "Todos os preços incluem IVA.",
      }),
      TARGET,
    );
    expect(v.status).toBe("accepted");
    expect(v.price).toBe(119);
  });
});

describe("dados estruturados ambíguos", () => {
  it("exige moeda EUR declarada", () => {
    const noCur = evaluateSourcePage(URL_A, page({ ld: product({}, { priceCurrency: undefined }), text: "Todos os preços incluem IVA." }), TARGET);
    expect(noCur.status).toBe("rejected");
    const usd = evaluateSourcePage(URL_A, page({ ld: product({}, { priceCurrency: "USD" }), text: "Todos os preços incluem IVA." }), TARGET);
    expect(usd.status).toBe("rejected");
  });

  it("não escolhe o menor preço de outros objetos da página (relacionados, acessórios)", () => {
    const related = { "@type": "Product", name: "Suporte", sku: "DS-1280ZJ-XS", offers: { price: "7.50", priceCurrency: "EUR" } };
    const v = evaluateSourcePage(URL_A, page({ ld: [product(), related], text: "Todos os preços incluem IVA." }), TARGET);
    expect(v.status).toBe("accepted");
    expect(v.price).toBe(129.9);
  });

  it("rejeita duas fichas com a mesma referência e preços diferentes", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: [product(), product({}, { price: "99.00" })], text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
    expect(v.reason).toContain("ambíguos");
  });

  it("procura o produto dentro de @graph", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage" }, product()] }, text: "Todos os preços incluem IVA." }), TARGET);
    expect(v.status).toBe("accepted");
  });
});

describe("decisão e preço sugerido", () => {
  const acc = (host: string, price: number): SourceVerdict => ({
    url: `https://${host}/p`,
    host,
    status: "accepted",
    reason: "ok",
    price,
    vat_included: true,
  });

  it("sem evidência suficiente: «Preço não confirmado» e nenhuma sugestão", () => {
    const d = decideMarketPrice({ verdicts: [acc("a.pt", 120)], costPrice: 60, vatRate: 23, minMarginPct: 15 });
    expect(d.status).toBe("not_confirmed");
    expect(d.suggestion).toBeUndefined();
    expect(d.summary).toContain("Preço não confirmado");
  });

  it("resultados não validados nunca entram no cálculo", () => {
    const unverified: SourceVerdict = { ...acc("c.pt", 50), status: "unverified", reason: "Não validado" };
    const d = decideMarketPrice({ verdicts: [acc("a.pt", 120), acc("b.pt", 130), unverified], costPrice: null, vatRate: 23, minMarginPct: 15 });
    expect(d.status).toBe("confirmed");
    expect(d.market!.min).toBe(120);
    expect(d.suggestion!.gross).toBe(118.8);
  });

  it("mesma loja conta uma vez", () => {
    const d = decideMarketPrice({ verdicts: [acc("a.pt", 120), { ...acc("a.pt", 120), url: "https://a.pt/q" }], costPrice: null, vatRate: 23, minMarginPct: 15 });
    expect(d.status).toBe("not_confirmed");
  });

  it("trava na margem mínima e distingue o preço encontrado do sugerido", () => {
    const d = decideMarketPrice({ verdicts: [acc("a.pt", 100), acc("b.pt", 110)], costPrice: 80, vatRate: 23, minMarginPct: 15 });
    expect(d.market!.min).toBe(100);
    expect(d.suggestion!.marginBlocked).toBe(true);
    expect(d.suggestion!.net).toBe(94.12);
    expect(d.suggestion!.gross).toBe(115.77);
  });

  it("rejeita preços incoerentes com o custo", () => {
    const d = decideMarketPrice({ verdicts: [acc("a.pt", 120), acc("b.pt", 792000)], costPrice: 15, vatRate: 23, minMarginPct: 15 });
    expect(d.verdicts.find((v) => v.host === "b.pt")!.status).toBe("rejected");
    expect(d.status).toBe("not_confirmed");
  });
});

describe("revisão: condição do produto e especificações de preço", () => {
  it("rejeita itemCondition usado declarado no Product", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({ itemCondition: "https://schema.org/UsedCondition" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("rejeita várias especificações com valores diferentes", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          price: undefined,
          priceSpecification: [
            { "@type": "UnitPriceSpecification", price: "80", priceCurrency: "EUR" },
            { "@type": "UnitPriceSpecification", price: "100", priceCurrency: "EUR" },
          ],
        }),
        text: "Todos os preços incluem IVA.",
      }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("não usa o IVA de uma especificação com outro valor para confirmar o preço", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          price: "100",
          priceSpecification: { "@type": "UnitPriceSpecification", price: "123", priceCurrency: "EUR", valueAddedTaxIncluded: true },
        }),
      }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("rejeita indicações de IVA contraditórias para o mesmo valor", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          valueAddedTaxIncluded: false,
          priceSpecification: { "@type": "UnitPriceSpecification", price: "129.90", priceCurrency: "EUR", valueAddedTaxIncluded: true },
        }),
      }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });
});

describe("revisão: GTIN-8 com zero à esquerda e IVA entre fichas", () => {
  it("aceita um GTIN-8 que começa por zero", () => {
    const t: ReferenceTarget = { sku: null, barcode: "01234565", productName: "Sensor" };
    expect(hasUsableReference(t)).toBe(true);
    const v = evaluateSourcePage(URL_A, page({ ld: product({ sku: undefined, gtin8: "01234565" }), text: "Todos os preços incluem IVA." }), t);
    expect(v.status).toBe("accepted");
  });

  it("rejeita fichas com o mesmo preço mas IVA contraditório, em qualquer ordem", () => {
    const a = product({}, { price: "100", valueAddedTaxIncluded: true });
    const b = product({}, { price: "100", valueAddedTaxIncluded: false });
    expect(evaluateSourcePage(URL_A, page({ ld: [a, b] }), TARGET).status).toBe("rejected");
    expect(evaluateSourcePage(URL_A, page({ ld: [b, a] }), TARGET).status).toBe("rejected");
  });
});

describe("revisão: quantidades mínimas, subdomínios e usados em packs", () => {
  it("rejeita ofertas com compra mínima de várias unidades", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { eligibleQuantity: { "@type": "QuantitativeValue", minValue: 10 } }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });

  it("conta subdomínios da mesma loja uma só vez, mas não lojas de plataformas", () => {
    const mk = (host: string, price: number): SourceVerdict => ({ url: `https://${host}/p`, host, status: "accepted", reason: "ok", price, vat_included: true });
    expect(storeKey("pt.example-shop.com")).toBe(storeKey("es.example-shop.com"));
    expect(storeKey("loja.com.pt")).toBe("loja.com.pt");
    expect(storeKey("a.myshopify.com")).not.toBe(storeKey("b.myshopify.com"));
    const d = decideMarketPrice({ verdicts: [mk("pt.example-shop.com", 100), mk("es.example-shop.com", 100)], costPrice: null, vatRate: 23, minMarginPct: 15 });
    expect(d.status).toBe("not_confirmed");
  });

  it("rejeita recondicionados mesmo quando o nosso artigo é um pack", () => {
    const t: ReferenceTarget = { ...TARGET, productName: "Pack 2 câmaras IP" };
    const v = evaluateSourcePage(URL_A, page({ ld: product({ name: "Câmara IP recondicionada" }), text: "Todos os preços incluem IVA." }), t);
    expect(v.status).toBe("rejected");
  });
});

describe("revisão: ofertas agregadas", () => {
  it("rejeita AggregateOffer mesmo com preço mínimo igual ao máximo", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          "@type": "AggregateOffer",
          price: undefined,
          lowPrice: "100",
          highPrice: "100",
          offers: [{ "@type": "Offer", price: "100", priceCurrency: "EUR", itemCondition: "https://schema.org/UsedCondition" }],
        }),
        text: "Todos os preços incluem IVA.",
      }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });
});

describe("revisão: nomes de todas as fichas", () => {
  it("rejeita quando uma segunda ficha com a referência é recondicionada, em qualquer ordem", () => {
    const a = product();
    const b = product({ name: "Câmara IP recondicionada" });
    expect(evaluateSourcePage(URL_A, page({ ld: [a, b], text: "Todos os preços incluem IVA." }), TARGET).status).toBe("rejected");
    expect(evaluateSourcePage(URL_A, page({ ld: [b, a], text: "Todos os preços incluem IVA." }), TARGET).status).toBe("rejected");
  });
});

describe("revisão: domínio próprio, usados em inglês, aluguer e IVA junto do preço", () => {
  it("exclui o domínio próprio configurado no workspace", () => {
    expect(excludedHostReason("https://loja.minhamarca.pt/p/1", ["minhamarca.pt"])).toBeTruthy();
    const v = evaluateSourcePage("https://www.minhamarca.pt/p", page({ ld: product(), text: "Todos os preços incluem IVA." }), { ...TARGET, ownHosts: ["minhamarca.pt"] });
    expect(v.status).toBe("rejected");
  });

  it("rejeita nomes «Used»", () => {
    const v = evaluateSourcePage(URL_A, page({ ld: product({ name: "Used Hikvision DS-2CD2143G2-I camera" }), text: "Todos os preços incluem IVA." }), TARGET);
    expect(v.status).toBe("rejected");
  });

  it("rejeita aluguer e preços periódicos", () => {
    const lease = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { businessFunction: "http://purl.org/goodrelations/v1#LeaseOut" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(lease.status).toBe("rejected");
    const monthly = evaluateSourcePage(
      URL_A,
      page({
        ld: product({}, {
          price: undefined,
          priceSpecification: { "@type": "UnitPriceSpecification", price: "10", priceCurrency: "EUR", billingDuration: "P1M", valueAddedTaxIncluded: true },
        }),
      }),
      TARGET,
    );
    expect(monthly.status).toBe("rejected");
  });

  it("não usa «IVA incluído» que acompanha outro preço", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { price: "100" }), text: "Preço base: 100 €. PVP: 123 € IVA incluído." }),
      TARGET,
    );
    expect(v.status).toBe("unverified");
  });

  it("aceita «IVA incluído» junto do próprio preço ou declaração geral da loja", () => {
    expect(checkVat(null, "Preço: 129,90 € IVA incluído", 129.9).included).toBe(true);
    expect(checkVat(null, "Câmara 1.299,00 € (IVA incl.)", 1299).included).toBe(true);
    expect(checkVat(null, "Câmara 99 €. Todos os preços incluem IVA.", 99).included).toBe(true);
    expect(checkVat(null, "Câmara 99 €. Portes grátis.", 99).included).toBeNull();
  });
});

describe("revisão: validade do preço", () => {
  it("rejeita ofertas com validade terminada", () => {
    const v = evaluateSourcePage(
      URL_A,
      page({ ld: product({}, { priceValidUntil: "2020-01-01" }), text: "Todos os preços incluem IVA." }),
      TARGET,
    );
    expect(v.status).toBe("rejected");
  });
});
