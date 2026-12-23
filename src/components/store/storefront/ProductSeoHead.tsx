import { Helmet } from "react-helmet-async";
import {
  schemaAvailability,
  type AvailabilityLevel,
} from "@/lib/store/storeAvailability";
import { visibleStoreUrl } from "@/lib/store/storeShortPath";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import {
  storeProductPageDescription,
  storeProductPageTitle,
} from "@/lib/store/storeSeoTitle";
import { useStripPlatformSeo } from "./useStripPlatformSeo";

interface ProductSeoImage {
  url: string;
  alt_text?: string | null | undefined;
  seo_filename?: string | null | undefined;
  title?: string | null | undefined;
  caption?: string | null | undefined;
}

interface ProductSeoHeadProps {
  product: {
    id: string;
    name: string;
    short_description: string | null;
    sku: string | null;
    currency: string;
    base_price: number;
    category?: string | null | undefined;
    brand?: string | null | undefined;
    mpn?: string | null | undefined;
    gtin?: string | null | undefined;
    barcode?: string | null | undefined;
  };
  /** Categorias desde a principal até à do produto, com o endereço próprio de cada uma. */
  categoryTrail?: { name: string; url: string }[] | undefined;
  storeName: string;
  wsSlug: string;
  pricing: { price: number; isDiscounted?: boolean | undefined } | null;
  reviewAvg: number;
  reviewCount: number;
  images: string[];
  primaryIndex: number;
  isOutOfStock: boolean;
  /** Disponibilidade do produto: «Por encomenda» publica MadeToOrder, «Indisponível» Discontinued. */
  availabilityLevel?: AvailabilityLevel | undefined;
  /** Rich image metadata for SEO */
  productImages?: ProductSeoImage[] | undefined;
  /** Perguntas frequentes reais da ficha (AI Commerce) — geram rich snippets FAQPage. */
  faq?: { question: string; answer: string }[] | undefined;
  /** Conteúdo AI Commerce usado como reforço (nunca substitui texto próprio) */
  aiSeo?:
    | {
        title?: string | null | undefined;
        description?: string | null | undefined;
        /** Descrição SEO escrita na ficha do produto (tem prioridade sobre a descrição curta). */
        seoDescription?: string | null | undefined;
        schemaType?: string | null | undefined;
        canonicalUrl?: string | null | undefined;
      }
    | null
    | undefined;
}

const ALLOWED_SCHEMA_TYPES = [
  "Product",
  "SoftwareApplication",
  "Service",
  "Course",
];

export function ProductSeoHead({
  product,
  storeName,
  wsSlug,
  pricing,
  reviewAvg,
  reviewCount,
  images,
  primaryIndex,
  isOutOfStock,
  availabilityLevel,
  productImages,
  faq,
  aiSeo,
  categoryTrail = [],
}: ProductSeoHeadProps) {
  useStripPlatformSeo();
  const defaultCanonical = `${getPublicBaseUrl()}/store/${wsSlug}/product/${(product as any).store_slug || product.id}`;
  // Só aceita canonical do AI Commerce se apontar para esta própria loja.
  const canonical = visibleStoreUrl(
    aiSeo?.canonicalUrl?.startsWith(`${getPublicBaseUrl()}/store/${wsSlug}/`)
      ? aiSeo.canonicalUrl
      : defaultCanonical,
  );
  const price = (pricing?.price ?? product.base_price).toFixed(2);
  const currency = product.currency || "EUR";
  const schemaType = ALLOWED_SCHEMA_TYPES.includes(aiSeo?.schemaType || "")
    ? aiSeo!.schemaType!
    : "Product";
  // Título e descrição SEO do produto têm prioridade; a mesma regra serve o HTML antes do JavaScript.
  const description = storeProductPageDescription(
    aiSeo?.seoDescription,
    product.short_description,
    aiSeo?.description,
    product.name,
  );
  const seoTitle = aiSeo?.title?.trim() || "";
  const metaTitle = storeProductPageTitle(product.name, seoTitle, storeName);
  /** Título para partilha: o título SEO quando existe, senão o nome do produto. */
  const shareTitle = seoTitle ? metaTitle : product.name;
  const primaryImage = images[primaryIndex] || images[0];

  // Fichas incompletas (sem descrição própria ou sem imagem) não devem ser
  // indexadas nem emitir dados estruturados de produto — evita thin content.
  const hasDescription =
    description !== product.name && description.trim().length >= 40;
  const isComplete = hasDescription && !!primaryImage;

  // Build rich image array for JSON-LD
  const imageJsonLd = productImages?.length
    ? productImages.map((img) => ({
        "@type": "ImageObject" as const,
        contentUrl: img.url,
        ...(img.seo_filename ? { name: img.seo_filename } : {}),
        ...(img.caption ? { caption: img.caption } : {}),
        ...(img.alt_text ? { description: img.alt_text } : {}),
      }))
    : images.length
      ? images
      : undefined;

  // Os mesmos campos do HTML antes do JavaScript (storePageMeta).
  const gtin = product.gtin?.trim() || product.barcode?.trim() || "";
  const productJsonLd: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    ...(imageJsonLd ? { image: imageJsonLd } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.mpn?.trim() ? { mpn: product.mpn.trim() } : {}),
    ...(gtin ? { gtin } : {}),
    ...(product.brand
      ? { brand: { "@type": "Brand", name: product.brand } }
      : {}),
    ...(product.category ? { category: product.category } : {}),
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: currency,
      availability: schemaAvailability({
        level:
          availabilityLevel ?? (isOutOfStock ? "out_of_stock" : "in_stock"),
      }),
      url: canonical,
    },
    ...(reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewAvg.toFixed(1),
            reviewCount,
          },
        }
      : {}),
  };

  const breadcrumbItems: any[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: storeName,
      item: visibleStoreUrl(`${getPublicBaseUrl()}/store/${wsSlug}`),
    },
  ];
  for (const c of categoryTrail) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: c.name,
      item: visibleStoreUrl(c.url),
    });
  }
  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: product.name,
    item: canonical,
  });

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  // FAQ real da ficha → rich snippet FAQPage. Nada é inventado: só pares
  // pergunta/resposta preenchidos, com limite de 10 (recomendação do Google).
  const faqEntries = (faq || [])
    .map((entry) => ({
      question: (entry?.question || "").trim(),
      answer: (entry?.answer || "").trim(),
    }))
    .filter((entry) => entry.question.length >= 5 && entry.answer.length >= 15)
    .slice(0, 10);

  const faqJsonLd = faqEntries.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqEntries.map((entry) => ({
          "@type": "Question",
          name: entry.question,
          acceptedAnswer: { "@type": "Answer", text: entry.answer },
        })),
      }
    : null;

  // Primary image alt for og:image:alt
  const primaryAlt = productImages?.[primaryIndex]?.alt_text || description;

  return (
    <Helmet>
      <title>{metaTitle}</title>
      <meta name="description" content={description} />
      {!isComplete && <meta name="robots" content="noindex,follow" />}
      <link rel="canonical" href={canonical} />

      <meta property="og:title" content={shareTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="product" />
      <meta property="og:url" content={canonical} />
      <meta property="og:site_name" content={storeName} />
      {primaryImage && <meta property="og:image" content={primaryImage} />}
      {primaryImage && <meta property="og:image:alt" content={primaryAlt} />}
      {primaryImage && <meta property="og:image:width" content="800" />}
      {primaryImage && <meta property="og:image:height" content="800" />}
      {primaryImage && (
        <meta
          property="og:image:type"
          content={primaryImage.endsWith(".png") ? "image/png" : "image/jpeg"}
        />
      )}
      <meta property="product:price:amount" content={price} />
      <meta property="product:price:currency" content={currency} />
      {product.brand && (
        <meta property="product:brand" content={product.brand} />
      )}
      {product.category && (
        <meta property="product:category" content={product.category} />
      )}
      {product.sku && (
        <meta property="product:retailer_item_id" content={product.sku} />
      )}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={shareTitle} />
      <meta name="twitter:description" content={description} />
      {primaryImage && <meta name="twitter:image" content={primaryImage} />}
      {primaryImage && <meta name="twitter:image:alt" content={primaryAlt} />}
      {isComplete && (
        <script type="application/ld+json">
          {JSON.stringify(productJsonLd)}
        </script>
      )}
      <script type="application/ld+json">
        {JSON.stringify(breadcrumbJsonLd)}
      </script>
      {faqJsonLd && (
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
      )}
    </Helmet>
  );
}
