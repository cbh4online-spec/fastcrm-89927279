import { useState } from "react";
import { Monitor, Smartphone, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  buildPreviewUrl,
  getProductLayout,
  getTemplate,
  type ProductLayout,
  type StoreTemplateKey,
} from "@/lib/store/templates/storeTemplates";

export type PreviewDevice = "desktop" | "mobile";

export const PREVIEW_DEVICE_SIZE: Record<PreviewDevice, { width: number; height: number; label: string }> = {
  desktop: { width: 1280, height: 800, label: "Computador" },
  mobile: { width: 390, height: 780, label: "Telemóvel" },
};

/**
 * Pré-visualização real da loja (com os produtos e categorias do workspace) num iframe,
 * com o rascunho guardado e o template pedido. Só membros veem o rascunho.
 */
export function TemplatePreviewDialog({
  open,
  onOpenChange,
  template,
  storePath,
  hasUnsavedChanges,
  productLayout,
  productPath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: StoreTemplateKey;
  /** Caminho da loja na mesma origem, ex.: /store/minha-loja */
  storePath: string;
  hasUnsavedChanges?: boolean | undefined;
  /** Pré-visualizar a página de produto com esta arrumação (em vez da página inicial). */
  productLayout?: ProductLayout | undefined;
  /** Caminho de um produto publicado da loja, ex.: /store/minha-loja/product/camara-x */
  productPath?: string | undefined;
}) {
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const isProductPreview = !!productLayout && !!productPath;
  const url = isProductPreview ? buildPreviewUrl(productPath, undefined, productLayout) : buildPreviewUrl(storePath, template);
  const size = PREVIEW_DEVICE_SIZE[device];
  const name = isProductPreview ? getProductLayout(productLayout).name : getTemplate(template).name;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92vh] max-w-[min(96vw,1400px)] flex-col gap-3 p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Pré-visualizar «{name}»</DialogTitle>
          <DialogDescription>
            {isProductPreview
              ? "Mostra a página de um produto publicado da sua loja. Nada é publicado."
              : "Mostra a sua loja com os seus produtos e categorias. Nada é publicado."}
            {hasUnsavedChanges && " As alterações por guardar não aparecem: guarde o rascunho primeiro."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="radiogroup" aria-label="Dispositivo" className="inline-flex rounded-lg border p-0.5">
            {(Object.keys(PREVIEW_DEVICE_SIZE) as PreviewDevice[]).map((d) => {
              const Icon = d === "desktop" ? Monitor : Smartphone;
              const selected = device === d;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDevice(d)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                    selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {PREVIEW_DEVICE_SIZE[d].label}
                </button>
              );
            })}
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Abrir num separador
            </a>
          </Button>
        </div>
        <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto rounded-lg bg-muted p-3">
          <iframe
            key={`${device}-${url}`}
            title={`Pré-visualização ${isProductPreview ? "da página de produto" : "do template"} ${name} em ${size.label.toLowerCase()}`}
            src={url}
            data-device={device}
            style={{ width: device === "desktop" ? "100%" : size.width, maxWidth: size.width, height: "100%", minHeight: 480 }}
            className="rounded-md border bg-background shadow-xs"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
