import {
  STORE_BOOT_ID,
  type StoreBoot,
} from "../../../supabase/functions/_shared/storeBoot";

export {
  firstSlideImage,
  STORE_PRODUCT_COLUMNS,
  type BootImage,
  type StoreBoot,
} from "../../../supabase/functions/_shared/storeBoot";

let cached: StoreBoot | null | undefined;

/** Dados da loja que vieram no HTML; null = não vieram (domínio da plataforma ou falha) e a página pede-os. */
export function readStoreBoot(): StoreBoot | null {
  if (typeof document === "undefined") return null;
  // Lido uma vez: vem no HTML e só vale para a página que abriu.
  if (cached === undefined) {
    cached = null;
    try {
      const text = document.getElementById(STORE_BOOT_ID)?.textContent;
      const data = text ? (JSON.parse(text) as StoreBoot) : null;
      if (data?.workspaceId && data.slug && data.settings) cached = data;
    } catch {
      // Dados estragados: a página pede-os como sempre.
    }
  }
  return cached;
}

/** Idade a dar aos dados na cache: passados 30 s a página mostra-os e volta a pedi-los. */
export function storeBootTime(boot: StoreBoot): number {
  return Math.min(Number(boot.at) || 0, Date.now());
}

export function resetStoreBootForTests(): void {
  cached = undefined;
}
