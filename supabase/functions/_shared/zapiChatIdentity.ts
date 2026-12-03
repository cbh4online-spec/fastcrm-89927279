// Identidade de uma conversa 1:1 da Z-API.
//
// O WhatsApp pode identificar um contacto pelo número real ou por um LID
// (`...@lid`, identificador de privacidade). Na Z-API, `phone` traz o número
// ou o próprio LID e `chatLid` traz o LID (o identificador mais estável).
// Não é possível converter um LID num número, por isso a conversa guarda os
// dois (`external_thread_id` = número, `channel_metadata.chat_lid` = LID) e as
// mensagens que só trazem o LID (por exemplo respostas enviadas do telemóvel)
// são encaminhadas para a conversa que tem esse LID.

type Raw = Record<string, unknown>;

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** LID sem sufixo (`123@lid` → `123`), ou `null` se o valor não for um LID. */
export function bareLid(raw: unknown): string | null {
  const s = str(raw);
  if (!s.toLowerCase().endsWith("@lid")) return null;
  const digits = s.slice(0, -4).replace(/\D/g, "");
  return digits || null;
}

export interface ZapiChatIdentity {
  /** Número real só com dígitos, ou `null` quando o payload só traz o LID. */
  phone: string | null;
  /** LID sem sufixo, quando conhecido. */
  lid: string | null;
}

export function parseZapiChatIdentity(payload: Raw): ZapiChatIdentity {
  const phoneRaw = str(payload.phone) || str(payload.from);
  const lidFromPhone = bareLid(phoneRaw);
  const lid = bareLid(payload.chatLid) ?? lidFromPhone;
  let phone: string | null = null;
  if (phoneRaw && !lidFromPhone) {
    const digits = phoneRaw.replace(/@(c\.us|s\.whatsapp\.net)$/i, "").replace(/\D/g, "");
    phone = digits.length >= 8 ? digits : null;
  }
  return { phone, lid };
}

/**
 * Nome a mostrar para o contacto. Numa mensagem enviada pelo próprio
 * (`fromMe`), `senderName` é o dono da instância, por isso usa-se só o nome
 * do chat.
 */
export function zapiContactName(payload: Raw, fromMe: boolean): string {
  if (fromMe) return str(payload.chatName);
  return str(payload.senderName) || str(payload.chatName) || str(payload.notifyName);
}
