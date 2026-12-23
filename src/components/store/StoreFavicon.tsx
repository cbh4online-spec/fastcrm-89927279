import { useEffect } from "react";
import { applyStoreFavicon } from "@/lib/store/storeFavicon";

/** Mostra o ícone desta loja no separador enquanto a loja está aberta; ao sair volta o da plataforma. */
export function StoreFavicon({ url }: { url: string }) {
  useEffect(() => (url ? applyStoreFavicon(url) : undefined), [url]);
  return null;
}
