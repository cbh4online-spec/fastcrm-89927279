import { supabase } from "@/integrations/supabase/client";
import { compressImageFile } from "@/utils/image-compression";

export const SLIDE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_MB = 15;
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/**
 * Guarda a imagem de um slide em `store-assets/<workspace>/slides/` e devolve o endereço público.
 * Reduz até 1920 px (~600 KB) mantendo o formato, para a página inicial abrir depressa.
 */
export async function uploadStoreSlideImage(
  workspaceId: string,
  file: File,
): Promise<string> {
  if (!SLIDE_IMAGE_TYPES.includes(file.type))
    throw new Error("Use uma imagem PNG, JPG ou WebP.");
  if (file.size > MAX_MB * 1024 * 1024)
    throw new Error(`Imagem demasiado grande. Máximo: ${MAX_MB} MB.`);
  let body: File = file;
  try {
    body = await compressImageFile(file, {
      maxSizeMB: 0.6,
      maxWidthOrHeight: 1920,
      fileType: file.type,
    });
  } catch (e) {
    console.warn("[STORE] SLIDE_COMPRESS_FAILED, a usar o original", e);
  }
  const path = `${workspaceId}/slides/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXT[file.type]}`;
  const { error } = await supabase.storage
    .from("store-assets")
    .upload(path, body, {
      contentType: file.type,
      upsert: false,
      cacheControl: "31536000",
    });
  if (error) throw error;
  return supabase.storage.from("store-assets").getPublicUrl(path).data
    .publicUrl;
}
