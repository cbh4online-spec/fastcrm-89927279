import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { CategoryNode } from "@/lib/store/categoryTree";
import {
  firstSlideImage,
  readStoreBoot,
  storeBootTime,
  type BootImage,
} from "@/lib/store/storeBoot";
import { customDomainCandidates, isPlatformHost } from "@/lib/store/storeHost";

/**
 * As primeiras leituras de uma loja, partilhadas entre os hooks das páginas e a antecipação feita
 * no arranque (`prefetchStorefront`). Este ficheiro entra no código inicial de todas as páginas:
 * não importar aqui nada além do cliente.
 */

// public_store_settings, public_workspaces e a RPC ainda não estão nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isWorkspaceId = (param: string) => UUID_REGEX.test(param);

export interface ResolvedStore {
  workspaceId: string;
  slug: string;
}

/** Loja a que pertence um domínio próprio (store_settings.custom_domain); null = nenhuma. */
export const customDomainStoreQuery = (hostname: string) => ({
  queryKey: ["custom-domain-store", hostname] as const,
  staleTime: 5 * 60 * 1000,
  retry: false,
  queryFn: async (): Promise<ResolvedStore | null> => {
    const { data } = await sb
      .from("public_store_settings")
      .select("store_slug, workspace_id")
      .in("custom_domain", customDomainCandidates(hostname))
      .not("store_slug", "is", null)
      .limit(1)
      .maybeSingle();
    return data?.store_slug && data.workspace_id
      ? { slug: data.store_slug, workspaceId: data.workspace_id }
      : null;
  },
});

export const resolveStoreQuery = (param: string | undefined) => ({
  queryKey: ["resolve-store-workspace", param] as const,
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<ResolvedStore | null> => {
    if (!param) return null;
    if (isWorkspaceId(param)) return { workspaceId: param, slug: param };

    const { data: storeData, error: storeError } = await sb
      .from("public_store_settings")
      .select("workspace_id, store_slug")
      .eq("store_slug", param)
      .maybeSingle();
    if (!storeError && storeData) {
      return {
        workspaceId: storeData.workspace_id,
        slug: storeData.store_slug || param,
      };
    }

    // Slug do workspace (links antigos/partilhados continuam a abrir)
    const { data: wsData } = await sb
      .from("public_workspaces")
      .select("id, slug")
      .eq("slug", param)
      .maybeSingle();
    return wsData?.id
      ? { workspaceId: wsData.id, slug: wsData.slug || param }
      : null;
  },
});

export const publicStoreSettingsQuery = (workspaceId: string) => ({
  queryKey: ["store-settings-public", workspaceId] as const,
  queryFn: async (): Promise<Record<string, unknown> | null> => {
    if (!workspaceId) return null;
    const { data, error } = await sb
      .from("public_store_settings")
      .select("*")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const publicStoreTemplateQuery = (workspaceId: string | undefined) => ({
  queryKey: ["store-template-public", workspaceId] as const,
  staleTime: 60_000,
  queryFn: async (): Promise<unknown> => {
    const { data, error } = await sb.rpc("get_public_store_template", {
      p_workspace_id: workspaceId,
    });
    // Falha suave: se a função ainda não existir (migração por aplicar), a loja fica como está.
    if (error) return null;
    return data ?? null;
  },
});

export type PublicCategoryRow = CategoryNode & {
  slug: string | null;
  description: string | null;
  position: number | null;
  image_url: string | null;
  color: string | null;
  icon: string | null;
};

/** Árvore pública (RPC sem campos de custo/admin), limitada ao workspace. */
const TREE_TTL_MS = 5 * 60 * 1000;
const treeCache = new Map<
  string,
  { at: number; promise: Promise<PublicCategoryRow[]> }
>();

export async function fetchPublicCategoryTree(
  workspaceId: string,
): Promise<PublicCategoryRow[]> {
  // Partilha a mesma leitura entre menu, filtros e cada página do catálogo
  // (antes: 1 chamada por consulta). Erros não ficam em cache.
  const hit = treeCache.get(workspaceId);
  if (hit && Date.now() - hit.at < TREE_TTL_MS) return hit.promise;
  const promise = (async () => {
    const { data, error } = await sb.rpc("get_public_store_category_tree", {
      p_workspace_id: workspaceId,
    });
    if (error) throw error;
    return ((data || []) as PublicCategoryRow[]).filter(
      (c) => c.workspace_id === workspaceId,
    );
  })();
  treeCache.set(workspaceId, { at: Date.now(), promise });
  promise.catch(() => treeCache.delete(workspaceId));
  return promise;
}

/** Árvore de categorias da loja: menu, filtros, endereços e contagens leem todos daqui. */
export const publicCategoryTreeQuery = (workspaceId: string) => ({
  queryKey: ["store-category-tree-rpc", workspaceId] as const,
  staleTime: TREE_TTL_MS,
  queryFn: () => fetchPublicCategoryTree(workspaceId),
});

/** Texto da loja no endereço (`/store/<slug>/…`) e se é a página inicial dela. */
export function storefrontFromPath(
  pathname: string,
): { slug: string; isHome: boolean } | null {
  const match = /^\/store\/([^/]+)(\/[^/].*)?\/?$/.exec(pathname);
  if (!match) return null;
  try {
    return { slug: decodeURIComponent(match[1]!), isHome: !match[2] };
  } catch {
    return null;
  }
}

function preloadImage({ desktop, mobile }: BootImage) {
  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "image";
  link.fetchPriority = "high";
  // O mesmo limite do <source> de HomeSlides.
  link.href = window.matchMedia("(max-width: 639px)").matches
    ? mobile
    : desktop;
  document.head.appendChild(link);
}

/** Põe na cache os dados que vieram no HTML da loja; devolve o workspace, ou null se não vieram. */
export function seedStorefront(
  queryClient: QueryClient,
  hostname: string,
): string | null {
  const boot = readStoreBoot();
  if (!boot) return null;
  const { workspaceId, slug } = boot;
  const store: ResolvedStore = { workspaceId, slug };
  queryClient.setQueryData(customDomainStoreQuery(hostname).queryKey, store);
  queryClient.setQueryData(resolveStoreQuery(slug).queryKey, store);
  const updatedAt = storeBootTime(boot);
  queryClient.setQueryData(
    publicStoreSettingsQuery(workspaceId).queryKey,
    boot.settings,
    { updatedAt },
  );
  queryClient.setQueryData(
    publicStoreTemplateQuery(workspaceId).queryKey,
    boot.template ?? null,
    { updatedAt },
  );
  return workspaceId;
}

/**
 * Pede os dados da loja enquanto o código da página ainda está a chegar. Os hooks encontram-nos
 * depois na mesma cache. Uma falha aqui não tem efeito: o hook volta a pedir.
 */
export async function prefetchStorefront(
  queryClient: QueryClient,
  { hostname, pathname }: { hostname: string; pathname: string },
): Promise<void> {
  try {
    const seeded = seedStorefront(queryClient, hostname);
    if (seeded) {
      void queryClient.prefetchQuery(publicCategoryTreeQuery(seeded));
      return;
    }
    const domainStore = isPlatformHost(hostname)
      ? null
      : queryClient.fetchQuery(customDomainStoreQuery(hostname));
    let target = storefrontFromPath(pathname);
    let store: ResolvedStore | null = null;
    if (target) {
      store = await queryClient.fetchQuery(resolveStoreQuery(target.slug));
    } else if (domainStore && pathname === "/") {
      // No domínio próprio, «/» abre a página inicial da loja.
      store = await domainStore;
      if (store) {
        target = { slug: store.slug, isHome: true };
        queryClient.setQueryData(resolveStoreQuery(store.slug).queryKey, store);
      }
    }
    if (!store || !target) return;
    void queryClient.prefetchQuery(publicStoreSettingsQuery(store.workspaceId));
    void queryClient.prefetchQuery(publicCategoryTreeQuery(store.workspaceId));
    const template = await queryClient.fetchQuery(
      publicStoreTemplateQuery(store.workspaceId),
    );
    const image = target.isHome ? firstSlideImage(template) : null;
    if (image) preloadImage(image);
  } catch {
    // O hook da página repete a leitura e trata o erro.
  }
}
