// Cópia dos anexos das mensagens do Messenger/Instagram para o armazenamento do FastCRM.
// Os endereços da Meta (fbcdn/cdninstagram) expiram ao fim de algum tempo; sem cópia, a imagem ou o áudio
// deixam de abrir na caixa de entrada. Dependência zero para poder ser testado fora do Deno.

export const INBOX_MEDIA_BUCKET = "inbox-media";
export const INBOX_MEDIA_MAX_BYTES = 25 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 15_000;

export type AttachmentKind = "image" | "audio" | "video" | "file" | "link";

export type InboxAttachment = {
  type: AttachmentKind;
  url: string | null;
  name?: string;
  mime?: string;
  size?: number;
  storage_path?: string;
  /** Tipo original enviado pela Meta (image, audio, share, story_mention, ig_reel, …). */
  source_type?: string;
};

/** Só se descarregam ficheiros dos CDNs da Meta (evita pedidos do servidor para endereços arbitrários). */
export function isMetaMediaUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return ["fbcdn.net", "fbsbx.com", "cdninstagram.com", "facebook.com", "instagram.com", "fbcdn.com"]
      .some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/** Tipo a mostrar na caixa de entrada, a partir do tipo da Meta e, se já se souber, do tipo do ficheiro. */
export function attachmentKind(sourceType: string, mime?: string | null): AttachmentKind {
  const m = (mime ?? "").toLowerCase().split(";")[0].trim();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  if (m === "text/html") return "link";
  if (m) return "file";
  switch (sourceType) {
    case "image":
    case "sticker":
    case "animated_image_share":
      return "image";
    case "audio":
      return "audio";
    case "video":
    case "ig_reel":
    case "reel":
      return "video";
    case "share":
    case "fallback":
    case "template":
      return "link";
    default:
      return "file";
  }
}

/** Texto curto para a lista de conversas quando a mensagem só tem anexos. */
export function attachmentPlaceholder(sourceType: string | undefined): string {
  switch (sourceType) {
    case "image":
    case "sticker":
    case "animated_image_share":
      return "[Imagem]";
    case "audio":
      return "[Áudio]";
    case "video":
    case "ig_reel":
    case "reel":
      return "[Vídeo]";
    case "file":
      return "[Ficheiro]";
    case "share":
    case "fallback":
      return "[Partilha]";
    case "story_mention":
      return "[Menção numa história]";
    default:
      return "[Anexo]";
  }
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/heic": "heic",
  "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm",
  "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm",
  "application/pdf": "pdf",
};

/** Nome legível do ficheiro a partir do endereço (último segmento), sem parâmetros. */
export function fileNameFromUrl(value: string): string | undefined {
  try {
    const last = decodeURIComponent(new URL(value).pathname.split("/").filter(Boolean).pop() ?? "");
    const clean = last.replace(/[^\p{L}\p{N}._ -]/gu, "").slice(0, 120);
    return clean && /\.[a-z0-9]{2,5}$/i.test(clean) ? clean : undefined;
  } catch {
    return undefined;
  }
}

export function extensionFor(mime: string | undefined, name: string | undefined): string {
  const fromName = name?.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase();
  if (fromName) return fromName;
  const m = (mime ?? "").toLowerCase().split(";")[0].trim();
  return EXTENSIONS[m] ?? "bin";
}

/** Anexos tal como chegam no webhook, já com o tipo a mostrar (antes de qualquer cópia). */
export function initialAttachments(raw: { type: string; url: string | null }[]): InboxAttachment[] {
  return raw.map((item) => ({
    type: attachmentKind(item.type),
    url: item.url,
    name: item.url ? fileNameFromUrl(item.url) : undefined,
    source_type: item.type,
  }));
}

type StorageClient = {
  // deno-lint-ignore no-explicit-any
  storage: { from(bucket: string): { upload(path: string, body: Uint8Array, options: Record<string, unknown>): Promise<{ error: any }> } };
  // deno-lint-ignore no-explicit-any
  from(table: string): any;
};

async function download(url: string, fetchImpl: typeof fetch): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, { signal: controller.signal, redirect: "follow" });
    if (!response.ok) return null;
    const declared = Number(response.headers.get("content-length") ?? "0");
    if (declared > INBOX_MEDIA_MAX_BYTES) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.byteLength || bytes.byteLength > INBOX_MEDIA_MAX_BYTES) return null;
    return { bytes, mime: (response.headers.get("content-type") ?? "application/octet-stream").split(";")[0].trim().slice(0, 100) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Copia os anexos de uma mensagem já guardada para o bucket privado e atualiza `messages.attachments`.
 * Falhas não apagam nada: o anexo fica com o endereço original da Meta enquanto este for válido.
 */
export async function copyMessageAttachments(
  admin: StorageClient,
  input: { workspaceId: string; messageId: string; channel: string; timestamp: string; attachments: InboxAttachment[] },
  fetchImpl: typeof fetch = fetch,
): Promise<{ copied: number; attachments: InboxAttachment[] }> {
  const when = new Date(input.timestamp);
  const year = Number.isNaN(when.getTime()) ? "0000" : String(when.getUTCFullYear());
  const month = Number.isNaN(when.getTime()) ? "00" : String(when.getUTCMonth() + 1).padStart(2, "0");
  let copied = 0;
  const result: InboxAttachment[] = [];
  for (const [index, attachment] of input.attachments.entries()) {
    // Ligações partilhadas (publicações, páginas web) não são ficheiros: ficam como ligação.
    if (attachment.storage_path || attachment.type === "link" || !isMetaMediaUrl(attachment.url)) {
      result.push(attachment);
      continue;
    }
    const file = await download(attachment.url, fetchImpl);
    if (!file) {
      result.push(attachment);
      continue;
    }
    const kind = attachmentKind(attachment.source_type ?? attachment.type, file.mime);
    if (kind === "link") {
      result.push({ ...attachment, type: "link" });
      continue;
    }
    const path = `${input.workspaceId}/${input.channel}/${year}/${month}/${input.messageId}-${index}.${extensionFor(file.mime, attachment.name)}`;
    const { error } = await admin.storage.from(INBOX_MEDIA_BUCKET).upload(path, file.bytes, { contentType: file.mime, upsert: true });
    if (error) {
      result.push({ ...attachment, type: kind, mime: file.mime });
      continue;
    }
    copied += 1;
    result.push({ ...attachment, type: kind, mime: file.mime, size: file.bytes.byteLength, storage_path: path });
  }
  if (copied) {
    await admin.from("messages").update({ attachments: result }).eq("id", input.messageId);
  }
  return { copied, attachments: result };
}
