/** Pure inbound decoder, shared by webhook, Inbox and MCP. Never sends messages. */
export const ZAPI_CONTENT_VERSION = 1;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {};
const text = (v: unknown): string => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const join = (v: unknown[]) => v.map(text).filter(Boolean).join('\n');
export function safeZapiUrl(v: unknown): string | null {
  try { const u = new URL(text(v)); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : null; } catch { return null; }
}
export interface ZapiContent {
  content: string; messageType: string; mediaUrl: string | null; mimeType: string | null;
  fileName: string | null; attachments: Obj[]; details: Obj;
}
/** Keep the existing DB enum/check; richer inbound kinds live in metadata. */
export function zapiDatabaseType(kind: string): string {
  if (['text','image','audio','video','document','system','location'].includes(kind)) return kind;
  if (kind === 'sticker') return 'image';
  if (kind === 'contact') return 'contact_card';
  return 'system';
}
const contentKeys = ['text','image','audio','ptt','video','document','sticker','contact','contacts','location',
  'reaction','poll','pollVote','buttonsResponseMessage','listResponseMessage','buttonsMessage','listMessage',
  'hydratedTemplate','carouselMessage','event','eventResponse','pinMessage','product','order','notification',
  'notificationParameters','isEdit','viewOnce','waitingMessage','messageExpirationSeconds','referenceMessageId',
  'messageId','senderName','participantPhone','participantLid','momment','messageTimestamp','deleted','revoke',
  'messageType','profileName','updatedPhoto','newsletterAdminInvite','externalAdReply'];
/** Only message content, not connection credentials, headers, order tokens or webhook secrets. */
export function zapiContentPayload(payload: Obj): Obj {
  const redact = (v: unknown): unknown => Array.isArray(v) ? v.map(redact) : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v as Obj).filter(([k]) => !/token|secret|authorization|apiKey/i.test(k)).map(([k, x]) => [k, redact(x)])) : v;
  const preserved = Object.fromEntries(contentKeys.filter(k => payload[k] !== undefined).map(k => [k, redact(payload[k])]));
  const decoded = extractZapiContent(payload);
  if (decoded.messageType === 'unknown') preserved["messageType"] = decoded.content.slice('Mensagem não suportada ('.length, -1);
  return preserved;
}

export function extractZapiContent(p: Obj, referencedText?: string): ZapiContent {
  const r: ZapiContent = { content: '', messageType: 'text', mediaUrl: null, mimeType: null, fileName: null, attachments: [], details: {} };
  const finish = (content: string, type: string) => { r.content = content; r.messageType = type; return r; };
  const media = (kind: string, m: Obj, label: string) => {
    r.mediaUrl = safeZapiUrl(m[`${kind}Url`] ?? m["url"] ?? m["thumbnailUrl"]);
    r.mimeType = text(m["mimeType"]) || ({image:'image/jpeg',sticker:'image/webp',audio:'audio/ogg',video:'video/mp4'} as Record<string,string>)[kind] || 'application/octet-stream';
    r.fileName = text(m["fileName"]) || null;
    if (r.mediaUrl) r.attachments.push({ type: kind, url: r.mediaUrl, mime: r.mimeType, name: r.fileName ?? label, ptt: m["ptt"] === true, thumbnail_url: safeZapiUrl(m["thumbnailUrl"]) });
    r.details = { ...r.details, view_once: m["viewOnce"] === true || p["viewOnce"] === true, ptt: m["ptt"] === true, download_error: text(m["downloadError"]) || null };
    return finish(text(m["caption"]) || text(m["title"]) || r.fileName || `[${label}]`, kind);
  };
  if (p["isEdit"] === true) r.details["edited"] = true;
  if (p["messageExpirationSeconds"]) r.details["expiration_seconds"] = p["messageExpirationSeconds"];
  if (p["notification"] === 'REVOKE' || p["deleted"] === true || p["revoke"]) return finish('Mensagem apagada', 'revoked');
  if (p["reaction"]) {
    const a = obj(p["reaction"]), ref = obj(a["referencedMessage"]);
    r.details["reference_message_id"] = text(ref["messageId"]);
    r.details["reaction_by"] = text(a["reactionBy"]);
    const quote = referencedText || text(ref["text"]) || text(ref["message"]);
    return finish(`${text(a["value"]) ? `Reagiu ${text(a["value"])}` : 'Removeu a reação'} a ${quote ? `«${quote}»` : `uma mensagem${text(ref["messageId"]) ? ` (${text(ref["messageId"])})` : ''}`}`, 'reaction');
  }
  if (p["poll"]) {
    const poll = obj(p["poll"]);
    r.details["poll"] = poll;
    return finish(join([text(poll["question"]) || 'Sondagem', ...list(poll["options"]).map((x) => {
      const o = obj(x), votes = o["votes"] ?? o["votesCount"] ?? o["voteCount"];
      return `• ${text(o["name"]) || text(o["text"]) || text(x)}${typeof votes === 'number' ? ` — ${votes} votos` : Array.isArray(votes) ? ` — ${votes.length} votos` : ''}`;
    })]), 'poll');
  }
  if (p["pollVote"]) {
    const vote = obj(p["pollVote"]); r.details["reference_message_id"] = text(vote["pollMessageId"]); r.details["poll_vote"] = vote;
    return finish(join([`Votou na sondagem${referencedText ? ` «${referencedText.split('\n')[0]}»` : ''}:`, ...list(vote["options"]).map(x => `• ${text(obj(x)["name"]) || text(x)}`)]), 'poll_vote');
  }
  if (p["notification"]) {
    const code = text(p["notification"]), params = list(p["notificationParameters"]).map(text).filter(Boolean);
    const who = params.join(', ') || text(p["senderName"]) || text(p["participantPhone"]) || 'Participante';
    const labels: Record<string, string> = {
      GROUP_PARTICIPANT_ADD: `${who} entrou no grupo`, GROUP_PARTICIPANT_LEAVE: `${who} saiu do grupo`,
      GROUP_PARTICIPANT_REMOVE: `${who} foi removido do grupo`, GROUP_CHANGE_SUBJECT: `Nome do grupo alterado: ${params.join(', ')}`,
      GROUP_CHANGE_DESCRIPTION: `Descrição do grupo alterada: ${params.join(', ')}`, GROUP_CHANGE_ICON: 'Imagem do grupo alterada',
      GROUP_PARTICIPANT_PROMOTE: `${who} passou a administrador`, GROUP_PARTICIPANT_DEMOTE: `${who} deixou de ser administrador`,
      GROUP_CHANGE_INVITE_LINK: 'Ligação de convite do grupo alterada', MEMBERSHIP_APPROVAL_REQUEST: `${who} pediu para entrar no grupo`,
      REVOKED_MEMBERSHIP_REQUESTS: `${who} cancelou o pedido de entrada`, GROUP_GROWTH_LOCKED: 'Entrada de participantes temporariamente bloqueada',
      GROUP_GROWTH_UNLOCKED: 'Entrada de participantes desbloqueada', CALL_RECEIVED: 'Chamada recebida', CALL_MISSED: 'Chamada não atendida',
      CALL_MISSED_VOICE: 'Chamada de voz não atendida', CALL_MISSED_VIDEO: 'Videochamada não atendida', CALL_ACCEPTED: 'Chamada aceite', CALL_STARTED: 'Chamada iniciada',
      PROFILE_NAME_UPDATED: `Nome atualizado: ${text(p["profileName"])}`, PROFILE_PICTURE_UPDATED: 'Fotografia atualizada',
    };
    r.details["notification"] = code;
    return finish(labels[code] || `Notificação ${code}${params.length ? `: ${params.join(', ')}` : ''}`, 'system');
  }
  if (p["waitingMessage"] === true) return finish('A aguardar o conteúdo da mensagem no WhatsApp', 'waiting');
  for (const [kind,label] of [['image','Imagem'],['audio','Áudio'],['video','Vídeo'],['document','Documento'],['sticker','Sticker']] as const) {
    if (p[kind]) return media(kind, obj(p[kind]), label);
  }
  if (p["ptt"]) return media('audio', { ...obj(p["ptt"]), ptt: true }, 'Áudio');
  if (p["text"]) {
    const t = obj(p["text"]);
    const url = safeZapiUrl(t["url"]);
    if (url) {
      r.attachments.push({ type: 'link', url, name: text(t["title"]) || url, thumbnail_url: safeZapiUrl(t["thumbnailUrl"]) });
      const thumb = safeZapiUrl(t["thumbnailUrl"]);
      if (thumb) r.attachments.push({ type: 'image', url: thumb, name: text(t["title"]) || 'Pré-visualização' });
    }
    return finish(join([typeof p["text"] === 'string' ? p["text"] : t["message"], t["title"], t["description"], url && !text(t["message"]).includes(url) ? url : '']), 'text');
  }
  if (p["contact"] || p["contacts"]) {
    const contacts = p["contact"] ? [p["contact"]] : list(p["contacts"]);
    return finish(contacts.map(x => { const c = obj(x); const phones = list(c["phones"]).map(text);
      if (!phones.length) phones.push(...(text(c["vCard"]).match(/TEL[^:]*:([^\n]+)/g) || []).map(v => v.slice(v.indexOf(':')+1)));
      return join([`Contacto: ${text(c["displayName"]) || text(c["name"]) || 'Sem nome'}`, ...phones]); }).join('\n\n'), 'contact');
  }
  if (p["location"]) {
    const l = obj(p["location"]), lat = l["latitude"], lon = l["longitude"];
    const url = safeZapiUrl(l["url"]) || (typeof lat === 'number' && typeof lon === 'number' && Math.abs(lat)<=90 && Math.abs(lon)<=180 ? `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lon}`)}` : null);
    if (url) r.attachments.push({type:'link', url, name:'Abrir localização'});
    return finish(join(['Localização',l["name"],l["address"],typeof lat==='number' && typeof lon==='number' ? `${lat}, ${lon}` : '',url]), 'location');
  }
  if (p["buttonsResponseMessage"] || p["listResponseMessage"]) {
    const b = obj(p["buttonsResponseMessage"] ?? p["listResponseMessage"]);
    return finish(join([b["message"],b["title"]]) || text(b["selectedRowId"] ?? b["buttonId"] ?? b["selectedButtonId"]), p["buttonsResponseMessage"] ? 'button_reply' : 'list_reply');
  }
  if (p["buttonsMessage"] || p["listMessage"] || p["hydratedTemplate"] || p["carouselMessage"]) {
    const b = obj(p["buttonsMessage"] ?? p["listMessage"] ?? p["hydratedTemplate"] ?? p["carouselMessage"]);
    const choices = [...list(b["buttons"]),...list(b["hydratedButtons"]),...list(b["sections"]).flatMap(x => list(obj(x)["rows"]))];
    const choiceText = choices.map(x => { const o=obj(x), btn=obj(o["urlButton"] ?? o["quickReplyButton"] ?? o["buttonText"]); return join([btn["displayText"],o["title"],o["description"],safeZapiUrl(btn["url"])]); });
    const header = obj(b["header"]);
    for (const kind of ['image','video','document']) if (header[kind]) media(kind,obj(header[kind]),kind);
    if (b["imageUrl"] || b["videoUrl"]) media(b["imageUrl"] ? 'image' : 'video', b, 'Multimédia');
    return finish(join([b["title"],b["message"],b["text"],b["footer"],...choiceText,...list(b["cards"]).map(x => join([obj(x)["title"],obj(x)["message"]]))]), 'interactive');
  }
  if (p["event"]) {
    const e = obj(p["event"]);
    const timestamp = typeof e["scheduleTime"] === 'number' ? new Date(e["scheduleTime"]*1000) : null;
    const date = timestamp && Number.isFinite(timestamp.getTime()) ? timestamp.toISOString() : '';
    return finish(join([`${e["canceled"] === true ? 'Evento cancelado' : 'Evento'}: ${text(e["name"])}`,e["description"],date,safeZapiUrl(e["joinLink"])]), 'event');
  }
  if (p["eventResponse"]) { const e=obj(p["eventResponse"]); return finish(`Resposta ao evento: ${({GOING:'Vai participar',NOT_GOING:'Não vai participar',MAYBE:'Talvez'} as Record<string,string>)[text(e["response"])] || text(e["response"])}`, 'event_response'); }
  if (p["pinMessage"]) return finish(obj(p["pinMessage"])["action"] === 'unpin' ? 'Mensagem desafixada' : 'Mensagem fixada', 'system');
  if (p["product"]) { const x=obj(p["product"]); media('image',{imageUrl:x["productImage"]},'Produto'); return finish(join([x["title"],x["description"],x["price"],x["currencyCode"],safeZapiUrl(x["url"])]),'catalog_product'); }
  if (p["order"]) { const x=obj(p["order"]); return finish(join(['Pedido',x["orderTitle"],x["message"],...list(x["products"]).map(v=>`${text(obj(v)["quantity"])} × ${text(obj(v)["name"])}`)]),'order'); }
  if (p["viewOnce"] === true) return finish('Mensagem de visualização única — conteúdo não disponibilizado pela Z-API', 'view_once');
  const common = new Set(['messageId','referenceMessageId','senderName','participantPhone','participantLid','momment','messageTimestamp','isEdit','messageExpirationSeconds','type','phone','fromMe','instanceId','chatName','status','isGroup','connectedPhone','senderLid','senderPhoto','photo','broadcast','isStatusReply','isNewsletter','chatLid','fromApi','expiresAt','externalAdReply','forwarded']);
  const kind = text(p["messageType"]) || Object.keys(p).filter(k => !common.has(k) && p[k] != null && p[k] !== false).join(', ') || 'tipo não identificado';
  return finish(`Mensagem não suportada (${kind})`, 'unknown');
}

/** Stored rows without original payload must never be guessed. */
export function readableZapiMessage(m: { content?: string | null | undefined; message_type?: string | null | undefined; metadata?: unknown; attachments?: unknown; media_url?: string | null | undefined }): ZapiContent {
  const meta = obj(m.metadata), raw = obj(meta["zapi_content_payload"]);
  if (Object.keys(raw).length) return extractZapiContent(raw, text(meta["zapi_reference_text"]) || undefined);
  const attachments = list(m.attachments).map(obj);
  if (!attachments.length && safeZapiUrl(m.media_url) && ['image','audio','video','document'].includes(m.message_type || '')) {
    attachments.push({type:m.message_type,url:safeZapiUrl(m.media_url)});
  }
  const type = text(meta["zapi_content_type"]) || (m.message_type && m.message_type !== 'text' ? m.message_type : text(attachments[0]?.["type"])) || 'text';
  const unsupported = /mensagem não suportada/i.test(m.content || '');
  return { content: unsupported ? 'Mensagem não suportada (tipo desconhecido — conteúdo original não guardado)' : m.content || '', messageType: unsupported ? 'unknown' : type,
    mediaUrl: safeZapiUrl(m.media_url ?? attachments[0]?.["url"]), mimeType: text(attachments[0]?.["mime"] ?? attachments[0]?.["mimeType"]) || null, fileName: text(attachments[0]?.["name"]) || null, attachments, details: {} };
}