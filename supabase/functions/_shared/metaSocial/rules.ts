// Meta → Publicações: regras de validação e de estado de uma publicação (Facebook e Instagram).
// Lógica pura, sem dependências; espelhada na interface em `src/lib/social/postRules.ts`.
// Contrato: docs/meta-publicacoes.md.

export type SocialTarget = "facebook" | "instagram";
export type SocialMediaType = "image" | "video";
export type SocialMedia = { path: string; type: SocialMediaType; mime: string };
export type SocialPostMode = "draft" | "schedule" | "now";

export const CAPTION_MAX = 2200;
export const HASHTAGS_MAX = 30;
export const MEDIA_MAX = 10;
export const SCHEDULE_MIN_MINUTES = 2;
export const SCHEDULE_MAX_DAYS = 75;
/** Erros temporários: a publicação volta a `scheduled` até esta tentativa; depois fica `failed`. */
export const MAX_TRANSIENT_ATTEMPTS = 3;
/** Vídeo do Instagram em processamento: o agendador retoma até esta tentativa; depois desiste. */
export const MAX_PROCESSING_ATTEMPTS = 6;

export const IMAGE_MIMES: readonly string[] = ["image/jpeg", "image/png"];
export const VIDEO_MIMES: readonly string[] = ["video/mp4", "video/quicktime"];

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MEDIA_PATH_RE = new RegExp(`^${UUID}/${UUID}/[A-Za-z0-9][A-Za-z0-9._-]{0,119}$`, "i");

/** Hashtags como o Instagram as conta: «#» seguido de letras, números ou «_». */
export function countHashtags(caption: string): number {
  return caption.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
}

/** «image» ou «video» a partir do tipo do ficheiro; null se o formato não é aceite. */
export function mediaTypeFromMime(mime: string): SocialMediaType | null {
  const value = mime.trim().toLowerCase();
  if (IMAGE_MIMES.includes(value)) return "image";
  if (VIDEO_MIMES.includes(value)) return "video";
  return null;
}

/** O caminho é `workspaceId/userId/<ficheiro>` desta organização, sem segmentos estranhos. */
export function isWorkspaceMediaPath(path: string, workspaceId: string): boolean {
  if (typeof path !== "string" || path.includes("..") || path.includes("//")) return false;
  if (!path.toLowerCase().startsWith(`${workspaceId.toLowerCase()}/`)) return false;
  return MEDIA_PATH_RE.test(path);
}

/** Pasta e nome do ficheiro, para o procurar no bucket. */
export function splitMediaPath(path: string): { folder: string; name: string } {
  const index = path.lastIndexOf("/");
  return { folder: path.slice(0, index), name: path.slice(index + 1) };
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export type PostDraft = {
  targets: readonly string[];
  caption: string;
  linkUrl: string | null;
  media: readonly SocialMedia[];
  mode: SocialPostMode;
  /** ISO 8601; obrigatório em `schedule`. */
  scheduledAt: string | null;
};

export type PostContext = {
  workspaceId: string;
  /** A Página escolhida tem conta profissional de Instagram ligada (`ig_user_id`). */
  pageHasInstagram: boolean;
  now: Date;
};

/**
 * Valida uma publicação. Devolve as mensagens (em português) de tudo o que está errado; lista vazia = válida.
 * Um rascunho pode estar incompleto (sem media para o Instagram, sem texto, sem data), mas nunca
 * pode guardar algo que a Meta recusaria pela forma (limites, formatos, caminhos de outra organização).
 */
export function validatePost(post: PostDraft, context: PostContext): string[] {
  const errors: string[] = [];
  const targets = [...new Set(post.targets)];
  const facebook = targets.includes("facebook");
  const instagram = targets.includes("instagram");
  const complete = post.mode !== "draft";

  if (!targets.length) errors.push("Escolha pelo menos um destino (Facebook ou Instagram).");
  if (targets.some((target) => target !== "facebook" && target !== "instagram") || targets.length !== post.targets.length) {
    errors.push("Os destinos da publicação não são válidos.");
  }
  if (instagram && !context.pageHasInstagram) {
    errors.push("Esta Página não tem uma conta profissional de Instagram ligada.");
  }

  if (post.caption.length > CAPTION_MAX) errors.push(`A legenda tem mais de ${CAPTION_MAX} caracteres.`);
  if (instagram && countHashtags(post.caption) > HASHTAGS_MAX) {
    errors.push(`O Instagram aceita no máximo ${HASHTAGS_MAX} hashtags por publicação.`);
  }

  const media = post.media;
  if (media.length > MEDIA_MAX) errors.push(`Uma publicação leva no máximo ${MEDIA_MAX} ficheiros.`);
  if (media.some((item) => !isWorkspaceMediaPath(item.path, context.workspaceId))) {
    errors.push("Há ficheiros que não pertencem a esta organização. Volte a carregá-los.");
  }
  if (new Set(media.map((item) => item.path)).size !== media.length) errors.push("O mesmo ficheiro está repetido na publicação.");
  if (media.some((item) => mediaTypeFromMime(item.mime) !== item.type)) {
    errors.push("Só são aceites imagens JPEG ou PNG e vídeos MP4 ou MOV.");
  }
  const images = media.filter((item) => item.type === "image");
  const videos = media.filter((item) => item.type === "video");
  if (videos.length > 1) errors.push("Só é possível um vídeo por publicação.");
  if (facebook && images.length > 0 && videos.length > 0) {
    errors.push("No Facebook não é possível misturar imagens e vídeo na mesma publicação.");
  }
  if (instagram && images.some((item) => item.mime.trim().toLowerCase() !== "image/jpeg")) {
    errors.push("O Instagram só aceita imagens em JPEG.");
  }
  if (instagram && complete && media.length === 0) {
    errors.push("O Instagram exige pelo menos uma imagem ou um vídeo.");
  }

  const link = post.linkUrl?.trim() ?? "";
  if (link) {
    if (!facebook) errors.push("A ligação só pode ser usada em publicações do Facebook.");
    if (media.length > 0) errors.push("A ligação só pode ser usada em publicações sem imagens nem vídeo.");
    if (link.length > 2000 || !isHttpUrl(link)) errors.push("A ligação não é um endereço válido (tem de começar por https://).");
  }
  if (complete && facebook && !post.caption.trim() && !link && media.length === 0) {
    errors.push("Escreva um texto, junte uma ligação ou carregue uma imagem ou um vídeo.");
  }

  if (post.mode === "schedule") {
    const at = post.scheduledAt ? Date.parse(post.scheduledAt) : NaN;
    const now = context.now.getTime();
    if (!Number.isFinite(at)) errors.push("Indique a data e a hora da publicação.");
    else if (at < now + SCHEDULE_MIN_MINUTES * 60_000) {
      errors.push(`A data tem de estar pelo menos ${SCHEDULE_MIN_MINUTES} minutos no futuro.`);
    } else if (at > now + SCHEDULE_MAX_DAYS * 86_400_000) {
      errors.push(`Só é possível agendar até ${SCHEDULE_MAX_DAYS} dias.`);
    }
  } else if (post.scheduledAt && !Number.isFinite(Date.parse(post.scheduledAt))) {
    errors.push("A data da publicação não é válida.");
  }
  return errors;
}

/** Resultado de uma rede depois de uma tentativa. */
export type NetworkAttempt =
  | "published"
  /** Falhou de vez (o utilizador pode repetir à mão). */
  | "failed"
  /** Erro temporário: o agendador tenta de novo. */
  | "retry"
  /** Vídeo do Instagram ainda em processamento: o agendador retoma. */
  | "processing";

export const PROCESSING_TIMEOUT_MESSAGE =
  "O Instagram não terminou de processar o vídeo. Confirme o formato (MP4, H.264, até 15 minutos) e tente de novo.";

/** Aplica os limites de tentativas: ao 3.º erro temporário ou à 6.ª espera pelo vídeo, a rede fica `failed`. */
export function limitAttempts(attempt: NetworkAttempt, attempts: number): NetworkAttempt {
  if (attempt === "retry" && attempts >= MAX_TRANSIENT_ATTEMPTS) return "failed";
  if (attempt === "processing" && attempts >= MAX_PROCESSING_ATTEMPTS) return "failed";
  return attempt;
}

export type PostStatus = "scheduled" | "publishing" | "published" | "partial" | "failed";

/**
 * Estado da publicação a partir do estado de cada rede de destino (já com os limites aplicados):
 * à espera de vídeo → `publishing`; à espera de nova tentativa → `scheduled`; depois
 * `published` (todas), `failed` (todas falharam) ou `partial`.
 */
export function resolvePostStatus(networks: readonly NetworkAttempt[]): PostStatus {
  if (!networks.length) return "failed";
  if (networks.includes("processing")) return "publishing";
  if (networks.includes("retry")) return "scheduled";
  if (networks.every((state) => state === "published")) return "published";
  if (networks.every((state) => state === "failed")) return "failed";
  return "partial";
}
