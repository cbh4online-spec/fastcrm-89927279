// Anexos enviados pelo WhatsApp (imagem, vídeo, PDF): regras únicas para o browser e para o servidor.
// Código puro (sem Deno nem browser), para ser testado com o Vitest e importado pelas funções.
//
// Limites comuns aos fornecedores suportados (Z-API/Zapy e WAScript) e já compatíveis com a
// linha oficial da Meta: imagem JPEG/PNG até 5 MB, vídeo MP4/3GP até 16 MB, PDF até 15 MB
// (o WAScript recebe em base64 e o FastCRM limita-o a 15 MB). O bucket `inbox-media` é privado
// (leitura só por membros do workspace) e aceita até 25 MB.

export type WaAttachmentKind = "image" | "video" | "document";

export interface WaAttachmentRule {
  mime: string;
  extensions: string[];
  kind: WaAttachmentKind;
  maxBytes: number;
  label: string;
}

const MB = 1024 * 1024;

export const WA_ATTACHMENT_BUCKET = "inbox-media";
export const WA_ATTACHMENT_MAX_FILES = 5;
/** Texto até este tamanho segue como legenda do primeiro anexo; acima disso, numa mensagem própria. */
export const WA_CAPTION_MAX = 1024;
/** Validade do endereço assinado entregue ao fornecedor para descarregar o ficheiro. */
export const WA_PROVIDER_URL_TTL_SECONDS = 600;

export const WA_ATTACHMENT_RULES: WaAttachmentRule[] = [
  { mime: "image/jpeg", extensions: ["jpg", "jpeg"], kind: "image", maxBytes: 5 * MB, label: "Imagem JPEG" },
  { mime: "image/png", extensions: ["png"], kind: "image", maxBytes: 5 * MB, label: "Imagem PNG" },
  { mime: "video/mp4", extensions: ["mp4"], kind: "video", maxBytes: 16 * MB, label: "Vídeo MP4" },
  { mime: "video/3gpp", extensions: ["3gp"], kind: "video", maxBytes: 16 * MB, label: "Vídeo 3GP" },
  { mime: "application/pdf", extensions: ["pdf"], kind: "document", maxBytes: 15 * MB, label: "PDF" },
];

/** Valor para o atributo `accept` do seletor de ficheiros. */
export const WA_ATTACHMENT_ACCEPT = [
  ...WA_ATTACHMENT_RULES.flatMap((r) => r.extensions.map((e) => `.${e}`)),
  ...WA_ATTACHMENT_RULES.map((r) => r.mime),
].join(",");

export type WaAttachmentErrorCode =
  | "ATTACHMENT_UNSUPPORTED_TYPE"
  | "ATTACHMENT_TOO_LARGE"
  | "ATTACHMENT_EMPTY"
  | "ATTACHMENT_TYPE_MISMATCH"
  | "ATTACHMENT_FORBIDDEN"
  | "ATTACHMENT_NOT_FOUND"
  | "ATTACHMENT_TOO_MANY";

export type WaCheck<T> = ({ ok: true } & T) | { ok: false; code: WaAttachmentErrorCode; message: string };

const formatMb = (bytes: number) => `${Math.round(bytes / MB)} MB`;

const SUPPORTED_LIST = "JPEG, PNG, MP4, 3GP ou PDF";

/** Extensão do nome do ficheiro, em minúsculas, sem o ponto. */
export function fileExtension(name: string | null | undefined): string {
  const m = String(name ?? "").toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return m ? m[1]! : "";
}

/** Nome seguro para mostrar e enviar: sem pastas, sem caracteres de controlo, até 120 caracteres. */
export function safeAttachmentName(name: string | null | undefined, fallback = "anexo"): string {
  const base = String(name ?? "").split(/[\\/]/).pop() ?? "";
  // deno-lint-ignore no-control-regex
  const clean = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= 120) return clean;
  const ext = fileExtension(clean);
  return ext ? `${clean.slice(0, 115 - ext.length)}….${ext}` : clean.slice(0, 120);
}

export function ruleForExtension(ext: string): WaAttachmentRule | null {
  return WA_ATTACHMENT_RULES.find((r) => r.extensions.includes(ext.toLowerCase())) ?? null;
}

/**
 * Verificação do que o utilizador declarou (nome, tipo e tamanho), feita no browser antes de carregar
 * e repetida no servidor antes de dar o endereço de carregamento. Não substitui a verificação dos bytes.
 */
export function checkDeclaredAttachment(input: {
  fileName: string;
  mimeType?: string | null | undefined;
  size: number;
}): WaCheck<{ rule: WaAttachmentRule }> {
  const rule = ruleForExtension(fileExtension(input.fileName));
  if (!rule) {
    return { ok: false, code: "ATTACHMENT_UNSUPPORTED_TYPE", message: `Formato não suportado. Use ${SUPPORTED_LIST}.` };
  }
  const declared = (input.mimeType ?? "").toLowerCase().split(";")[0]!.trim();
  if (declared && declared !== "application/octet-stream" && declared !== rule.mime) {
    return { ok: false, code: "ATTACHMENT_TYPE_MISMATCH", message: "O tipo do ficheiro não corresponde à extensão." };
  }
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { ok: false, code: "ATTACHMENT_EMPTY", message: "O ficheiro está vazio." };
  }
  if (input.size > rule.maxBytes) {
    return {
      ok: false,
      code: "ATTACHMENT_TOO_LARGE",
      message: `${rule.label} até ${formatMb(rule.maxBytes)}. Este ficheiro tem ${(input.size / MB).toFixed(1)} MB.`,
    };
  }
  return { ok: true, rule };
}

/** Tipo real do ficheiro pelos primeiros bytes. Devolve null quando não é um formato suportado. */
export function sniffAttachmentMime(head: Uint8Array): string | null {
  const at = (i: number) => head[i] ?? -1;
  const ascii = (from: number, len: number) =>
    String.fromCharCode(...Array.from(head.subarray(from, from + len)));
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "image/jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => at(i) === b)) return "image/png";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  if (ascii(4, 4) === "ftyp") {
    const brand = ascii(8, 4).toLowerCase();
    if (brand.startsWith("3g")) return "video/3gpp";
    // Marcas ISO/MP4 comuns. QuickTime (qt) fica de fora: a Meta e o WhatsApp não o garantem.
    if (["isom", "iso2", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "m4v ", "mmp4"].includes(brand)) {
      return "video/mp4";
    }
  }
  return null;
}

/** Caminho no bucket para um anexo enviado: `<workspace>/whatsapp-out/<ano>/<mês>/<uuid>.<ext>`. */
export function buildAttachmentPath(workspaceId: string, rule: WaAttachmentRule, now: Date, id: string): string {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${workspaceId}/whatsapp-out/${yyyy}/${mm}/${id}.${rule.extensions[0]}`;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH_RE = new RegExp(`^(${UUID})/whatsapp-out/\\d{4}/\\d{2}/${UUID}\\.(jpg|png|mp4|3gp|pdf)$`, "i");

/** Só aceita caminhos criados pelo FastCRM para anexos deste workspace (isolamento entre workspaces). */
export function isWorkspaceAttachmentPath(workspaceId: string, path: unknown): path is string {
  if (typeof path !== "string" || typeof workspaceId !== "string") return false;
  const m = path.match(PATH_RE);
  return !!m && m[1]!.toLowerCase() === workspaceId.toLowerCase();
}

export interface PreparedAttachment {
  storagePath: string;
  kind: WaAttachmentKind;
  mime: string;
  size: number;
  fileName: string;
}

/**
 * Validação no servidor do ficheiro já carregado, antes de o entregar ao fornecedor:
 * caminho do próprio workspace, ficheiro existente, tamanho dentro do limite e tipo real (pelos bytes)
 * igual ao da extensão. `download` lê o ficheiro do bucket privado.
 */
export async function prepareOutgoingAttachment(
  input: { workspaceId: string; storagePath: unknown; fileName?: string | null | undefined },
  deps: { download: (path: string) => Promise<{ size: number; head: Uint8Array } | null> },
): Promise<WaCheck<{ attachment: PreparedAttachment }>> {
  if (!isWorkspaceAttachmentPath(input.workspaceId, input.storagePath)) {
    return { ok: false, code: "ATTACHMENT_FORBIDDEN", message: "Este anexo não pertence a este workspace." };
  }
  const path = input.storagePath;
  const rule = ruleForExtension(fileExtension(path));
  if (!rule) return { ok: false, code: "ATTACHMENT_UNSUPPORTED_TYPE", message: `Formato não suportado. Use ${SUPPORTED_LIST}.` };

  const stored = await deps.download(path);
  if (!stored) return { ok: false, code: "ATTACHMENT_NOT_FOUND", message: "O anexo não foi encontrado. Volte a escolher o ficheiro." };
  if (stored.size <= 0) return { ok: false, code: "ATTACHMENT_EMPTY", message: "O ficheiro está vazio." };
  if (stored.size > rule.maxBytes) {
    return { ok: false, code: "ATTACHMENT_TOO_LARGE", message: `${rule.label} até ${formatMb(rule.maxBytes)}.` };
  }
  const real = sniffAttachmentMime(stored.head);
  const realRule = real ? WA_ATTACHMENT_RULES.find((r) => r.mime === real) : null;
  if (!realRule || realRule.kind !== rule.kind) {
    return { ok: false, code: "ATTACHMENT_TYPE_MISMATCH", message: "O conteúdo do ficheiro não corresponde ao formato indicado." };
  }
  const fallbackName = `${rule.kind === "document" ? "documento" : rule.kind === "video" ? "video" : "imagem"}.${rule.extensions[0]}`;
  let fileName = safeAttachmentName(input.fileName, fallbackName);
  if (!realRule.extensions.includes(fileExtension(fileName))) fileName = `${fileName}.${realRule.extensions[0]}`;
  return {
    ok: true,
    attachment: { storagePath: path, kind: realRule.kind, mime: realRule.mime, size: stored.size, fileName },
  };
}

/** Divide o texto: legenda do primeiro anexo, ou mensagem própria antes dos anexos se for longo. */
export function splitTextForAttachments(text: string | null | undefined): { leadingText: string | null; caption: string | null } {
  const t = String(text ?? "").trim();
  if (!t) return { leadingText: null, caption: null };
  if (t.length <= WA_CAPTION_MAX) return { leadingText: null, caption: t };
  return { leadingText: t, caption: null };
}

/** Registo do anexo no histórico da conversa. Nunca guarda endereços (assinados ou do fornecedor). */
export function attachmentHistoryRecord(a: PreparedAttachment, status: "sent" | "failed", caption?: string | null) {
  return {
    type: a.kind,
    name: a.fileName,
    mime: a.mime,
    size: a.size,
    storage_path: a.storagePath,
    status,
    ...(caption ? { caption } : {}),
  };
}

/** Texto curto para a lista de conversas e para o histórico. */
export function attachmentPreview(a: Pick<PreparedAttachment, "kind" | "fileName">, caption?: string | null): string {
  if (caption) return caption;
  if (a.kind === "image") return "[Imagem]";
  if (a.kind === "video") return "[Vídeo]";
  return `[Documento: ${a.fileName}]`;
}
