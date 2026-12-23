/**
 * Regras das publicações no Facebook e no Instagram (Meta → Publicações).
 * Espelham a validação do servidor (função `meta-social-publish`, contrato em docs/meta-publicacoes.md):
 * o servidor decide sempre; aqui só se avisa o utilizador antes de enviar.
 */
import { fromZonedTime } from "date-fns-tz";

const TZ = "Europe/Lisbon";

export type SocialTarget = "facebook" | "instagram";
export type SocialMediaType = "image" | "video";
export type SocialMediaItem = { path: string; type: SocialMediaType; mime: string };
export type SocialPostMode = "draft" | "schedule" | "now";

export const SOCIAL_TARGETS: SocialTarget[] = ["facebook", "instagram"];
export const SOCIAL_TARGET_LABELS: Record<SocialTarget, string> = { facebook: "Facebook", instagram: "Instagram" };

export const CAPTION_MAX_LENGTH = 2200;
export const INSTAGRAM_MAX_HASHTAGS = 30;
export const MEDIA_MAX_FILES = 10;
export const MEDIA_MAX_BYTES = 100 * 1024 * 1024;
export const MEDIA_ALLOWED_MIMES = ["image/jpeg", "image/png", "video/mp4", "video/quicktime"] as const;
export const SCHEDULE_MIN_MINUTES = 2;
export const SCHEDULE_MAX_DAYS = 75;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
};

/** Comprimento da legenda tal como o servidor a conta. */
export function captionLength(caption: string): number {
  return caption.length;
}

/** Número de hashtags na legenda (#palavra, com letras acentuadas, algarismos e _). */
export function countHashtags(caption: string): number {
  return caption.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
}

export function mediaTypeFromMime(mime: string): SocialMediaType | null {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return null;
}

/** Extensão do ficheiro no bucket para um tipo aceite, ou null se o tipo não for aceite. */
export function mediaExtensionForMime(mime: string): string | null {
  return MIME_EXTENSIONS[mime] ?? null;
}

/** Caminho no bucket `social-posts`: workspaceId/userId/<uuid>.<ext>. */
export function buildMediaPath(workspaceId: string, userId: string, id: string, mime: string): string | null {
  const extension = mediaExtensionForMime(mime);
  return extension ? `${workspaceId}/${userId}/${id}.${extension}` : null;
}

/** Valida um ficheiro antes de o carregar. Devolve a mensagem de erro ou null. */
export function validateMediaFile(file: { type: string; size: number; name?: string | undefined }): string | null {
  const name = file.name ? `«${file.name}»` : "O ficheiro";
  if (!mediaExtensionForMime(file.type)) return `${name}: formato não aceite. Use imagens JPEG ou PNG, ou vídeos MP4 ou MOV.`;
  if (file.size > MEDIA_MAX_BYTES) return `${name}: excede o limite de 100 MB.`;
  if (file.size <= 0) return `${name}: o ficheiro está vazio.`;
  return null;
}

export function isValidLinkUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export type SocialPostDraft = {
  targets: SocialTarget[];
  caption: string;
  linkUrl?: string | null | undefined;
  media: SocialMediaItem[];
  /** A Página escolhida tem conta profissional de Instagram ligada (`ig_user_id`). */
  pageHasInstagram: boolean;
  /** Quando indicado, confirma que todos os ficheiros pertencem a esta organização. */
  workspaceId?: string | null | undefined;
};

export type SocialPostIssue = {
  code:
    | "no_target" | "instagram_unavailable" | "instagram_needs_media" | "instagram_jpeg_only"
    | "caption_too_long" | "too_many_hashtags" | "too_many_media" | "facebook_mixed_media"
    | "multiple_videos" | "link_needs_facebook" | "link_with_media" | "link_invalid"
    | "media_wrong_workspace" | "empty_post";
  message: string;
  /** Impede até guardar como rascunho; um rascunho só pode estar incompleto (sem ficheiros, sem texto, sem data). */
  blocksDraft: boolean;
};

/** Todos os problemas de uma publicação, por ordem de leitura do formulário. */
export function validatePostDraft(draft: SocialPostDraft): SocialPostIssue[] {
  const issues: SocialPostIssue[] = [];
  const add = (code: SocialPostIssue["code"], message: string, blocksDraft = true) => issues.push({ code, message, blocksDraft });
  const toFacebook = draft.targets.includes("facebook");
  const toInstagram = draft.targets.includes("instagram");
  const images = draft.media.filter((item) => item.type === "image");
  const videos = draft.media.filter((item) => item.type === "video");
  const link = (draft.linkUrl ?? "").trim();

  if (!toFacebook && !toInstagram) add("no_target", "Escolha pelo menos um destino: Facebook ou Instagram.");
  if (toInstagram && !draft.pageHasInstagram) {
    add("instagram_unavailable", "Esta Página não tem uma conta profissional de Instagram ligada. Retire o Instagram dos destinos.");
  }

  if (captionLength(draft.caption) > CAPTION_MAX_LENGTH) {
    add("caption_too_long", `A legenda tem ${captionLength(draft.caption)} caracteres. O máximo são ${CAPTION_MAX_LENGTH}.`);
  }
  if (toInstagram && countHashtags(draft.caption) > INSTAGRAM_MAX_HASHTAGS) {
    add("too_many_hashtags", `A legenda tem ${countHashtags(draft.caption)} hashtags. O Instagram aceita no máximo ${INSTAGRAM_MAX_HASHTAGS}.`);
  }

  if (draft.media.length > MEDIA_MAX_FILES) {
    add("too_many_media", `A publicação tem ${draft.media.length} ficheiros. O máximo são ${MEDIA_MAX_FILES}.`);
  }
  if (videos.length > 1) add("multiple_videos", "Cada publicação só pode ter um vídeo.");
  if (toFacebook && images.length > 0 && videos.length > 0) {
    add("facebook_mixed_media", "No Facebook não é possível juntar imagens e vídeo na mesma publicação.");
  }
  if (toInstagram && draft.media.length === 0) {
    add("instagram_needs_media", "O Instagram exige pelo menos uma imagem ou um vídeo.", false);
  }
  if (toInstagram && images.some((item) => item.mime !== "image/jpeg")) {
    add("instagram_jpeg_only", "O Instagram só aceita imagens JPEG. Substitua as imagens PNG ou retire o Instagram dos destinos.");
  }
  if (draft.workspaceId && draft.media.some((item) => !item.path.startsWith(`${draft.workspaceId}/`))) {
    add("media_wrong_workspace", "Há ficheiros que não pertencem a esta organização. Remova-os e carregue-os de novo.");
  }

  if (link) {
    if (!isValidLinkUrl(link)) add("link_invalid", "O link não é válido. Escreva o endereço completo, a começar por https://.");
    if (!toFacebook) add("link_needs_facebook", "O link só pode ser usado em publicações para o Facebook.");
    if (draft.media.length > 0) add("link_with_media", "Não é possível juntar um link e ficheiros na mesma publicação. Retire um dos dois.");
  }

  if (!draft.caption.trim() && draft.media.length === 0 && !link) {
    add("empty_post", "Escreva uma legenda, junte um ficheiro ou indique um link.", false);
  }
  return issues;
}

/** Problemas que impedem a ação escolhida: um rascunho pode estar incompleto, mas nunca inválido. */
export function blockingIssues(issues: SocialPostIssue[], mode: SocialPostMode): SocialPostIssue[] {
  return mode === "draft" ? issues.filter((issue) => issue.blocksDraft) : issues;
}

/**
 * Data ("YYYY-MM-DD") e hora ("HH:mm") escolhidas em Lisboa → instante ISO (UTC).
 * Não depende do fuso do browser. Devolve null se a data ou a hora não existirem.
 */
export function lisbonDateTimeToIso(ymd: string, hm: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd) || !/^\d{2}:\d{2}$/.test(hm)) return null;
  const [year, month, day] = ymd.split("-").map(Number);
  const [hour, minute] = hm.split(":").map(Number);
  const calendar = new Date(Date.UTC(year!, month! - 1, day));
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month! - 1 || calendar.getUTCDate() !== day) return null;
  if (hour! > 23 || minute! > 59) return null;
  const instant = fromZonedTime(`${ymd}T${hm}:00`, TZ);
  return Number.isNaN(instant.getTime()) ? null : instant.toISOString();
}

function lisbonParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

/** Instante → dia de calendário em Lisboa ("YYYY-MM-DD"), ou null se a data for inválida. */
export function isoToLisbonYmd(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = lisbonParts(date);
  return `${parts["year"]}-${parts["month"]}-${parts["day"]}`;
}

/** Instante → hora em Lisboa ("HH:mm"), ou null se a data for inválida. */
export function isoToLisbonHm(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = lisbonParts(date);
  return `${parts["hour"]}:${parts["minute"]}`;
}

/** "04/12/2026 às 18:30" (hora de Lisboa), ou "" se não houver data. */
export function formatLisbonDateTime(iso: string | null | undefined): string {
  const ymd = isoToLisbonYmd(iso);
  const hm = isoToLisbonHm(iso);
  if (!ymd || !hm) return "";
  const [year, month, day] = ymd.split("-");
  return `${day}/${month}/${year} às ${hm}`;
}

/** Valida o momento do agendamento: de 2 minutos a 75 dias a partir de agora. Devolve a mensagem ou null. */
export function validateSchedule(scheduledAtIso: string | null | undefined, now: Date = new Date()): string | null {
  if (!scheduledAtIso) return "Indique a data e a hora do agendamento (hora de Lisboa).";
  const at = new Date(scheduledAtIso).getTime();
  if (Number.isNaN(at)) return "A data ou a hora do agendamento não é válida.";
  if (at < now.getTime() + SCHEDULE_MIN_MINUTES * 60_000) {
    return `Escolha uma hora pelo menos ${SCHEDULE_MIN_MINUTES} minutos depois de agora.`;
  }
  if (at > now.getTime() + SCHEDULE_MAX_DAYS * 86_400_000) {
    return `Só é possível agendar até ${SCHEDULE_MAX_DAYS} dias de antecedência.`;
  }
  return null;
}
