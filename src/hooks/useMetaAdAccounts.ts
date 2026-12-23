import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";

export type MetaAdAccountStatus = {
  ad_account_id: string; name: string | null; currency: string | null;
  last_synced_at: string | null; last_error: string | null; token_expires_at: string | null;
};
export type MetaAdAccountChoice = { id: string; name: string | null; currency: string | null; active: boolean; linkedHere: boolean; linkedElsewhere: boolean };

async function callSync<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("meta-ads-sync", { body });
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

export type MetaAdsOAuth = { appId: string; configId: string; graphVersion: string };

/** Dados para abrir o login só dos anúncios (configuração própria, com ads_read). */
export function useMetaAdsOAuth() {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["meta-ads-oauth", ws],
    enabled: !!ws,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const result = await callSync<{ oauth: MetaAdsOAuth | null; manager: boolean }>({ action: "status", workspaceId: ws });
      return result;
    },
  });
}

const OAUTH_STATE_KEY = "meta-lead-ads-oauth";
const OAUTH_RETURN_PATH = "/dashboard/meta/lead-forms";

/** Abre o login da Meta só para os anúncios; o regresso é tratado em Meta → Formulários. */
export function startMetaAdsLogin(oauth: MetaAdsOAuth, workspaceId: string) {
  const state = crypto.randomUUID();
  localStorage.setItem(OAUTH_STATE_KEY, JSON.stringify({ state, workspaceId, at: Date.now(), purpose: "ads" }));
  const url = new URL(`https://www.facebook.com/${oauth.graphVersion}/dialog/oauth`);
  url.searchParams.set("client_id", oauth.appId);
  url.searchParams.set("redirect_uri", `${window.location.origin}${OAUTH_RETURN_PATH}`);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("config_id", oauth.configId);
  window.location.assign(url.toString());
}

/** Contas de anúncios ligadas a esta organização (sem token). */
export function useMetaAdAccounts() {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["meta-ad-accounts", ws],
    enabled: !!ws,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)("meta_ad_accounts_status", { p_workspace_id: ws });
      if (error) return [] as MetaAdAccountStatus[];
      return (data ?? []) as MetaAdAccountStatus[];
    },
  });
}

export function useMetaAdAccountsAction() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  return {
    oauthAds: (code: string, redirectUri: string) =>
      callSync<{ ticket: string }>({ action: "oauth_ads", workspaceId: currentWorkspace?.id, code, redirectUri }),
    list: (ticket: string) => callSync<{ accounts: MetaAdAccountChoice[] }>({ action: "list_accounts", workspaceId: currentWorkspace?.id, ticket }),
    connect: useMutation({
      mutationFn: (input: { ticket: string; accountIds: string[] }) =>
        callSync<{ ok: boolean; results: { id: string; name: string | null; ok: boolean; message?: string | undefined; saved?: number | undefined }[] }>(
          { action: "connect_accounts", workspaceId: currentWorkspace?.id, ...input }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["meta-ad-accounts"] });
        queryClient.invalidateQueries({ queryKey: ["ads-results"] });
      },
    }),
    sync: useMutation({
      mutationFn: () => callSync<{ ok: boolean; accounts: number; failed: number }>({ action: "sync", workspaceId: currentWorkspace?.id, days: 30 }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["meta-ad-accounts"] });
        queryClient.invalidateQueries({ queryKey: ["ads-results"] });
      },
    }),
    disconnect: useMutation({
      mutationFn: (accountId: string) => callSync<{ ok: boolean }>({ action: "disconnect", workspaceId: currentWorkspace?.id, accountId }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["meta-ad-accounts"] });
        queryClient.invalidateQueries({ queryKey: ["ads-results"] });
      },
    }),
  };
}
