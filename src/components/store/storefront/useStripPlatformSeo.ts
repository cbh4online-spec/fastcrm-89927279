import { useEffect } from "react";

/**
 * O index.html traz metadados do FastCRM (descrição, og:*, twitter:*, JSON-LD
 * SoftwareApplication). O Helmet só gere as suas próprias etiquetas, por isso
 * essas ficavam ao lado das da loja e o Google via duas descrições e um
 * "SoftwareApplication" em cada produto. Nas páginas públicas da loja
 * retiramos as etiquetas estáticas (as que não têm `data-rh`).
 */
const STATIC_SEO_SELECTORS = [
  'meta[name="description"]:not([data-rh])',
  'meta[name="keywords"]:not([data-rh])',
  'meta[name="author"]:not([data-rh])',
  'meta[property^="og:"]:not([data-rh])',
  'meta[name^="twitter:"]:not([data-rh])',
  'link[rel="canonical"]:not([data-rh])',
  'script[type="application/ld+json"]:not([data-rh])',
];

export function stripPlatformSeoTags(head: HTMLHeadElement | null = typeof document !== "undefined" ? document.head : null): number {
  if (!head) return 0;
  let removed = 0;
  for (const selector of STATIC_SEO_SELECTORS) {
    head.querySelectorAll(selector).forEach((el) => {
      el.remove();
      removed += 1;
    });
  }
  return removed;
}

export function useStripPlatformSeo() {
  useEffect(() => {
    stripPlatformSeoTags();
  }, []);
}
