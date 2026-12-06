// Meta → Publicações: sequência de chamadas à Graph API para publicar no Facebook e no Instagram.
// Sem acesso à base de dados: recebe o token da Página e os links assinados já criados, e devolve o
// resultado de cada rede. Nunca regista tokens, legendas ou links. Contrato: docs/meta-publicacoes.md.
import { isMetaId } from "../metaLeadAds/core.ts";
import { withMetaCode } from "../metaLeadAds/pageCandidates.ts";
import { type GraphResult, type MetaLeadAdsConfig, graphRequest } from "../metaLeadAds/pipeline.ts";

export const RECONNECT_MESSAGE = "A Meta recusou o acesso a esta Página. Volte a ligar a Página em Meta → Publicações.";
export const IG_LIMIT_MESSAGE = "O Instagram atingiu o limite diário de publicações desta conta. Tente de novo amanhã.";
export const IMAGE_MESSAGE = "A Meta não aceitou a imagem: confirme o formato (JPEG) e a proporção (entre 4:5 e 1,91:1 no Instagram).";
export const VIDEO_MESSAGE = "A Meta não aceitou o vídeo: use MP4 (H.264 com áudio AAC) dentro dos limites de duração e tamanho da rede.";
export const TEMPORARY_MESSAGE = "A Meta não respondeu. A publicação é tentada de novo automaticamente.";
export const UNCERTAIN_MESSAGE =
  "A Meta não confirmou a publicação a tempo. Veja na Página se já saiu antes de tentar de novo, para não publicar em duplicado.";
export const GENERIC_MESSAGE = "A Meta recusou a publicação.";
export const NO_INSTAGRAM_MESSAGE = "A Página já não tem uma conta profissional de Instagram ligada. Volte a ligar a Página em Meta → Publicações.";

export type FailureKind = "reconnect" | "ig_limit" | "image" | "video" | "temporary" | "uncertain" | "generic";

export type PublishFailure = {
  kind: FailureKind;
  /** Mensagem em português para o utilizador. */
  message: string;
  /** O agendador pode repetir sozinho (só erros temporários). */
  retryable: boolean;
  status: number;
  code: number | null;
  subcode: number | null;
};

type GraphFailure = Extract<GraphResult, { ok: false }>;

const IMAGE_SUBCODES = new Set([2207004, 2207005, 2207009, 2207052]);
const VIDEO_SUBCODES = new Set([2207026, 2207023, 1363019, 1363030, 1363033, 1363041, 1363127, 1363128]);
const TEMPORARY_CODES = new Set([1, 2, 4, 17, 32, 341, 613]);
const TEMPORARY_SUBCODES = new Set([2207001, 2207003, 2207020]);

const failure = (kind: FailureKind, message: string, result: GraphFailure): PublishFailure =>
  ({ kind, message, retryable: kind === "temporary", status: result.status, code: result.code, subcode: result.subcode });

/**
 * Traduz um erro da Graph numa mensagem clara. `committing` marca a chamada que torna a publicação
 * visível: se essa chamada ficar sem resposta não se sabe se saiu, e por isso nunca é repetida sozinha.
 */
export function classifyGraphError(result: GraphFailure, options: { committing?: boolean } = {}): PublishFailure {
  const { code, subcode, status } = result;
  if (code === 190 || code === 102 || code === 10 || (code !== null && code >= 200 && code <= 299) || (code === 100 && subcode === 33)) {
    return failure("reconnect", RECONNECT_MESSAGE, result);
  }
  if (subcode === 2207042) return failure("ig_limit", IG_LIMIT_MESSAGE, result);
  if ((subcode !== null && IMAGE_SUBCODES.has(subcode)) || code === 324 || code === 36000 || code === 36001 || code === 36003) {
    return failure("image", IMAGE_MESSAGE, result);
  }
  if ((subcode !== null && VIDEO_SUBCODES.has(subcode)) || code === 352 || code === 6000 || code === 6001) {
    return failure("video", VIDEO_MESSAGE, result);
  }
  if (code === null && (status === 502 || status === 504)) {
    return options.committing ? failure("uncertain", UNCERTAIN_MESSAGE, result) : failure("temporary", TEMPORARY_MESSAGE, result);
  }
  if ((code !== null && TEMPORARY_CODES.has(code)) || (subcode !== null && TEMPORARY_SUBCODES.has(subcode)) || (code === null && status >= 500)) {
    // Na chamada que publica, a Meta devolve por vezes estes erros depois de a publicação já ter saído.
    return options.committing ? failure("uncertain", UNCERTAIN_MESSAGE, result) : failure("temporary", TEMPORARY_MESSAGE, result);
  }
  return failure("generic", withMetaCode(GENERIC_MESSAGE, subcode ?? code), result);
}

export type PublishDeps = {
  config: MetaLeadAdsConfig;
  /** Token da Página (nunca sai do servidor). */
  token: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** Tempo máximo à espera do vídeo do Instagram nesta chamada (por omissão 40 s). */
  pollBudgetMs?: number;
  pollIntervalMs?: number;
  /** Limite da chamada que envia um vídeo para o Facebook (por omissão 45 s). */
  videoTimeoutMs?: number;
};

export type PublishMedia = { type: "image" | "video"; url: string };

export type NetworkOutcome =
  | { status: "published"; id: string | null; permalink: string | null }
  /** Vídeo do Instagram ainda em processamento: guardar o contentor e retomar mais tarde. */
  | { status: "processing"; containerId: string }
  /** `containerId` preenchido quando o contentor ainda pode ser retomado numa nova tentativa. */
  | { status: "failed"; failure: PublishFailure; containerId: string | null };

const failed = (result: GraphFailure, committing = false, containerId: string | null = null): NetworkOutcome =>
  ({ status: "failed", failure: classifyGraphError(result, { committing }), containerId });

const INVALID_RESPONSE: GraphFailure = { ok: false, status: 502, code: null, subcode: null };

const post = (deps: PublishDeps, path: string, body: Record<string, string>, timeoutMs?: number) =>
  graphRequest(deps.config, deps.token, path, { method: "POST", body, fetchImpl: deps.fetchImpl, ...(timeoutMs ? { timeoutMs } : {}) });
const get = (deps: PublishDeps, path: string, fields: string) =>
  graphRequest(deps.config, deps.token, path, { params: { fields }, fetchImpl: deps.fetchImpl });

const idOf = (data: unknown, key = "id"): string | null => {
  const value = (data as Record<string, unknown> | null)?.[key];
  return typeof value === "string" && /^[\d_]{1,128}$/.test(value) ? value : null;
};

export type FacebookInput = { pageId: string; caption: string; linkUrl: string | null; media: readonly PublishMedia[] };

/** Publica na Página do Facebook: texto/link, uma imagem, várias imagens ou um vídeo. */
export async function publishToFacebook(deps: PublishDeps, input: FacebookInput): Promise<NetworkOutcome> {
  const { pageId, caption, media } = input;
  const done = (result: GraphResult, key = "id"): NetworkOutcome => {
    if (result.ok === false) return failed(result, true);
    const id = idOf(result.data, key) ?? idOf(result.data);
    // Resposta 200 sem identificador legível: a publicação saiu, só não se sabe o id.
    return { status: "published", id, permalink: null };
  };

  const video = media.find((item) => item.type === "video");
  if (video) {
    const body: Record<string, string> = { file_url: video.url };
    if (caption) body.description = caption;
    return done(await post(deps, `${pageId}/videos`, body, deps.videoTimeoutMs ?? 45_000));
  }

  if (media.length === 0) {
    const body: Record<string, string> = {};
    if (caption) body.message = caption;
    if (input.linkUrl) body.link = input.linkUrl;
    return done(await post(deps, `${pageId}/feed`, body, 20_000));
  }

  if (media.length === 1) {
    const body: Record<string, string> = { url: media[0].url };
    if (caption) body.caption = caption;
    return done(await post(deps, `${pageId}/photos`, body, 30_000), "post_id");
  }

  // Várias imagens: cada uma sem publicar, depois uma publicação que as junta.
  const photoIds: string[] = [];
  for (const item of media) {
    const uploaded = await post(deps, `${pageId}/photos`, { url: item.url, published: "false" }, 30_000);
    if (uploaded.ok === false) return failed(uploaded);
    const id = idOf(uploaded.data);
    if (!id) return failed(INVALID_RESPONSE);
    photoIds.push(id);
  }
  const body: Record<string, string> = { attached_media: JSON.stringify(photoIds.map((id) => ({ media_fbid: id }))) };
  if (caption) body.message = caption;
  return done(await post(deps, `${pageId}/feed`, body, 20_000));
}

export type InstagramInput = {
  igUserId: string;
  caption: string;
  media: readonly PublishMedia[];
  /** Contentor criado numa tentativa anterior (vídeo em processamento): retoma em vez de criar outro. */
  containerId?: string | null;
  /** Chamado logo que o contentor final existe, para ficar guardado antes de publicar. */
  onContainer?: (containerId: string) => Promise<void> | void;
};

type ContainerState = "FINISHED" | "IN_PROGRESS" | "PUBLISHED" | "ERROR" | "EXPIRED";

async function containerState(deps: PublishDeps, containerId: string): Promise<{ state: ContainerState } | { error: GraphFailure }> {
  const result = await get(deps, containerId, "status_code");
  if (result.ok === false) return { error: result };
  const value = (result.data as { status_code?: unknown }).status_code;
  if (value === "FINISHED" || value === "PUBLISHED" || value === "ERROR" || value === "EXPIRED") return { state: value };
  return { state: "IN_PROGRESS" };
}

async function instagramPermalink(deps: PublishDeps, mediaId: string): Promise<string | null> {
  try {
    const result = await get(deps, mediaId, "permalink");
    const value = result.ok ? (result.data as { permalink?: unknown }).permalink : null;
    return typeof value === "string" && value.startsWith("https://") && value.length <= 500 ? value : null;
  } catch {
    return null;
  }
}

/** O limite diário de publicações da conta está esgotado? Melhor esforço: só recusa quando a Meta o diz. */
async function instagramLimit(deps: PublishDeps, igUserId: string): Promise<NetworkOutcome | null> {
  const result = await get(deps, `${igUserId}/content_publishing_limit`, "quota_usage,config");
  if (result.ok === false) {
    const reason = classifyGraphError(result);
    return reason.kind === "reconnect" ? { status: "failed", failure: reason, containerId: null } : null;
  }
  const row = ((result.data as { data?: unknown }).data as { quota_usage?: unknown; config?: { quota_total?: unknown } }[] | undefined)?.[0];
  const used = typeof row?.quota_usage === "number" ? row.quota_usage : null;
  const total = typeof row?.config?.quota_total === "number" ? row.config.quota_total : null;
  if (used !== null && total !== null && total > 0 && used >= total) {
    return { status: "failed", failure: failure("ig_limit", IG_LIMIT_MESSAGE, { ok: false, status: 400, code: 9, subcode: 2207042 }), containerId: null };
  }
  return null;
}

/** Publica um contentor pronto. Sem resposta, confirma pelo estado do contentor se chegou a sair. */
async function publishContainer(deps: PublishDeps, igUserId: string, containerId: string): Promise<NetworkOutcome> {
  const result = await post(deps, `${igUserId}/media_publish`, { creation_id: containerId }, 30_000);
  if (result.ok) {
    const id = idOf(result.data);
    return { status: "published", id, permalink: id ? await instagramPermalink(deps, id) : null };
  }
  // Contentor ainda não está pronto: o agendador retoma.
  if (result.subcode === 2207027 || result.code === 9007) return { status: "processing", containerId };
  const reason = classifyGraphError(result, { committing: true });
  if (reason.kind === "uncertain" || reason.kind === "temporary") {
    const check = await containerState(deps, containerId);
    if ("state" in check && check.state === "PUBLISHED") return { status: "published", id: null, permalink: null };
    // O contentor fica guardado: uma nova tentativa retoma-o e nunca publica duas vezes.
    return { status: "failed", failure: reason, containerId };
  }
  return { status: "failed", failure: reason, containerId: null };
}

/** Espera pelo processamento (vídeo) dentro do tempo disponível e publica quando terminar. */
async function awaitAndPublish(deps: PublishDeps, igUserId: string, containerId: string): Promise<NetworkOutcome> {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const deadline = now() + (deps.pollBudgetMs ?? 40_000);
  const interval = deps.pollIntervalMs ?? 4_000;
  for (;;) {
    const check = await containerState(deps, containerId);
    if ("error" in check) {
      const reason = classifyGraphError(check.error);
      // Sem resposta: o contentor continua válido e é retomado. Outro erro: o contentor é abandonado.
      if (reason.kind === "temporary") return { status: "processing", containerId };
      return { status: "failed", failure: reason, containerId: null };
    }
    if (check.state === "FINISHED") return publishContainer(deps, igUserId, containerId);
    if (check.state === "PUBLISHED") return { status: "published", id: null, permalink: null };
    if (check.state === "ERROR" || check.state === "EXPIRED") {
      return { status: "failed", failure: failure("video", VIDEO_MESSAGE, { ok: false, status: 400, code: null, subcode: null }), containerId: null };
    }
    if (now() + interval > deadline) return { status: "processing", containerId };
    await sleep(interval);
  }
}

/** Publica na conta profissional de Instagram: imagem, vídeo (Reels) ou carrossel (2 a 10). */
export async function publishToInstagram(deps: PublishDeps, input: InstagramInput): Promise<NetworkOutcome> {
  const { igUserId, caption, media } = input;
  if (!isMetaId(igUserId)) {
    return { status: "failed", failure: failure("reconnect", NO_INSTAGRAM_MESSAGE, { ok: false, status: 400, code: null, subcode: null }), containerId: null };
  }
  // Retomar um contentor já criado: não se cria outro nem se volta a contar para o limite diário.
  if (input.containerId && isMetaId(input.containerId)) return awaitAndPublish(deps, igUserId, input.containerId);

  if (media.length === 0) {
    return { status: "failed", failure: failure("generic", "O Instagram exige pelo menos uma imagem ou um vídeo.", { ok: false, status: 400, code: null, subcode: null }), containerId: null };
  }
  const limited = await instagramLimit(deps, igUserId);
  if (limited) return limited;

  const create = async (body: Record<string, string>): Promise<{ id: string } | { outcome: NetworkOutcome }> => {
    const result = await post(deps, `${igUserId}/media`, body, 30_000);
    if (result.ok === false) return { outcome: failed(result) };
    const id = idOf(result.data);
    return id ? { id } : { outcome: failed(INVALID_RESPONSE) };
  };

  let containerId: string;
  if (media.length === 1) {
    const item = media[0];
    const body: Record<string, string> = item.type === "video" ? { media_type: "REELS", video_url: item.url } : { image_url: item.url };
    if (caption) body.caption = caption;
    const created = await create(body);
    if ("outcome" in created) return created.outcome;
    containerId = created.id;
  } else {
    const children: string[] = [];
    for (const item of media) {
      const created = await create(item.type === "video"
        ? { media_type: "VIDEO", video_url: item.url, is_carousel_item: "true" }
        : { image_url: item.url, is_carousel_item: "true" });
      if ("outcome" in created) return created.outcome;
      children.push(created.id);
    }
    const body: Record<string, string> = { media_type: "CAROUSEL", children: children.join(",") };
    if (caption) body.caption = caption;
    const created = await create(body);
    if ("outcome" in created) return created.outcome;
    containerId = created.id;
  }

  try {
    await input.onContainer?.(containerId);
  } catch {
    // guardar o contentor é uma salvaguarda; falhar aqui não impede a publicação
  }
  if (media.some((item) => item.type === "video")) return awaitAndPublish(deps, igUserId, containerId);
  return publishContainer(deps, igUserId, containerId);
}
