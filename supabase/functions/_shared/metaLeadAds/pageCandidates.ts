// «Ligar com o Facebook»: decide que Páginas devolvidas pela Meta podem ser ligadas neste workspace
// e redige as mensagens para o gestor. Lógica pura (sem dependências), testada à parte.
import { ENSI_PAGE_ID } from "./core.ts";

/** Workspace PHARLISS, dono da Página ENSI (igual a ENSI_CONFIG.workspaceId em ensiCore.ts). */
export const ENSI_WORKSPACE_ID = "0662fc16-6286-4156-a908-08c7dfec0fb7";
const ENSI_WORKSPACE_NAME = "PHARLISS";

/** Páginas reservadas a um workspace: só lá podem ser ligadas pelo fluxo genérico. */
const RESERVED_PAGES: ReadonlyMap<string, { workspaceId: string; workspaceName: string }> = new Map([
  [ENSI_PAGE_ID, { workspaceId: ENSI_WORKSPACE_ID, workspaceName: ENSI_WORKSPACE_NAME }],
]);

export type PageLike = { id: string; name: string | null };

/**
 * Separa as Páginas que podem ser ligadas neste workspace das que estão reservadas a outro.
 * A Página ENSI pode ser ligada no PHARLISS (Messenger, Instagram e os outros formulários);
 * o formulário ENSI continua no fluxo próprio (EXCLUDED_FORM_IDS) em todos os caminhos.
 */
export function filterPageCandidates<T extends PageLike>(pages: readonly T[], workspaceId: string): { allowed: T[]; excluded: T[] } {
  const allowed: T[] = [];
  const excluded: T[] = [];
  for (const page of pages) {
    const reserved = RESERVED_PAGES.get(page.id);
    if (reserved && reserved.workspaceId !== workspaceId) excluded.push(page);
    else allowed.push(page);
  }
  return { allowed, excluded };
}

/** «A Página «ENSI» é gerida no workspace PHARLISS e não pode ser ligada aqui.» (uma frase por Página). */
export function excludedPagesMessage(excluded: readonly PageLike[]): string | null {
  if (!excluded.length) return null;
  return excluded.map((page) => {
    const owner = RESERVED_PAGES.get(page.id);
    const where = owner ? `no workspace ${owner.workspaceName}` : "noutro workspace";
    return `A Página «${page.name ?? page.id}» é gerida ${where} e não pode ser ligada aqui.`;
  }).join(" ");
}

export const NO_PAGES_MESSAGE =
  "A Meta não devolveu nenhuma Página. Volte a «Ligar com o Facebook», carregue em «Editar definições» e marque a Página (e a conta de Instagram) que quer ligar.";

/** Mensagem quando não fica nenhuma Página para ligar (a Meta não devolveu nenhuma, ou todas estão reservadas). */
export function noPagesMessage(excluded: readonly PageLike[]): string {
  const reserved = excludedPagesMessage(excluded);
  if (!reserved) return NO_PAGES_MESSAGE;
  return `${reserved} Para ligar outra Página, volte a «Ligar com o Facebook», carregue em «Editar definições» e marque a Página (e a conta de Instagram) que quer ligar.`;
}

/** Junta o código de erro da Meta ao texto mostrado ao gestor, para o suporte: «… (código Meta 200)». */
export function withMetaCode(message: string, code: number | null | undefined): string {
  return typeof code === "number" && Number.isSafeInteger(code) ? `${message} (código Meta ${code})` : message;
}

/**
 * `meta_lead_page_health` tem uma linha por Página. A da Página ENSI pertence ao fluxo ENSI (token próprio,
 * formulário ENSI): se o fluxo genérico também a escrevesse, os dois alternariam o estado a cada 30 minutos
 * e a Pharliss receberia avisos «sem acesso»/«reposta» repetidos. Quando a Página ENSI está ligada pelo
 * fluxo genérico (no PHARLISS), esse fluxo só regista falhas no log.
 */
export const genericOwnsPageHealth = (pageId: string): boolean => pageId !== ENSI_PAGE_ID;
