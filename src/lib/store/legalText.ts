/**
 * Texto das páginas legais da loja (privacidade e cookies): só texto, nunca HTML.
 * «## » começa um título, «- » um ponto de lista; uma linha em branco separa parágrafos.
 */
export type LegalBlock =
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

export function parseLegalText(text: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  let open: "list" | "paragraph" | null = null;
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const last = blocks[blocks.length - 1];
    if (!line) {
      open = null;
    } else if (/^#{1,6}\s+/.test(line)) {
      blocks.push({ type: "heading", text: line.replace(/^#{1,6}\s+/, "") });
      open = null;
    } else if (/^[-•]\s+/.test(line)) {
      const item = line.replace(/^[-•]\s+/, "");
      if (open === "list" && last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
      open = "list";
    } else if (open === "paragraph" && last?.type === "paragraph") {
      last.text += `\n${line}`;
    } else {
      blocks.push({ type: "paragraph", text: line });
      open = "paragraph";
    }
  }
  return blocks;
}

export interface LegalTextPart {
  text: string;
  href: string | null;
}

/** Separa endereços https e emails para poderem ser ligações (nunca outros esquemas). */
export function linkifyLegalText(text: string): LegalTextPart[] {
  const parts: LegalTextPart[] = [];
  const pattern =
    /https?:\/\/[^\s<>"]*[^\s<>".,;:!?)»]|[^\s@<>()«»,;:]+@[^\s@<>()«»,;:]+\.[a-z]{2,}/gi;
  let end = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > end)
      parts.push({ text: text.slice(end, m.index), href: null });
    parts.push({
      text: m[0],
      href: /^https?:/i.test(m[0]) ? m[0] : `mailto:${m[0]}`,
    });
    end = m.index + m[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), href: null });
  return parts;
}
