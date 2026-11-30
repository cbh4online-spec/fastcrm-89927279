import { parseLeadNotes } from "@/lib/leads/metaFormNotes";

export interface MessageSuggestion {
  label: string;
  text: string;
}

export interface LeadMessageVars {
  /** O que a pessoa pediu, a partir das respostas do formulário (vazio se não houver) */
  pedido: string;
  /** Nome do formulário Meta (vazio se não houver) */
  formulario: string;
}

const MAX_PEDIDO = 80;

/** Primeira resposta do formulário mais recente, curta e em minúsculas no início (para caber numa frase). */
export function leadMessageVars(notes: string | null | undefined): LeadMessageVars {
  const latest = parseLeadNotes(notes).submissions[0];
  if (!latest) return { pedido: "", formulario: "" };
  const raw = (latest.answers[0]?.value ?? "").replace(/\s+/g, " ").trim();
  let pedido = raw.length > MAX_PEDIDO ? `${raw.slice(0, MAX_PEDIDO - 1).trimEnd()}…` : raw;
  // «Formação em estética» → «formação em estética», mas mantém siglas («IMO», «PRO»)
  if (pedido && !/^[A-ZÀ-Ý]{2,}\b/.test(pedido)) pedido = pedido.charAt(0).toLowerCase() + pedido.slice(1);
  return { pedido, formulario: latest.formName };
}

function firstName(name: string | null | undefined): string {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

/** Três mensagens de primeiro contacto, preenchidas com o nome e o pedido. O vendedor revê antes de enviar. */
export function firstContactSuggestions(name: string | null | undefined, vars: LeadMessageVars): MessageSuggestion[] {
  const hi = firstName(name) ? `Olá ${firstName(name)}` : "Olá";
  const sobre = vars.pedido ? ` sobre ${vars.pedido}` : "";
  const origem = vars.formulario ? ` através do formulário «${vars.formulario}»` : "";
  return [
    {
      label: "Primeira resposta",
      text: `${hi}, obrigado pelo seu contacto${origem}. Recebi o seu pedido${sobre}. Posso ligar-lhe hoje para explicar melhor?`,
    },
    {
      label: "Marcar chamada",
      text: `${hi}! Vi o seu pedido${sobre}. Qual é a melhor hora para falarmos, hoje ou amanhã?`,
    },
    {
      label: "Não atendeu",
      text: `${hi}, tentei ligar-lhe agora a propósito do seu pedido${sobre}. Quando lhe dá jeito que volte a ligar?`,
    },
  ];
}

/** Variáveis extra para os modelos WhatsApp do workspace: {{pedido}} e {{formulario}}. */
export function applyLeadVars(content: string, vars: Partial<LeadMessageVars> | undefined): string {
  if (!vars) return content;
  return content
    .replace(/\{\{\s*pedido\s*\}\}/gi, vars.pedido ?? "")
    .replace(/\{\{\s*(formulario|formulário)\s*\}\}/gi, vars.formulario ?? "");
}
