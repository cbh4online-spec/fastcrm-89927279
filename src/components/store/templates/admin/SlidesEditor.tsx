import { useId, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { IXCard } from "@/components/entity/ix/IXCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  LIMITS,
  emptySlide,
  safeSlideUrl,
  type HeroSlide,
  type SlideLinkType,
} from "@/lib/store/templates/storeTemplates";
import type { CategoryOption } from "./TemplateConfigEditor";

const LINK_LABEL: Record<SlideLinkType, string> = {
  none: "Sem ligação",
  catalog: "Catálogo da loja",
  category: "Uma categoria",
  url: "Um endereço (produto, página…)",
};

function SlideImageField({
  label,
  hint,
  value,
  previewClass,
  onUpload,
  onRemove,
}: {
  label: string;
  hint: string;
  value: string;
  previewClass: string;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div
        className={`flex items-center justify-center overflow-hidden rounded-md border border-dashed bg-muted/50 ${previewClass}`}
      >
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus
            className="h-6 w-6 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label={label}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            await onUpload(file);
          } catch (err) {
            toast.error(
              (err as { message?: string } | null)?.message ||
                "Não foi possível carregar a imagem.",
            );
          } finally {
            setBusy(false);
          }
        }}
      />
      <div className="flex flex-wrap gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy && (
            <Loader2
              className="mr-1.5 h-4 w-4 animate-spin"
              aria-hidden="true"
            />
          )}
          {value ? "Trocar imagem" : "Escolher imagem"}
        </Button>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={onRemove}
          >
            <X className="mr-1 h-4 w-4" aria-hidden="true" /> Remover
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function SlidesEditor({
  slides,
  onChange,
  categories,
  heroVisible,
  onUploadImage,
}: {
  slides: HeroSlide[];
  /** Recebe uma função: um carregamento demorado nunca apaga o que se escreveu entretanto. */
  onChange: (update: (slides: HeroSlide[]) => HeroSlide[]) => void;
  categories: CategoryOption[];
  /** A secção «Destaque principal» está ligada. */
  heroVisible: boolean;
  onUploadImage: (file: File) => Promise<string>;
}) {
  const baseId = useId();
  const [uploading, setUploading] = useState(0);
  const patch = (i: number, p: Partial<HeroSlide>) =>
    onChange((list) => list.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (i: number, delta: -1 | 1) =>
    onChange((list) => {
      const next = [...list];
      [next[i], next[i + delta]] = [next[i + delta]!, next[i]!];
      return next;
    });
  const upload = async (
    i: number,
    field: "imageUrl" | "mobileImageUrl",
    file: File,
  ) => {
    setUploading((n) => n + 1);
    try {
      const url = await onUploadImage(file);
      patch(i, { [field]: url });
    } finally {
      setUploading((n) => n - 1);
    }
  };
  // Mudar a ordem a meio de um carregamento poria a imagem no slide errado.
  const locked = uploading > 0;

  return (
    <IXCard
      title="Slides"
      description="Imagens grandes que passam no «Destaque principal» da página inicial. Sem slides, aparece o banner das Definições da Loja."
    >
      {!heroVisible && slides.length > 0 && (
        <p className="mb-3 text-sm text-amber-700 dark:text-amber-400">
          A secção «Destaque principal» está desligada: os slides não aparecem
          na loja.
        </p>
      )}
      <ol className="space-y-4" aria-label="Slides da página inicial">
        {slides.map((s, i) => {
          const id = `${baseId}-${i}`;
          const badUrl = s.linkType === "url" && !safeSlideUrl(s.linkValue);
          const missingCategory =
            s.linkType === "category" &&
            !categories.some((c) => c.id === s.linkValue);
          return (
            <li key={i} className="space-y-4 rounded-md border p-3 sm:p-4">
              <div className="flex items-center gap-1">
                <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">
                  Slide {i + 1}
                  {s.title && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {s.title}
                    </span>
                  )}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={locked || i === 0}
                  aria-label={`Subir slide ${i + 1}`}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={locked || i === slides.length - 1}
                  aria-label={`Descer slide ${i + 1}`}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={locked}
                  aria-label={`Remover slide ${i + 1}`}
                  onClick={() =>
                    onChange((list) => list.filter((_, j) => j !== i))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <SlideImageField
                  label={`Imagem do slide ${i + 1}`}
                  hint="Tamanho ideal: 1920 × 600 px."
                  value={s.imageUrl}
                  previewClass="aspect-[16/5]"
                  onUpload={(f) => upload(i, "imageUrl", f)}
                  onRemove={() => patch(i, { imageUrl: "" })}
                />
                <SlideImageField
                  label={`Imagem para telemóvel do slide ${i + 1}`}
                  hint="Opcional, 1200 × 900 px. Sem ela, a imagem grande é cortada dos lados."
                  value={s.mobileImageUrl}
                  previewClass="aspect-[4/3] max-w-40"
                  onUpload={(f) => upload(i, "mobileImageUrl", f)}
                  onRemove={() => patch(i, { mobileImageUrl: "" })}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-title`}>Título</Label>
                  <Input
                    id={`${id}-title`}
                    value={s.title}
                    maxLength={LIMITS.slideTitle}
                    placeholder="Opcional"
                    onChange={(e) => patch(i, { title: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-text`}>Texto</Label>
                  <Input
                    id={`${id}-text`}
                    value={s.text}
                    maxLength={LIMITS.slideText}
                    placeholder="Opcional"
                    onChange={(e) => patch(i, { text: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-link`}>Ao clicar, abre</Label>
                  <select
                    id={`${id}-link`}
                    value={s.linkType}
                    onChange={(e) =>
                      patch(i, {
                        linkType: e.target.value as SlideLinkType,
                        linkValue: "",
                      })
                    }
                    className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                  >
                    {(Object.keys(LINK_LABEL) as SlideLinkType[]).map((t) => (
                      <option key={t} value={t}>
                        {LINK_LABEL[t]}
                      </option>
                    ))}
                  </select>
                </div>
                {s.linkType === "category" && (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${id}-category`}>Categoria</Label>
                    <select
                      id={`${id}-category`}
                      value={s.linkValue}
                      onChange={(e) => patch(i, { linkValue: e.target.value })}
                      className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                    >
                      <option value="">Escolha a categoria</option>
                      {missingCategory && s.linkValue && (
                        <option value={s.linkValue}>
                          Categoria oculta na loja
                        </option>
                      )}
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.path}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {s.linkType === "url" && (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${id}-url`}>Endereço</Label>
                    <Input
                      id={`${id}-url`}
                      value={s.linkValue}
                      maxLength={LIMITS.slideUrl}
                      placeholder="https://…"
                      aria-invalid={!!s.linkValue && badUrl}
                      onChange={(e) => patch(i, { linkValue: e.target.value })}
                    />
                    {s.linkValue && badUrl && (
                      <p className="text-xs text-destructive">
                        Use um endereço completo, a começar por https://.
                      </p>
                    )}
                  </div>
                )}
                {s.linkType !== "none" && (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${id}-button`}>Texto do botão</Label>
                    <Input
                      id={`${id}-button`}
                      value={s.buttonLabel}
                      maxLength={LIMITS.slideButton}
                      placeholder="Vazio: o slide inteiro é clicável"
                      onChange={(e) =>
                        patch(i, { buttonLabel: e.target.value })
                      }
                    />
                  </div>
                )}
              </div>
              {!s.imageUrl && !s.mobileImageUrl && !s.title.trim() && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Este slide precisa de uma imagem ou de um título; vazio, não é
                  guardado.
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div
        className={`flex flex-wrap items-center gap-3 ${slides.length > 0 ? "mt-3" : ""}`}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={slides.length >= LIMITS.slides}
          onClick={() => onChange((list) => [...list, emptySlide()])}
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Adicionar slide
        </Button>
        <span className="text-xs text-muted-foreground">
          {slides.length}/{LIMITS.slides} slides.
        </span>
      </div>
    </IXCard>
  );
}
