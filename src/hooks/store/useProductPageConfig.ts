import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  DEFAULT_PRODUCT_PAGE_CONFIG,
  parseProductPageConfig,
  type ProductPageConfig,
} from "@/lib/store/productPageConfig";
import {
  parseStoreThemeConfig,
  type StoreThemeConfig,
} from "@/lib/store/storeTheme";
import {
  parseAttributeFilterModes,
  type AttributeFilterModes,
} from "@/lib/store/attributeFacets";
import { parseStoreHomeTitle } from "@/lib/store/storeSeoTitle";
import { readStoreBoot, storeBootTime } from "@/lib/store/storeBoot";
import { parseFaviconUrl } from "@/lib/store/storeFavicon";
import {
  COMMUNITY_LOCATIONS,
  parseCommunityConfig,
  type CommunityConfig,
  type CommunityLocation,
} from "@/lib/store/community";
import {
  parseWhatsAppButtonConfig,
  type WhatsAppButtonConfig,
} from "@/lib/store/whatsappButton";

const sb = supabase as any;

/** Lê a configuração da ficha de produto (funciona também na loja pública). */
export function useProductPageConfig(workspaceId?: string) {
  const boot = readStoreBoot();
  const booted = !!boot && boot.workspaceId === workspaceId;
  return useQuery({
    queryKey: ["product-page-config", workspaceId],
    // Na loja, a configuração que veio no HTML vale até chegar a atual.
    ...(booted
      ? {
          initialData: () =>
            parseProductPageConfig(boot.settings["product_page_config"]),
          initialDataUpdatedAt: storeBootTime(boot),
        }
      : {}),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<ProductPageConfig> => {
      const { data, error } = await sb
        .from("public_store_settings")
        .select("product_page_config")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) throw error;
      return parseProductPageConfig(data?.product_page_config);
    },
    placeholderData: DEFAULT_PRODUCT_PAGE_CONFIG,
  });
}

/** Lê o JSON guardado desta loja (só a linha do próprio workspace). */
async function readStoredProductPageConfig(
  workspaceId: string,
): Promise<Record<string, unknown>> {
  const { data, error } = await sb
    .from("store_settings")
    .select("product_page_config")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (error) throw error;
  const raw = data?.product_page_config;
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

async function writeProductPageConfig(
  workspaceId: string,
  config: Record<string, unknown>,
) {
  const { error } = await sb.from("store_settings").upsert(
    {
      workspace_id: workspaceId,
      product_page_config: config,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "workspace_id" },
  );
  if (error) throw error;
}

/**
 * Junta o que o formulário da ficha guarda com o JSON atual, mantendo o tema da loja
 * guardado (é editado noutro separador, em Branding) e campos que este formulário não conhece.
 */
export function mergeProductPageSave(
  stored: Record<string, unknown>,
  config: ProductPageConfig,
): Record<string, unknown> {
  const {
    store_theme: _theme,
    attribute_filter_modes: _modes,
    whatsapp_button: _whatsapp,
    community: _community,
    favicon_url: _favicon,
    seo_home_title: _homeTitle,
    ...rest
  } = config;
  const merged: Record<string, unknown> = { ...stored, ...rest };
  // Editados noutros separadores (Branding, Filtros, Geral e Crescimento): ficam como estão guardados.
  for (const key of [
    "store_theme",
    "attribute_filter_modes",
    "whatsapp_button",
    "community",
    "favicon_url",
    "seo_home_title",
  ] as const) {
    if (stored[key] !== undefined) merged[key] = stored[key];
    else delete merged[key];
  }
  return merged;
}

/** Junta só o tipo de cada filtro do catálogo ao JSON atual, sem tocar no resto. */
export function mergeAttributeFilterModesSave(
  stored: Record<string, unknown>,
  modes: AttributeFilterModes,
): Record<string, unknown> {
  return {
    ...stored,
    attribute_filter_modes: parseAttributeFilterModes(modes),
  };
}

/** Junta só o tema ao JSON atual, sem tocar no resto das definições da ficha. */
export function mergeStoreThemeSave(
  stored: Record<string, unknown>,
  theme: StoreThemeConfig,
): Record<string, unknown> {
  return { ...stored, store_theme: parseStoreThemeConfig(theme) };
}

/** Junta só o botão do WhatsApp ao JSON atual, sem tocar no resto. */
export function mergeWhatsAppButtonSave(
  stored: Record<string, unknown>,
  button: WhatsAppButtonConfig,
): Record<string, unknown> {
  return { ...stored, whatsapp_button: parseWhatsAppButtonConfig(button) };
}

/** Junta só a comunidade ao JSON atual, sem tocar no resto. */
export function mergeCommunitySave(
  stored: Record<string, unknown>,
  community: CommunityConfig,
): Record<string, unknown> {
  return { ...stored, community: parseCommunityConfig(community) };
}

/** Junta só o ícone do separador ao JSON atual, sem tocar no resto (vazio = ícone da plataforma). */
export function mergeStoreFaviconSave(
  stored: Record<string, unknown>,
  url: string,
): Record<string, unknown> {
  return { ...stored, favicon_url: parseFaviconUrl(url) };
}

/** Junta só o título da página inicial ao JSON atual, sem tocar no resto (vazio = nome da loja). */
export function mergeStoreHomeTitleSave(
  stored: Record<string, unknown>,
  title: string,
): Record<string, unknown> {
  return { ...stored, seo_home_title: parseStoreHomeTitle(title) };
}

/** Guarda a configuração da ficha de produto do workspace atual. */
export function useUpdateProductPageConfig(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (config: ProductPageConfig) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeProductPageSave(stored, config),
      );
      return config;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Definições da ficha de produto guardadas");
    },
    onError: (error: any) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Guarda o tema claro/escuro desta loja (Branding). Não altera o tema do CRM nem outras lojas. */
export function useUpdateStoreTheme(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (theme: StoreThemeConfig) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeStoreThemeSave(stored, theme),
      );
      return theme;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Tema da loja guardado");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Guarda o tipo de cada filtro do catálogo desta loja (caixas, barra ou escondido). */
export function useUpdateAttributeFilterModes(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (modes: AttributeFilterModes) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeAttributeFilterModesSave(stored, modes),
      );
      return modes;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Filtros do catálogo guardados");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Guarda o botão do WhatsApp desta loja (Geral). */
export function useUpdateWhatsAppButton(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (button: WhatsAppButtonConfig) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeWhatsAppButtonSave(stored, button),
      );
      return button;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Botões de ajuda guardados");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Guarda a comunidade desta loja (Crescimento). */
export function useUpdateCommunity(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (community: CommunityConfig) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeCommunitySave(stored, community),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Comunidade guardada");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Cliques dos últimos 30 dias por ponto da loja (só visitantes que aceitaram estatísticas). */
export function useCommunityClicks(workspaceId?: string) {
  return useQuery({
    queryKey: ["store-community-clicks", workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<Record<CommunityLocation, number>> => {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const counts = await Promise.all(
        COMMUNITY_LOCATIONS.map(async (location) => {
          const { count, error } = await sb
            .from("store_tracking_events")
            .select("id", { count: "exact", head: true })
            .eq("workspace_id", workspaceId)
            .eq("event_type", "telegram_community_click")
            .eq("event_data->>button_location", location)
            .gte("created_at", since);
          if (error) throw error;
          return [location, count ?? 0] as const;
        }),
      );
      return Object.fromEntries(counts) as Record<CommunityLocation, number>;
    },
  });
}

/** Guarda o título da página inicial desta loja (Branding). */
export function useUpdateStoreHomeTitle(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (title: string) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeStoreHomeTitleSave(stored, title),
      );
      return title;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-page-config", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success("Título da página inicial guardado");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}

/** Carrega e guarda o ícone do separador (favicon) desta loja; null = volta ao da plataforma. */
export function useUpdateStoreFavicon(workspaceId?: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (icon: Blob | null) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      let url = "";
      if (icon) {
        // Nome novo em cada envio: os browsers guardam o favicon em cache pelo endereço.
        const path = `${workspaceId}/favicon-${Date.now()}.png`;
        const bucket = supabase.storage.from("store-assets");
        const { error } = await bucket.upload(path, icon, {
          contentType: "image/png",
        });
        if (error) throw error;
        url = bucket.getPublicUrl(path).data.publicUrl;
      }
      const stored = await readStoredProductPageConfig(workspaceId);
      await writeProductPageConfig(
        workspaceId,
        mergeStoreFaviconSave(stored, url),
      );
      return url;
    },
    onSuccess: async (url) => {
      qc.invalidateQueries({ queryKey: ["store-settings"] });
      toast.success(url ? "Ícone da loja guardado" : "Ícone da loja removido");
      await qc.invalidateQueries({
        queryKey: ["product-page-config", workspaceId],
      });
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}
