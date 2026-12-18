/**
 * Lê as respostas de formulários Meta guardadas nas notas da lead.
 * Formato escrito por `supabase/functions/_shared/metaLeadAds/core.ts` (normalizeLead):
 *
 *   Respostas do formulário Meta: <formulário>
 *
 *   <pergunta>
 *   <resposta>
 *   ...
 *   Página: <página>
 *   ID Meta: <id>
 *   Campanha: <id> ...
 *
 * Vários envios ficam separados por "\n\n---\n" (o mais recente no fim).
 */
export interface MetaFormAnswer {
  label: string;
  value: string;
}

export interface MetaFormSubmission {
  formName: string;
  answers: MetaFormAnswer[];
  pageName: string | null;
  campaignId: string | null;
}

export interface ParsedLeadNotes {
  /** Envios de formulário Meta, do mais recente para o mais antigo */
  submissions: MetaFormSubmission[];
  /** Texto das notas que não é um envio de formulário */
  otherText: string;
}

const HEADER = "Respostas do formulário Meta:";
const META_LINE = /^(Página|ID Meta|Campanha|Conjunto|Anúncio):\s*(.*)$/;
// Respostas que repetem os dados de contacto já mostrados na ficha
const CONTACT_LABEL = /^(nome( completo)?|full[_ ]?name|e-?mail|telefone|telemóvel|phone([_ ]number)?|número de telefone)$/i;

function parseSubmission(block: string, extra: string[]): MetaFormSubmission | null {
  const start = block.indexOf(HEADER);
  if (start < 0) return null;
  const body = block.slice(start + HEADER.length);
  const firstBreak = body.indexOf("\n");
  const formName = (firstBreak < 0 ? body : body.slice(0, firstBreak)).trim() || "Formulário Meta";
  const rest = firstBreak < 0 ? "" : body.slice(firstBreak + 1);

  const answers: MetaFormAnswer[] = [];
  let pageName: string | null = null;
  let campaignId: string | null = null;

  for (const chunk of rest.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (META_LINE.test(lines[0]!)) {
      for (const line of lines) {
        const m = line.match(META_LINE);
        if (!m) continue;
        if (m[1] === "Página") pageName = m[2] || null;
        if (m[1] === "Campanha") campaignId = m[2] || null;
      }
      continue;
    }
    const [label, ...valueLines] = lines;
    const value = valueLines.join(" ").trim();
    if (!value) {
      extra.push(label!); // ex.: «Já existe como contacto: …» acrescentado depois
      continue;
    }
    if (CONTACT_LABEL.test(label!)) continue;
    answers.push({ label: label!.replace(/_/g, " ").replace(/\?\s*$/, "?"), value });
  }

  return { formName, answers, pageName, campaignId };
}

export function parseLeadNotes(notes: string | null | undefined): ParsedLeadNotes {
  if (!notes || !notes.trim()) return { submissions: [], otherText: "" };
  const submissions: MetaFormSubmission[] = [];
  const other: string[] = [];
  for (const block of notes.split(/\n\s*---\s*\n/)) {
    const extra: string[] = [];
    const parsed = parseSubmission(block, extra);
    if (parsed) {
      const before = block.slice(0, block.indexOf(HEADER)).trim();
      if (before) other.push(before);
      other.push(...extra);
      submissions.push(parsed);
    } else if (block.trim()) {
      other.push(block.trim());
    }
  }
  return { submissions: submissions.reverse(), otherText: other.join("\n\n") };
}
