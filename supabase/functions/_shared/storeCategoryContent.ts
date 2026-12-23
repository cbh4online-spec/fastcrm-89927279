/**
 * Texto e perguntas frequentes de uma categoria: a mesma leitura na página da loja e no HTML para o Google.
 * O texto é simples: linha em branco separa parágrafos, «## » faz um título e [texto](endereço) uma ligação.
 * Nunca é interpretado como HTML.
 */

export interface CategoryFaqItem {
  question: string;
  answer: string;
}

export type CategoryInline = { text: string; href?: string };
export type CategoryBlock = {
  type: "heading" | "paragraph";
  parts: CategoryInline[];
};

export interface CategoryContent {
  blocks: CategoryBlock[];
  faq: { question: string; answer: CategoryInline[] }[];
}

export const CATEGORY_CONTENT_MAX = 10000;
export const CATEGORY_FAQ_MAX = 12;

const clean = (v: unknown) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";

/** Só ligações https ou caminhos do próprio site («/store/…»). */
export function isSafeCategoryHref(href: string): boolean {
  return (
    /^https:\/\/[^\s"'<>\\]+$/i.test(href) ||
    /^\/(?![/\\])[^\s"'<>\\]*$/.test(href)
  );
}

export function parseCategoryInline(raw: string): CategoryInline[] {
  const parts: CategoryInline[] = [];
  let last = 0;
  const push = (text: string, href?: string) => {
    if (text) parts.push(href ? { text, href } : { text });
  };
  for (const m of raw.matchAll(/\[([^[\]]+)\]\(([^()\s]+)\)/g)) {
    push(raw.slice(last, m.index));
    push(m[1]!, isSafeCategoryHref(m[2]!) ? m[2] : undefined);
    last = m.index! + m[0].length;
  }
  push(raw.slice(last));
  return parts;
}

/** Lista guardada na base de dados → só pares completos, com limite. */
export function parseCategoryFaq(raw: unknown): CategoryFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => ({
      question: clean(item?.question),
      answer: clean(item?.answer),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, CATEGORY_FAQ_MAX);
}

/** null = a categoria não tem nada para mostrar. */
export function parseCategoryContent(
  content: unknown,
  faq: unknown,
): CategoryContent | null {
  const blocks = (
    typeof content === "string" ? content.slice(0, CATEGORY_CONTENT_MAX) : ""
  )
    .replace(/\r\n?/g, "\n")
    .replace(/^(##[ \t].*)$/gm, "\n$1\n")
    .split(/\n\s*\n/)
    .map(clean)
    .filter(Boolean)
    .map((text): CategoryBlock =>
      text.startsWith("## ")
        ? { type: "heading", parts: parseCategoryInline(text.slice(3)) }
        : { type: "paragraph", parts: parseCategoryInline(text) },
    );
  const items = parseCategoryFaq(faq).map((f) => ({
    question: f.question,
    answer: parseCategoryInline(f.answer),
  }));
  return blocks.length || items.length ? { blocks, faq: items } : null;
}
