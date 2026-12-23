import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { safeRandomId } from "@/lib/browser/safeBrowser";
import {
  buildMediaPath, mediaTypeFromMime, validateMediaFile,
  type SocialMediaItem, type SocialPostMode, type SocialTarget,
} from "@/lib/social/postRules";

/** Meta → Publicações: contrato em docs/meta-publicacoes.md (função `meta-social-publish`). */

export const SOCIAL_POSTS_BUCKET = "social-posts";

export type SocialPublishingOAuth = { appId: string; configId: string; graphVersion: string };
export type SocialPublishingPage = {
  page_id: string; page_name: string | null; ig_user_id: string | null; ig_username: string | null;
  last_error: string | null; created_at: string;
};
export type SocialPublishingStatus = { manager: boolean; oauth: SocialPublishingOAuth | null; pages: SocialPublishingPage[] };
export type SocialPageChoice = { id: string; name: string | null; igUsername: string | null; linkedHere: boolean; linkedElsewhere: boolean };
export type SocialConnectResult = { ok: boolean; results: { id: string; name: string | null; ok: boolean; message?: string | undefined }[] };

export type SocialPostStatus = "draft" | "scheduled" | "publishing" | "published" | "partial" | "failed" | "cancelled";
export type SocialNetworkStatus = "pending" | "published" | "failed";

/** Linha de `social_posts` (a tabela ainda não está nos tipos gerados). */
export type SocialPost = {
  id: string;
  workspace_id: string;
  page_id: string;
  targets: SocialTarget[];
  caption: string;
  link_url: string | null;
  media: SocialMediaItem[];
  status: SocialPostStatus;
  scheduled_at: string | null;
  published_at: string | null;
  fb_status: SocialNetworkStatus | null;
  fb_post_id: string | null;
  fb_error: string | null;
  ig_status: SocialNetworkStatus | null;
  ig_container_id: string | null;
  ig_media_id: string | null;
  ig_permalink: string | null;
  ig_error: string | null;
  attempts: number;
  locked_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type SaveSocialPostInput = {
  id?: string | undefined;
  pageId: string;
  targets: SocialTarget[];
  caption: string;
  linkUrl?: string | null | undefined;
  media: SocialMediaItem[];
  mode: SocialPostMode;
  /** Instante ISO (UTC); obrigatório com `mode: "schedule"`. */
  scheduledAt?: string | null | undefined;
};

async function callPublish<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("meta-social-publish", { body });
  if (error) {
    let message = "Não foi possível falar com a Meta. Tente de novo dentro de momentos.";
    try {
      const context = (error as { context?: Response | undefined }).context;
      const parsed = context ? await context.json() : null;
      if (parsed?.message) message = parsed.message;
    } catch {
      // mantém a mensagem genérica
    }
    throw new Error(message);
  }
  return data as T;
}

/** Estado da ligação para publicar: se o utilizador é gestor, dados do login e Páginas ligadas (sem token). */
export function useSocialPublishingStatus() {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["social-publishing-status", ws],
    enabled: !!ws,
    staleTime: 60_000,
    queryFn: () => callPublish<SocialPublishingStatus>({ action: "status", workspaceId: ws }),
  });
}

const OAUTH_STATE_KEY = "meta-social-publish-oauth";
export const SOCIAL_PUBLISHING_RETURN_PATH = "/dashboard/meta/publicacoes";

/** Abre o login da Meta só para publicar; o regresso é tratado em Meta → Publicações. */
export function startSocialPublishingLogin(oauth: SocialPublishingOAuth, workspaceId: string) {
  const state = safeRandomId();
  localStorage.setItem(OAUTH_STATE_KEY, JSON.stringify({ state, workspaceId, at: Date.now() }));
  const url = new URL(`https://www.facebook.com/${oauth.graphVersion}/dialog/oauth`);
  url.searchParams.set("client_id", oauth.appId);
  url.searchParams.set("redirect_uri", `${window.location.origin}${SOCIAL_PUBLISHING_RETURN_PATH}`);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("config_id", oauth.configId);
  window.location.assign(url.toString());
}

export type SocialPublishingReturn =
  | { ok: true; code: string; redirectUri: string }
  | { ok: false; message: string };

/**
 * Regresso do ecrã de autorização da Meta: valida o `state` guardado neste browser (uso único, 15 minutos)
 * e devolve o código a trocar por bilhete. Devolve null quando a URL não é um regresso do login.
 */
export function readSocialPublishingReturn(params: URLSearchParams, workspaceId: string): SocialPublishingReturn | null {
  const code = params.get("code");
  const denied = params.get("error");
  if (!code && !denied) return null;
  let saved: { state?: string | undefined; workspaceId?: string | undefined; at?: number | undefined } = {};
  try {
    saved = JSON.parse(localStorage.getItem(OAUTH_STATE_KEY) ?? "{}");
    localStorage.removeItem(OAUTH_STATE_KEY);
    if (typeof saved.at === "number" && Date.now() - saved.at > 15 * 60 * 1000) saved = {};
  } catch {
    // sem estado guardado: o pedido é recusado abaixo
  }
  if (denied || !code) return { ok: false, message: "A ligação ao Facebook foi cancelada." };
  if (!saved.state || saved.state !== params.get("state")) {
    return { ok: false, message: "Não foi possível validar o regresso do Facebook. Tente ligar de novo." };
  }
  if (saved.workspaceId !== workspaceId) {
    return { ok: false, message: "A organização mudou durante a ligação. Escolha a organização certa e ligue de novo." };
  }
  return { ok: true, code, redirectUri: `${window.location.origin}${SOCIAL_PUBLISHING_RETURN_PATH}` };
}

/** Publicações desta organização, lidas diretamente da tabela (RLS: membros). */
export function useSocialPosts() {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["social-posts", ws],
    enabled: !!ws,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from("social_posts")
        .select("*")
        .eq("workspace_id", ws)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw new Error("Não foi possível carregar as publicações. Tente de novo dentro de momentos.");
      return ((data ?? []) as SocialPost[]).map((post) => ({
        ...post,
        targets: Array.isArray(post.targets) ? post.targets : [],
        media: Array.isArray(post.media) ? post.media : [],
      }));
    },
    // Enquanto houver publicações a sair ou agendadas, a lista acompanha o agendador.
    refetchInterval: (query) =>
      query.state.data?.some((post) => post.status === "publishing" || post.status === "scheduled") ? 30_000 : false,
  });
}

export function useSocialPublishingActions() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const ws = currentWorkspace?.id;
  const invalidatePosts = () => queryClient.invalidateQueries({ queryKey: ["social-posts", ws] });
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["social-publishing-status", ws] });
    invalidatePosts();
  };
  return {
    oauth: (code: string, redirectUri: string) =>
      callPublish<{ ticket: string }>({ action: "oauth", workspaceId: ws, code, redirectUri }),
    listPages: (ticket: string) => callPublish<{ pages: SocialPageChoice[]; notice?: string | undefined }>({ action: "list_pages", workspaceId: ws, ticket }),
    connectPages: useMutation({
      mutationFn: (input: { ticket: string; pageIds: string[] }) =>
        callPublish<SocialConnectResult>({ action: "connect_pages", workspaceId: ws, ...input }),
      onSuccess: invalidateAll,
    }),
    disconnect: useMutation({
      mutationFn: (pageId: string) => callPublish<{ ok: boolean }>({ action: "disconnect", workspaceId: ws, pageId }),
      onSuccess: invalidateAll,
    }),
    save: useMutation({
      mutationFn: (post: SaveSocialPostInput) => callPublish<{ post: SocialPost }>({ action: "save", workspaceId: ws, post }),
      // Mesmo quando falha, a publicação pode ter mudado de estado no servidor.
      onSettled: invalidateAll,
    }),
    cancel: useMutation({
      mutationFn: (postId: string) => callPublish<{ ok: boolean }>({ action: "cancel", workspaceId: ws, postId }),
      onSettled: invalidatePosts,
    }),
    retry: useMutation({
      mutationFn: (postId: string) => callPublish<{ post: SocialPost }>({ action: "retry", workspaceId: ws, postId }),
      onSettled: invalidateAll,
    }),
    remove: useMutation({
      mutationFn: (postId: string) => callPublish<{ ok: boolean }>({ action: "delete", workspaceId: ws, postId }),
      onSettled: invalidatePosts,
    }),
  };
}

/** Carrega um ficheiro para o bucket privado, em workspaceId/userId/<uuid>.<ext>. */
export async function uploadSocialMedia(workspaceId: string, userId: string, file: File): Promise<SocialMediaItem> {
  const invalid = validateMediaFile(file);
  if (invalid) throw new Error(invalid);
  const path = buildMediaPath(workspaceId, userId, safeRandomId(), file.type);
  const type = mediaTypeFromMime(file.type);
  if (!path || !type) throw new Error("Formato não aceite. Use imagens JPEG ou PNG, ou vídeos MP4 ou MOV.");
  const { error } = await supabase.storage.from(SOCIAL_POSTS_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw new Error(`Não foi possível carregar «${file.name}». Tente de novo.`);
  return { path, type, mime: file.type };
}

/** Apaga ficheiros carregados que acabaram por não ser usados. Nunca falha a ação do utilizador. */
export async function discardSocialMedia(paths: string[]): Promise<void> {
  if (!paths.length) return;
  try {
    await supabase.storage.from(SOCIAL_POSTS_BUCKET).remove(paths);
  } catch {
    // limpeza de cortesia
  }
}

/** Links assinados (1 hora) para mostrar miniaturas dos ficheiros do bucket privado. */
export function useSocialMediaUrls(paths: string[]) {
  const unique = Array.from(new Set(paths.filter(Boolean))).sort();
  return useQuery({
    queryKey: ["social-media-urls", unique],
    enabled: unique.length > 0,
    staleTime: 45 * 60_000,
    gcTime: 50 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(SOCIAL_POSTS_BUCKET).createSignedUrls(unique, 3600);
      if (error) throw error;
      const urls: Record<string, string> = {};
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
      }
      return urls;
    },
  });
}
