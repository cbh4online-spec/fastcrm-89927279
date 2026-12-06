import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildVerifiedProposals, isValidGtin, pageMentionsSku, unsupportedClaims } from "./verify.ts";

const PAGE = `# X-Security **XS-DVR7244-A**

Gravador de vídeo digital 5 em 1 da marca X-Security, com 4 canais BNC e 2 canais IP.

| Canais de vídeo | 4 BNC + 2 IP |
| Peso | 850 g |
| Garantia | 3 anos |
EAN: 8435325463261
Resolução máxima 8 Mpx`;

Deno.test("só passam valores cuja citação existe na página e contém o valor", () => {
  const { proposals, rejected } = buildVerifiedProposals({
    name: { value: "Gravador de vídeo digital 5 em 1", quote: "Gravador de vídeo digital 5 em 1 da marca X-Security" },
    brand: { value: "X-Security", quote: "da marca X-Security" },
    model: { value: "XS-DVR9999", quote: "XS-DVR9999 novo" },
    gtin: { value: "8435325463261", quote: "EAN: 8435325463261" },
    short_description: { value: "O melhor gravador do mercado, líder absoluto", quote: "O melhor gravador do mercado, líder absoluto" },
    warranty_months: { value: 3, quote: "Garantia | 3 anos" },
    weight: { value: 850, unit: "g", quote: "Peso | 850 g" },
    specs: [
      { key: "Canais de vídeo", value: "4 BNC + 2 IP", quote: "Canais de vídeo | 4 BNC + 2 IP" },
      { key: "Resolução", value: "12 Mpx", quote: "Resolução máxima 8 Mpx" },
      { key: "Disco", value: "10 TB", quote: "Suporta disco de 10 TB" },
    ],
  }, PAGE, "https://www.visiotechsecurity.com/pt/p/1", "2026-12-06T00:00:00Z", "XS-DVR7244-A");

  const byKey = Object.fromEntries(proposals.map((p) => [`${p.scope}.${p.key}`, p.value]));
  assertEquals(byKey, {
    "product.name": "Gravador de vídeo digital 5 em 1",
    "product.brand": "X-Security",
    "product.gtin": "8435325463261",
    "product.warranty_months": 36,
    "product.weight": 0.85,
    "spec.Canais de vídeo": "4 BNC + 2 IP",
  });
  assertEquals(rejected.map((r) => r.field).sort(), ["model", "short_description", "spec.Disco", "spec.Resolução"]);
});

Deno.test("o nome nunca pode ser apenas o SKU", () => {
  const { proposals } = buildVerifiedProposals(
    { name: { value: "XS-DVR7244-A", quote: "XS-DVR7244-A" } }, PAGE, "https://x.pt", "2026-12-06T00:00:00Z", "XS-DVR7244-A");
  assertEquals(proposals.length, 0);
});

Deno.test("a página tem de mencionar o SKU", () => {
  assert(pageMentionsSku(PAGE, "xs dvr7244 a"));
  assert(!pageMentionsSku(PAGE, "XS-DVR7322-A"));
});

Deno.test("EAN com dígito de controlo", () => {
  assert(isValidGtin("4006381333931"));
  assert(!isValidGtin("4006381333932"));
});

Deno.test("texto redigido não pode trazer números nem normas novas", () => {
  assertEquals(unsupportedClaims("Gravador com 4 canais e Grau 3", "4 BNC + 2 IP; Grade 3"), []);
  assertEquals(
    unsupportedClaims("Gravador com 4 canais, 16 Mpx e certificação EN 50131", "4 BNC + 2 IP; 8 Mpx").sort(),
    ["16", "50131", "EN50131"],
  );
});
