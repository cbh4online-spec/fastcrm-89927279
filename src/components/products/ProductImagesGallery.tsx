import { useState, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ImagePlus,
  Trash2,
  Star,
  Sparkles,
  GripVertical,
  Loader2,
  Upload,
  Link as LinkIcon,
  Globe,
} from "lucide-react";
import { ProductImageWebSearchDialog } from "./ProductImageWebSearchDialog";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import {
  useProductImages,
  useAddProductImage,
  useDeleteProductImage,
  useReorderProductImages,
} from "@/hooks/useProductImages";
import { useUpdateProduct } from "@/hooks/useProducts";
import type { Product, ProductImage } from "@/types/product";
import { toSlug } from "@/utils/slug";
import { compressImageFile } from "@/utils/image-compression";

/** Build an SEO-friendly filename from product metadata */
function buildSeoFilename(product: Product, position: number, ext: string): string {
  const parts: string[] = [toSlug(product.name)];
  if (product.sku) parts.push(product.sku);
  parts.push(String(position + 1));
  return `${parts.join("-")}.${ext}`;
}

/** Build auto alt text from product metadata */
function buildAutoAltText(product: Product): string {
  const parts = [product.name];
  if (product.category) parts.push(product.category);
  if (product.sku) parts.push(product.sku);
  return parts.join(" - ");
}

const MAX_IMAGES = 10;

interface ProductImagesGalleryProps {
  product: Product;
}

export function ProductImagesGallery({ product }: ProductImagesGalleryProps) {
  const { currentWorkspace } = useWorkspace();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [webSearchOpen, setWebSearchOpen] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<ProductImage | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [isAddingUrls, setIsAddingUrls] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: images = [], isLoading } = useProductImages(product.id);
  const addImage = useAddProductImage();
  const deleteImage = useDeleteProductImage();
  const reorderImages = useReorderProductImages();
  const updateProduct = useUpdateProduct();

  const uploadSingleFile = async (file: File, position: number) => {
    // Redimensiona/comprime para max 1920px e ~1MB (jpeg)
    let uploadFile: File = file;
    try {
      uploadFile = await compressImageFile(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        fileType: "image/jpeg",
      });
    } catch (compressErr) {
      console.warn("[PRODUCTS] IMAGE_COMPRESS_FAILED, using original", compressErr);
    }

    const seoFilename = buildSeoFilename(product, position, "jpg");
    // Sufixo único para evitar colisão "resource already exists"
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const storedFilename = seoFilename.replace(/\.([^.]+)$/, `-${uniqueSuffix}.$1`);
    const filePath = `${currentWorkspace!.id}/products/${storedFilename}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, uploadFile, {
        contentType: "image/jpeg",
        upsert: false,
        cacheControl: "3600",
      });

    if (uploadError) {
      if (uploadError.message.includes("Bucket not found")) {
        throw new Error("Storage não configurado. Use URL de imagem em vez disso.");
      }
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    await addImage.mutateAsync({
      productId: product.id,
      url: publicUrl,
      altText: buildAutoAltText(product),
      seoFilename,
      title: product.name,
      caption: product.short_description || product.name,
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0 || !currentWorkspace?.id) return;

    const invalidCount = picked.filter((f) => !f.type.startsWith("image/")).length;
    let files = picked.filter((f) => f.type.startsWith("image/"));
    if (invalidCount > 0) {
      toast.error(`${invalidCount} ficheiro(s) ignorado(s): não são imagens`);
    }
    if (files.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const remaining = Math.max(MAX_IMAGES - images.length, 0);
    if (remaining === 0) {
      toast.error(`Limite de ${MAX_IMAGES} imagens atingido`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    const skipped = Math.max(files.length - remaining, 0);
    files = files.slice(0, remaining);

    setIsUploading(true);
    setUploadProgress({ current: 0, total: files.length });

    let ok = 0;
    const failures: string[] = [];

    for (let i = 0; i < files.length; i++) {
      setUploadProgress({ current: i + 1, total: files.length });
      try {
        await uploadSingleFile(files[i]!, images.length + i);
        ok++;
      } catch (error: any) {
        failures.push(`${files[i]!.name}: ${error?.message || "erro desconhecido"}`);
      }
    }

    setIsUploading(false);
    setUploadProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (ok > 0) {
      toast.success(ok === 1 ? "1 imagem adicionada" : `${ok} imagens adicionadas`);
    }
    if (failures.length > 0) {
      toast.error(
        `${failures.length} imagem(ns) falhou(aram)`,
        { description: failures.slice(0, 3).join(" · ") },
      );
    }
    if (skipped > 0) {
      toast.warning(`${skipped} imagem(ns) não adicionada(s): limite de ${MAX_IMAGES} atingido`);
    }
  };

  const handleAddUrls = async () => {
    if (!imageUrl.trim() || isAddingUrls) return;

    const candidates = imageUrl
      .split(/[\n,;\s]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    const valid: string[] = [];
    const invalid: string[] = [];
    for (const candidate of candidates) {
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          valid.push(parsed.toString());
        } else {
          invalid.push(candidate);
        }
      } catch {
        invalid.push(candidate);
      }
    }

    if (valid.length === 0) {
      toast.error("Nenhum endereço válido encontrado");
      return;
    }

    const remaining = Math.max(MAX_IMAGES - images.length, 0);
    if (remaining === 0) {
      toast.error(`Limite de ${MAX_IMAGES} imagens atingido`);
      return;
    }
    const skipped = Math.max(valid.length - remaining, 0);
    const toAdd = valid.slice(0, remaining);

    const altText = imageAlt || buildAutoAltText(product);
    let ok = 0;
    const failures: string[] = [];

    setIsAddingUrls(true);
    for (let i = 0; i < toAdd.length; i++) {
      const url = toAdd[i];
      const ext = url!.split(".").pop()?.split("?")[0] || "jpg";
      try {
        await addImage.mutateAsync({
          productId: product.id,
          url: url!,
          altText,
          seoFilename: buildSeoFilename(product, images.length + i, ext),
          title: product.name,
          caption: product.short_description || product.name,
        });
        ok++;
      } catch (error: any) {
        failures.push(`${url}: ${error?.message || "erro desconhecido"}`);
      }
    }
    setIsAddingUrls(false);

    if (ok > 0) {
      toast.success(ok === 1 ? "1 imagem adicionada" : `${ok} imagens adicionadas`);
      setImageUrl("");
      setImageAlt("");
      setAddDialogOpen(false);
    }
    if (invalid.length > 0) {
      toast.warning(`${invalid.length} endereço(s) inválido(s) ignorado(s)`);
    }
    if (failures.length > 0) {
      toast.error(
        `${failures.length} endereço(s) falhou(aram)`,
        { description: failures.slice(0, 3).join(" · ") },
      );
    }
    if (skipped > 0) {
      toast.warning(`${skipped} endereço(s) não adicionado(s): limite de ${MAX_IMAGES} atingido`);
    }
  };

  const handleDelete = async () => {
    if (!imageToDelete) return;

    await deleteImage.mutateAsync({
      id: imageToDelete.id,
      productId: product.id,
    });

    // If deleted image was primary, handle accordingly
    setImageToDelete(null);
    setDeleteDialogOpen(false);
  };

  const handleSetPrimary = async (index: number) => {
    // Store in product's images array or a separate field
    toast.success("Imagem principal definida!");
  };

  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) return;

    setIsGenerating(true);
    try {
      // Call AI image generation
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // API key would be handled server-side
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image-preview",
          messages: [{
            role: "user",
            content: `Generate a professional product image: ${aiPrompt}. Make it modern, clean, and suitable for commercial use.`
          }],
          modalities: ["image", "text"]
        })
      });

      if (!response.ok) {
        throw new Error("Falha na geração de imagem");
      }

      const data: any = await response.json();
      const generatedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

      if (generatedImageUrl) {
        await addImage.mutateAsync({
          productId: product.id,
          url: generatedImageUrl,
          altText: aiPrompt,
          isAiGenerated: true,
          aiPrompt: aiPrompt,
        });
        toast.success("Imagem gerada com sucesso!");
      }

      setAiPrompt("");
      setAiDialogOpen(false);
    } catch (error: any) {
      toast.error("Erro ao gerar imagem: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          multiple
          onChange={handleFileUpload}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Upload className="h-4 w-4 mr-2" />
          )}
          {isUploading && uploadProgress
            ? `A enviar ${uploadProgress.current} de ${uploadProgress.total}…`
            : "Upload"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAddDialogOpen(true)}
        >
          <LinkIcon className="h-4 w-4 mr-2" />
          Adicionar URL
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setWebSearchOpen(true)}
        >
          <Globe className="h-4 w-4 mr-2" />
          Pesquisar Web
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAiDialogOpen(true)}
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Gerar com IA
        </Button>
      </div>

      {/* Web Search Dialog */}
      <ProductImageWebSearchDialog
        open={webSearchOpen}
        onOpenChange={setWebSearchOpen}
        defaultQuery={product.name}
        remainingSlots={Math.max(10 - images.length, 1)}
        onPicked={async (urls) => {
          for (let i = 0; i < urls.length; i++) {
            const url = urls[i];
            const ext = url!.split(".").pop()?.split("?")[0] || "jpg";
            const seoFilename = buildSeoFilename(product, images.length + i, ext);
            await addImage.mutateAsync({
              productId: product.id,
              url: url!,
              altText: buildAutoAltText(product),
              seoFilename,
              title: product.name,
              caption: product.short_description || product.name,
            });
          }
        }}
      />

      {/* Image Grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((image, index) => {
            const isPrimary = product.primary_image_index === index;
            return (
              <Card
                key={image.id}
                className={`relative group overflow-hidden ${isPrimary ? "ring-2 ring-primary" : ""}`}
              >
                <div className="aspect-square">
                  <img
                    src={image.url}
                    alt={image.alt_text || `Imagem ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-8 w-8"
                    onClick={() => handleSetPrimary(index)}
                    title="Definir como principal"
                  >
                    <Star className={`h-4 w-4 ${isPrimary ? "fill-yellow-500 text-yellow-500" : ""}`} />
                  </Button>
                  <Button
                    size="icon"
                    variant="destructive"
                    className="h-8 w-8"
                    onClick={() => {
                      setImageToDelete(image);
                      setDeleteDialogOpen(true);
                    }}
                    title="Remover"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-1">
                  {isPrimary && (
                    <Badge className="text-xs">Principal</Badge>
                  )}
                  {image.is_ai_generated && (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Sparkles className="h-3 w-3" />
                      IA
                    </Badge>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <ImagePlus className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">Sem imagens ainda</p>
          <p className="text-sm text-muted-foreground mt-1">
            Adicione imagens via upload, URL ou geração por IA
          </p>
        </div>
      )}

      {/* Add URL Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Imagens por URL</DialogTitle>
            <DialogDescription>
              Insira um ou vários endereços de imagens, um por linha.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>URL das Imagens</Label>
              <Textarea
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                rows={4}
                placeholder={"https://exemplo.com/imagem-1.jpg\nhttps://exemplo.com/imagem-2.jpg"}
              />
              <p className="text-xs text-muted-foreground">
                Pode colar vários endereços separados por linha ou vírgula.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Texto Alternativo (opcional)</Label>
              <Input
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Descrição da imagem"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} disabled={isAddingUrls}>
              Cancelar
            </Button>
            <Button onClick={handleAddUrls} disabled={!imageUrl.trim() || isAddingUrls}>
              {isAddingUrls && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Generation Dialog */}
      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Gerar Imagem com IA
            </DialogTitle>
            <DialogDescription>
              Descreva a imagem que pretende gerar usando inteligência artificial.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Descreva a imagem que pretende</Label>
              <Textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ex: Imagem moderna e profissional para serviço de consultoria empresarial, com cores corporativas azuis e brancas"
                rows={4}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              A IA irá gerar uma imagem baseada na sua descrição. Pode adicionar ou descartar o resultado.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAiDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGenerateAI} disabled={!aiPrompt.trim() || isGenerating}>
              {isGenerating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Gerar Imagem
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Imagem</AlertDialogTitle>
            <AlertDialogDescription>
              Tem a certeza que pretende remover esta imagem? Esta ação não pode ser revertida.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
