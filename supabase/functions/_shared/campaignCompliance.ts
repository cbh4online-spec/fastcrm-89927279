/**
 * Regras de conformidade no envio de campanhas de email (marketing-send-campaign):
 * link para deixar de receber em todos os emails e exclusão de endereços suprimidos.
 * Sem acesso à base de dados, para poder ser testado.
 */

const UNSUBSCRIBE_PLACEHOLDER = /\{\{\s*unsubscribe_url\s*\}\}/g;

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Rodapé acrescentado quando o email não traz a variável {{unsubscribe_url}}. */
export function unsubscribeFooterHtml(url: string): string {
  const href = escapeAttr(url);
  return (
    `<div style="max-width:600px;margin:0 auto;padding:16px 24px;font-family:Arial,Helvetica,sans-serif;` +
    `font-size:12px;line-height:18px;color:#6B7788;text-align:center;">` +
    `Não quer receber mais emails? <a href="${href}" style="color:#6B7788;text-decoration:underline;">Deixar de receber</a>.` +
    `</div>`
  );
}

/**
 * Garante o link de cancelamento: substitui {{unsubscribe_url}} se o email o usar;
 * caso contrário acrescenta um rodapé antes de </body> (ou no fim).
 */
export function applyUnsubscribeLink(html: string, url: string): string {
  if (UNSUBSCRIBE_PLACEHOLDER.test(html)) {
    UNSUBSCRIBE_PLACEHOLDER.lastIndex = 0;
    return html.replace(UNSUBSCRIBE_PLACEHOLDER, escapeAttr(url));
  }
  const footer = unsubscribeFooterHtml(url);
  const closing = html.search(/<\/body\s*>/i);
  return closing === -1 ? html + footer : html.slice(0, closing) + footer + html.slice(closing);
}

/** Cabeçalhos RFC 8058: o botão «Anular subscrição» do Gmail/Apple Mail chama o mesmo endpoint. */
export function listUnsubscribeHeaders(oneClickUrl: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${oneClickUrl}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** Separa destinatários enviáveis dos suprimidos (comparação sem maiúsculas). */
export function splitSuppressed<T extends { email: string }>(
  recipients: T[],
  suppressed: Set<string>,
): { sendable: T[]; skipped: T[] } {
  const sendable: T[] = [];
  const skipped: T[] = [];
  for (const r of recipients) {
    (suppressed.has(r.email.trim().toLowerCase()) ? skipped : sendable).push(r);
  }
  return { sendable, skipped };
}
