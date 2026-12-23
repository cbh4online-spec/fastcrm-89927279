export { parseFaviconUrl } from "../../../supabase/functions/_shared/storeFavicon";

/** Lado do PNG guardado: serve o separador, o ecrã inicial do telemóvel e o Google (múltiplo de 48). */
export const FAVICON_SIZE = 192;

const ICON_LINKS =
  'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]';

/**
 * Troca os ícones da página pelos da loja e devolve a função que repõe os anteriores.
 * Altera as etiquetas existentes em vez de as remover, porque são geridas pelo React (__root.tsx).
 */
export function applyStoreFavicon(
  url: string,
  head: HTMLHeadElement = document.head,
): () => void {
  const undo: Array<() => void> = [];
  const links = Array.from(head.querySelectorAll<HTMLLinkElement>(ICON_LINKS));

  for (const link of links) {
    const before = ["href", "type", "sizes"].map(
      (name) => [name, link.getAttribute(name)] as const,
    );
    link.setAttribute("href", url);
    link.removeAttribute("type");
    link.removeAttribute("sizes");
    undo.push(() => {
      for (const [name, value] of before) {
        if (value === null) link.removeAttribute(name);
        else link.setAttribute(name, value);
      }
    });
  }

  for (const rel of ["icon", "apple-touch-icon"]) {
    if (links.some((link) => link.rel.split(" ").includes(rel))) continue;
    const link = document.createElement("link");
    link.rel = rel;
    link.href = url;
    head.appendChild(link);
    undo.push(() => link.remove());
  }

  return () => undo.forEach((restore) => restore());
}

/** Converte a imagem escolhida num PNG quadrado, centrado e sem cortes. */
export async function imageToFaviconPng(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectUrl;
    await img.decode();
    // Um SVG sem medidas próprias pode indicar 0: usa-se o quadrado todo.
    const width = img.naturalWidth || FAVICON_SIZE;
    const height = img.naturalHeight || FAVICON_SIZE;
    const scale = FAVICON_SIZE / Math.max(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = FAVICON_SIZE;
    canvas.height = FAVICON_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível preparar a imagem");
    ctx.imageSmoothingQuality = "high";
    const w = width * scale;
    const h = height * scale;
    ctx.drawImage(img, (FAVICON_SIZE - w) / 2, (FAVICON_SIZE - h) / 2, w, h);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw new Error("Não foi possível preparar a imagem");
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
