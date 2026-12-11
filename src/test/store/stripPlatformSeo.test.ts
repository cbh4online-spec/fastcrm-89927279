import { describe, expect, it } from "vitest";
import { stripPlatformSeoTags } from "@/components/store/storefront/useStripPlatformSeo";

describe("stripPlatformSeoTags", () => {
  it("retira só os metadados estáticos do FastCRM e mantém os do Helmet", () => {
    document.head.innerHTML = `
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width" />
      <meta name="description" content="FastCRM" />
      <meta property="og:title" content="FastCRM" />
      <meta name="twitter:title" content="FastCRM" />
      <script type="application/ld+json">{"@type":"SoftwareApplication"}</script>
      <meta name="description" content="Loja" data-rh="true" />
      <script type="application/ld+json" data-rh="true">{"@type":"Product"}</script>
    `;
    const removed = stripPlatformSeoTags(document.head);
    expect(removed).toBe(4);
    const descs = [...document.head.querySelectorAll('meta[name="description"]')].map((m) => m.getAttribute("content"));
    expect(descs).toEqual(["Loja"]);
    expect(document.head.querySelectorAll('script[type="application/ld+json"]').length).toBe(1);
    expect(document.head.querySelector('meta[name="viewport"]')).not.toBeNull();
  });
});
