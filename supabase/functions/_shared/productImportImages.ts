// Shared by the browser importers and the supplier feed Edge Function.
// These are links to catalogue images. Do not fetch arbitrary URLs while parsing a feed.
type ImageField = "image_url" | "image_details";

function cleanCell(raw: string): string {
  return raw.trim().replace(/^(?:(?:&#x20;|&#32;|&nbsp;)\s*)+/i, "").trim();
}

function imageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const text = cleanCell(value);
  const url = text.match(/^!?\[[^\]]*\]\((https?:\/\/.+)\)$/i)?.[1] ?? text;
  if (!/^https?:\/\//i.test(url) || /[\s<>"\\]/.test(url)) return;
  try {
    const { pathname, username, password } = new URL(url);
    if (username || password || /_thumb(?:\.[^/.]+)?$/i.test(pathname)) return;
    return url;
  } catch {
    return;
  }
}

function detailsList(value: unknown): unknown[] | undefined {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object" && "details" in value && Array.isArray(value.details)) {
    return value.details;
  }
  return undefined;
}

/** Prefer a direct cover, even when the JSON column precedes it in the file. */
export function parseProductImages(main: readonly unknown[], extra: readonly unknown[] = []): string[] {
  const covers: string[] = [];
  const details: string[] = [];
  function add(value: unknown, target: string[]) {
    const url = imageUrl(value);
    if (url) target.push(url);
  }
  function read(value: unknown, target: string[]) {
    if (typeof value !== "string") {
      detailsList(value)?.forEach(item => add(item, details));
      return;
    }
    const text = cleanCell(value);
    if (!text) return;
    if (text.startsWith("{") || /^\[\s*["\]{}\[]/.test(text)) {
      try {
        detailsList(JSON.parse(text))?.forEach(item => add(item, details));
        return;
      } catch {
        // A pasted JSON object and a cover can share one cell on separate lines.
        if (!/[\r\n]/.test(text)) return;
      }
    }
    for (const part of text.split(/[\r\n]+|[,;|]\s*(?=(?:!?\[|https?:\/\/))/i)) {
      if (part !== text && part.trim().startsWith("{")) read(part, details);
      else add(part, target);
    }
  }
  main.forEach(value => read(value, covers));
  extra.forEach(value => read(value, details));
  return [...new Set([...covers, ...details])];
}

/** Suggest mappings only. The user can exclude or remap a column before importing. */
export function suggestImageField(header: string, samples: string[]): ImageField | undefined {
  const key = header.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s._-]+/g, "");
  const values = samples.filter(Boolean).map(cleanCell);
  const looksLikePhoto = values.some(value => {
    const url = imageUrl(value);
    return url && /\.(png|jpe?g|webp|gif|avif)$/i.test(new URL(url).pathname);
  });
  if (values.some(value => /^\{\s*"details"\s*:\s*\[/.test(value))) return "image_details";
  if (/^(?:images|imagens|imagenes|fotos|photos|pictures|imageurls|urlsimagens)$/.test(key)) {
    return looksLikePhoto ? "image_url" : "image_details";
  }
  if (/^(?:url)?(?:images?|imagens?|imagenes|imagem|fotos?|photos?|pictures?|img)?(?:details?|detalhes?|detalles?|gallery|galeria|adicionais|additional)(?:images?|imagens|imagenes|fotos)?$/.test(key)) return "image_details";
  if (/^(?:url|main|primary|principal|capa)?(?:img|image|imagem|imagen|foto|photo|picture)(?:url|main|primary|principal|capa)?\d*$/.test(key)
    || /^(capa|cover|coverurl)$/.test(key)) return "image_url";
  // A supplier may use its own label. Never mistake a product page or a PDF for the cover.
  if (looksLikePhoto && !/logo|brand|marca|icon|thumb|manual|datasheet/.test(key)) return "image_url";
  return undefined;
}

/** Old feeds only had one image mapping. Recover its matching sibling, never an unrelated link. */
export function feedImageUrls(row: Record<string, string>, mapping: Record<string, string>): string[] {
  const main = mapping["image_url"] ? row[mapping["image_url"]] : undefined;
  const extra = mapping["image_details"] ? row[mapping["image_details"]] : undefined;
  const selected = parseProductImages([main], [extra]);
  // New configurations explicitly store "" when the user has left the detail field off.
  if (!selected.length || !main || "image_details" in mapping) return selected;
  const isJson = (value: string) => /^\s*\{\s*"details"\s*:\s*\[/.test(value);
  const fromDetails = isJson(main);
  const directory = new URL(".", selected[0]);
  const folder = directory.pathname.split("/").filter(Boolean).pop();
  if (!folder) return selected;
  const isMatchingCover = (url: string) => new URL(url).pathname.split("/").pop()?.replace(/\.[^.]+$/, "") === folder;
  if (!fromDetails && !isMatchingCover(selected[0]!)) return selected;
  const mapped = new Set(Object.values(mapping));
  for (const [column, value] of Object.entries(row)) {
    if (!value || mapped.has(column) || isJson(value) === fromDetails) continue;
    if (fromDetails && suggestImageField(column, [value]) !== "image_url") continue;
    const siblings = parseProductImages([value]);
    if (fromDetails && (siblings.length !== 1 || !isMatchingCover(siblings[0]!))) continue;
    if (siblings.length && siblings.every(url => new URL(".", url).href === directory.href)) {
      return parseProductImages([main, value]);
    }
  }
  return selected;
}

type GalleryProduct = {
  id: string;
  images?: string[] | null | undefined;
  primary_image_index?: number | null | undefined;
  product_images?: { url: string; position: number | null }[] | null | undefined;
};

/** Append without replacing a curated cover or changing existing positions. */
export function importedImageRows(workspaceId: string, product: GalleryProduct, incoming: string[]) {
  if (!incoming.length) return [];
  const existing = product.product_images ?? [];
  const seen = new Set(existing.map(image => image.url));
  const position = existing.reduce((next, image) => Math.max(next, (image.position ?? 0) + 1), 0);
  // On the first gallery insert the database trigger replaces products.images.
  // Keep the cover and any photos that only existed in the legacy array.
  const legacy = existing.length ? [] : [...(product.images ?? [])];
  const primary = product.primary_image_index ?? 0;
  if (primary > 0 && legacy[primary]) legacy.unshift(...legacy.splice(primary, 1));
  const urls = [...new Set([...legacy, ...incoming])].filter(url => url && !seen.has(url));
  return urls.map((url, index) => ({
    workspace_id: workspaceId,
    product_id: product.id,
    url,
    position: position + index,
    is_cover: !existing.length && index === 0,
  }));
}
