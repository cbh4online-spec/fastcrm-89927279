import { describe, expect, it } from "vitest";
import {
  decideMarketPrice,
  evaluateKuantoKustaPage,
  isKuantoKustaProductUrl,
  kuantoKustaProductLinks,
  type ReferenceTarget,
  type SourceVerdict,
} from "./marketPriceValidation";

const NOW = Date.parse("2026-12-21T15:00:00Z");
const TARGET: ReferenceTarget = {
  sku: "AJ-HUB2-B",
  barcode: "0856963007767",
  productName: "Ajax Hub 2 preto",
};
const KK_URL =
  "https://www.kuantokusta.pt/p/19738/ajax-central-de-alarme-profissional-aj-hub2-b?queryId=abc";

type Offer = {
  storeName: string;
  storeSlug: string;
  price: number;
  productName?: string;
  lastCheckedAt?: string;
};

function kkPage(
  opts: {
    sku?: string;
    name?: string;
    offers?: Offer[];
    withNextData?: boolean;
    decoyOffers?: unknown[];
    ldOffers?: unknown[];
  } = {},
) {
  const offers: Offer[] = opts.offers ?? [
    {
      storeName: "Castro Electrónica",
      storeSlug: "castro-electronica",
      price: 184.89,
      lastCheckedAt: "2026-12-21T06:29:16.000Z",
    },
    {
      storeName: "Kontrolsat",
      storeSlug: "kontrolsat",
      price: 184.5,
      lastCheckedAt: "2026-12-21T11:31:50.000Z",
    },
    {
      storeName: "Nexatronik",
      storeSlug: "nexatronik",
      price: 182.47,
      lastCheckedAt: "2026-12-21T00:37:35.000Z",
    },
  ];
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: opts.name ?? "Ajax Central de alarme profissional AJ-HUB2-B",
    sku: opts.sku ?? "AJ-HUB2-B",
    gtin13: "0856963007767",
    offers: [
      {
        "@type": "AggregateOffer",
        offerCount: offers.length,
        lowPrice: 182.47,
        highPrice: 257.9,
        priceCurrency: "EUR",
      },
      ...(opts.ldOffers ??
        offers.map((o) => ({
          "@type": "Offer",
          priceCurrency: "EUR",
          price: o.price,
          seller: { "@type": "Organization", name: o.storeName },
        }))),
    ],
  };
  const next = {
    props: {
      pageProps: {
        basePage: {
          recommendations: opts.decoyOffers ?? [],
          product: {
            offers: offers.map((o) => ({
              productName: "",
              productId: 19738,
              ...o,
            })),
          },
        },
      },
    },
  };
  return `<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>
  ${opts.withNextData === false ? "" : `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(next)}</script>`}
  </body></html>`;
}

describe("KuantoKusta", () => {
  it("reconhece fichas de produto e lê os links da pesquisa", () => {
    expect(isKuantoKustaProductUrl(KK_URL)).toBe(true);
    expect(
      isKuantoKustaProductUrl("https://www.kuantokusta.pt/search?q=AJ-HUB2-B"),
    ).toBe(false);
    const links = kuantoKustaProductLinks(
      `<a href="/p/19738/ajax-aj-hub2-b?queryId=1">x</a><a href="/p/19738/ajax-aj-hub2-b">y</a><a href="/p/19714/ajax-aj-hub-b">z</a>`,
    );
    expect(links).toEqual([
      "https://www.kuantokusta.pt/p/19738/ajax-aj-hub2-b",
      "https://www.kuantokusta.pt/p/19714/ajax-aj-hub-b",
    ]);
  });

  it("transforma cada loja listada numa fonte confirmada", () => {
    const vs = evaluateKuantoKustaPage(KK_URL, kkPage(), TARGET, NOW);
    expect(vs).toHaveLength(3);
    expect(
      vs.every((v) => v.status === "accepted" && v.via === "kuantokusta"),
    ).toBe(true);
    expect(vs.map((v) => v.price)).toEqual([184.89, 184.5, 182.47]);
    expect(vs[1]!.host).toBe("Kontrolsat (via KuantoKusta)");
    expect(vs[0]!.url).toBe(
      "https://www.kuantokusta.pt/p/19738/ajax-central-de-alarme-profissional-aj-hub2-b",
    );
  });

  it("usa as ofertas do Schema.org quando não há dados da página", () => {
    const vs = evaluateKuantoKustaPage(
      KK_URL,
      kkPage({ withNextData: false }),
      TARGET,
      NOW,
    );
    expect(vs.filter((v) => v.status === "accepted")).toHaveLength(3);
  });

  it("rejeita a ficha de outro artigo", () => {
    const vs = evaluateKuantoKustaPage(
      KK_URL,
      kkPage({ sku: "AJ-HUB2PLUS-B" }),
      { ...TARGET, barcode: null },
      NOW,
    );
    expect(vs).toHaveLength(1);
    expect(vs[0]!.status).toBe("rejected");
    expect(vs[0]!.reason).toMatch(/outro artigo/);
  });

  it("rejeita preços antigos, packs e a nossa própria loja", () => {
    const vs = evaluateKuantoKustaPage(
      KK_URL,
      kkPage({
        offers: [
          {
            storeName: "Velha",
            storeSlug: "velha",
            price: 150,
            lastCheckedAt: "2026-11-01T00:00:00Z",
          },
          {
            storeName: "Packs",
            storeSlug: "packs",
            price: 300,
            productName: "Pack 2 unidades AJ-HUB2-B",
            lastCheckedAt: "2026-12-21T00:00:00Z",
          },
          {
            storeName: "Vigia Total",
            storeSlug: "vigia-total",
            price: 190,
            lastCheckedAt: "2026-12-21T00:00:00Z",
          },
        ],
      }),
      TARGET,
      NOW,
    );
    expect(vs.map((v) => v.status)).toEqual([
      "rejected",
      "rejected",
      "rejected",
    ]);
    expect(vs[0]!.reason).toMatch(/7 dias/);
    expect(vs[1]!.reason).toMatch(/pack/);
    expect(vs[2]!.reason).toMatch(/própria loja/);
  });

  it("confirma o preço só com lojas do KuantoKusta", () => {
    const vs = evaluateKuantoKustaPage(KK_URL, kkPage(), TARGET, NOW);
    const d = decideMarketPrice({
      verdicts: vs,
      costPrice: 120,
      vatRate: 23,
      minMarginPct: 15,
    });
    expect(d.status).toBe("confirmed");
    expect(d.market!.min).toBe(182.47);
    expect(d.suggestion!.gross).toBe(180.65);
  });

  it("conta uma vez a loja vista no KuantoKusta e no próprio site (vale o site)", () => {
    const kk = evaluateKuantoKustaPage(KK_URL, kkPage(), TARGET, NOW);
    const direct: SourceVerdict = {
      url: "https://www.kontrolsat.pt/aj-hub2-b",
      host: "kontrolsat.pt",
      status: "accepted",
      reason: "SKU exato",
      price: 189.9,
    };
    const d = decideMarketPrice({
      verdicts: [direct, ...kk],
      costPrice: 120,
      vatRate: 23,
      minMarginPct: 15,
    });
    expect(d.accepted).toHaveLength(3);
    expect(d.accepted.map((v) => v.host)).toContain("kontrolsat.pt");
    const kkKontrolsat = d.verdicts.find(
      (v) => v.host === "Kontrolsat (via KuantoKusta)",
    )!;
    expect(kkKontrolsat.status).toBe("rejected");
    expect(kkKontrolsat.reason).toMatch(/próprio site/);
  });
  it("valida cada oferta do Schema.org (usado, quantidade mínima, sem IVA)", () => {
    const seller = (name: string) => ({ "@type": "Organization", name });
    const html = kkPage({
      withNextData: false,
      ldOffers: [
        {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: 150,
          itemCondition: "https://schema.org/UsedCondition",
          seller: seller("Usados"),
        },
        {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: 160,
          eligibleQuantity: { value: 10 },
          seller: seller("Grosso"),
        },
        {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: 170,
          valueAddedTaxIncluded: false,
          seller: seller("SemIVA"),
        },
        {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: 185,
          seller: seller("Boa"),
        },
      ],
    });
    const vs = evaluateKuantoKustaPage(KK_URL, html, TARGET, NOW);
    expect(vs.map((v) => v.status)).toEqual([
      "rejected",
      "rejected",
      "rejected",
      "accepted",
    ]);
    expect(vs[0]!.reason).toMatch(/usado/);
    expect(vs[1]!.reason).toMatch(/várias unidades/);
    expect(vs[2]!.reason).toMatch(/sem IVA/);
  });

  it("ignora listas de ofertas de outras fichas (recomendações)", () => {
    const html = kkPage({
      decoyOffers: [
        {
          storeName: "Different SKU",
          storeSlug: "other",
          price: 99,
          productId: 555,
        },
      ],
    });
    const vs = evaluateKuantoKustaPage(KK_URL, html, TARGET, NOW);
    expect(vs.map((v) => v.host)).not.toContain(
      "Different SKU (via KuantoKusta)",
    );
    expect(vs.filter((v) => v.status === "accepted")).toHaveLength(3);
  });

  it("junta lojas com acentos no nome ao próprio site", () => {
    const kk = evaluateKuantoKustaPage(
      KK_URL,
      kkPage({ withNextData: false }),
      TARGET,
      NOW,
    );
    const direct: SourceVerdict = {
      url: "https://castroelectronica.pt/aj-hub2-b",
      host: "castroelectronica.pt",
      status: "accepted",
      reason: "SKU exato",
      price: 189.9,
    };
    const castro = kk.find((v) => v.host.startsWith("Castro"))!;
    const d = decideMarketPrice({
      verdicts: [direct, castro],
      costPrice: 120,
      vatRate: 23,
      minMarginPct: 15,
    });
    expect(d.status).toBe("not_confirmed");
    expect(d.accepted).toHaveLength(1);
  });
  it("aplica as exclusões do Schema.org às ofertas dos dados da página", () => {
    const html = kkPage({
      ldOffers: [
        {
          "@type": "Offer",
          priceCurrency: "EUR",
          price: 184.5,
          itemCondition: "https://schema.org/UsedCondition",
          seller: { "@type": "Organization", name: "Kontrolsat" },
        },
      ],
    });
    const vs = evaluateKuantoKustaPage(KK_URL, html, TARGET, NOW);
    const k = vs.find((v) => v.host.startsWith("Kontrolsat"))!;
    expect(k.status).toBe("rejected");
    expect(k.reason).toMatch(/usado/);
    expect(vs.filter((v) => v.status === "accepted")).toHaveLength(2);
  });

  it("rejeita a ficha quando o produto declara estado usado", () => {
    const html = kkPage({ withNextData: false }).replace(
      '"gtin13":"0856963007767"',
      '"gtin13":"0856963007767","itemCondition":"https://schema.org/UsedCondition"',
    );
    const vs = evaluateKuantoKustaPage(KK_URL, html, TARGET, NOW);
    expect(vs).toHaveLength(1);
    expect(vs[0]!.status).toBe("rejected");
  });

  it("reconhece a nossa loja num subdomínio configurado", () => {
    const vs = evaluateKuantoKustaPage(
      KK_URL,
      kkPage(),
      { ...TARGET, ownHosts: ["loja.kontrolsat.pt"] },
      NOW,
    );
    const k = vs.find((v) => v.host.startsWith("Kontrolsat"))!;
    expect(k.reason).toMatch(/própria loja/);
  });
  it("rejeita fichas com variantes (ProductGroup)", () => {
    const html = kkPage().replace(
      '"@type":"Product"',
      '"@type":"ProductGroup","variesBy":"color"',
    );
    const vs = evaluateKuantoKustaPage(KK_URL, html, TARGET, NOW);
    expect(vs).toHaveLength(1);
    expect(vs[0]!.reason).toMatch(/variantes/);
  });
});
