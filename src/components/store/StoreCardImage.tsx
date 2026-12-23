import { useState, type ComponentProps } from "react";
import { storeCardImageUrl } from "@/lib/store/storeImage";

/** Fotografia principal de um produto numa lista: pede a versão reduzida e, se falhar, a original. */
export function StoreCardImage({
  src,
  alt,
  ...props
}: Omit<ComponentProps<"img">, "src" | "alt"> & { src: string; alt: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const reduced = storeCardImageUrl(src);
  return (
    <img
      {...props}
      src={failed === src ? src : reduced}
      alt={alt}
      onError={() => {
        if (reduced !== src) setFailed(src);
      }}
    />
  );
}
