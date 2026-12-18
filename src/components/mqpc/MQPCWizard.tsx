import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Loader2, Check } from "lucide-react";
import { MQPCStepSKU, type SKUSearchResult } from "./MQPCStepSKU";
import { MQPCStepImages, type ImageItem } from "./MQPCStepImages";
import { MQPCStepDetails, type ProductDetails } from "./MQPCStepDetails";
import { MQPCStepExtras, type ExtrasData } from "./MQPCStepExtras";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import { findUniqueCategoryByName } from "@/lib/products/categoryOptions";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useCRMAnalytics } from "@/hooks/useCRMAnalytics";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const STEPS = ["SKU", "Imagens", "Dados", "Extras"];

export function MQPCWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialBarcode = searchParams.get("barcode") || "";
  const { currentWorkspace } = useWorkspace();
  // Categorias da gestão central (product_categories), as mesmas da ficha e da loja
  const { data: categories = [] } = useProductCategoriesList();
  const { trackMQPCCreatedDraft, trackMQPCCreatedActive } = useCRMAnalytics();
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const [aiPrefilled, setAiPrefilled] = useState(false);

  const [images, setImages] = useState<ImageItem[]>([]);
  const [details, setDetails] = useState<ProductDetails>({
    name: "",
    price: "",
    categoryId: "",
    publishNow: false,
  });
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<ExtrasData>({
    shortDescription: "",
    fullDescription: "",
    sku: "",
    stockQuantity: "",
  });

  // Idempotency key ref - generated once per creation attempt, reused on retries
  const idempotencyKeyRef = useRef<string | null>(null);
  const submittingRef = useRef(false);

  const handleSKUResult = useCallback((result: SKUSearchResult, sku: string) => {
    // Pre-fill details
    const name = result.commercialName || result.name || "";
    const price = result.suggestedPrice ? result.suggestedPrice.toString() : "";

    // Match category by name (exact, unique)
    let categoryId = "";
    if (result.category) {
      // Só correspondência exata e única; nunca adivinhar nem criar
      const match = findUniqueCategoryByName(result.category, categories.filter(c => c.is_active !== false));
      if (match) categoryId = match.id;
    }

    setDetails(prev => ({
      ...prev,
      name: name || prev.name,
      price: price || prev.price,
      categoryId: categoryId || prev.categoryId,
    }));

    // Pre-fill extras
    setExtras(prev => ({
      ...prev,
      shortDescription: result.commercialDescription || result.description || prev.shortDescription,
      fullDescription: result.technicalDescription || prev.fullDescription,
      sku: sku,
    }));

    setAiPrefilled(true);

    // Advance to images step
    setStep(1);
    toast.success("Dados preenchidos pela IA!");
  }, [categories]);

  const handleSKUSkip = useCallback(() => {
    setStep(1);
  }, []);

  const validateStepImages = () => true;
  const validateStepDetails = () => {
    const errors: Record<string, string> = {};
    if (!details.name.trim()) errors["name"] = "Nome é obrigatório";
    if (!details.price || parseFloat(details.price) <= 0) errors["price"] = "Preço é obrigatório";
    if (!details.categoryId) errors["categoryId"] = "Selecione uma categoria";
    setDetailErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const goNext = () => {
    if (step === 1 && validateStepImages()) setStep(2);
    else if (step === 2 && validateStepDetails()) setStep(3);
  };

  const goBack = () => {
    if (step > 0) setStep(step - 1);
    else if (window.history.length > 1) navigate(-1);
    else navigate("/dashboard/products");
  };

  const handleCreate = async () => {
    if (submittingRef.current) return;

    if (!validateStepDetails()) {
      setStep(2);
      return;
    }

    if (!currentWorkspace?.id) {
      toast.error("Workspace não encontrado");
      return;
    }

    submittingRef.current = true;
    setCreating(true);

    // Generate idempotency key once
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `mqpc:${currentWorkspace.id}:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`;
    }

    try {
      const stockQty = extras.stockQuantity ? parseInt(extras.stockQuantity) : null;

      const body = {
        product: {
          name: details.name.trim(),
          price: {
            amount: parseFloat(details.price),
            currency: "EUR",
            tax_included: true,
          },
          category_id: details.categoryId,
          status: details.publishNow ? "active" : "draft",
          short_description: extras.shortDescription || null,
          description: extras.fullDescription || null,
          sku: extras.sku || null,
        },
        images: images
          .filter((img) => img.storagePath)
          .map((img, i) => {
            const parts = img.storagePath!.split("/");
            const fileName = parts[parts.length - 1];
            const fileId = fileName!.replace(".jpg", "");
            return {
              file_id: fileId,
              storage_path: img.storagePath!,
              position: i + 1,
              alt: details.name.trim(),
            };
          }),
        inventory: {
          track_stock: !!stockQty,
          quantity: stockQty,
          in_stock: true,
        },
        variants: [],
        options: {
          publish_now: details.publishNow,
          generate_slug: true,
          channel: "mobile_quick",
          is_quick_created: true,
          create_audit_log: true,
        },
        client: {
          device: "mobile",
          app_version: "fastcrm-web",
          locale: "pt-PT",
        },
      };

      const { data, error } = await supabase.functions.invoke(
        "product-quick-create",
        {
          body,
          headers: {
            "X-Workspace-Id": currentWorkspace.id,
            "X-Idempotency-Key": idempotencyKeyRef.current,
          },
        }
      );

      if (error) {
        throw new Error(error.message || "Erro ao criar produto");
      }

      if (!data?.success) {
        throw new Error(data?.message || "Erro ao criar produto");
      }

      idempotencyKeyRef.current = null;

      const trackingPayload = {
        images_count: images.filter((img) => img.url).length,
        has_ai: !!extras.shortDescription,
        category_id: details.categoryId,
        channel: "mobile_quick" as const,
      };

      if (details.publishNow) {
        trackMQPCCreatedActive(trackingPayload);
      } else {
        trackMQPCCreatedDraft(trackingPayload);
      }

      toast.success("Produto criado com sucesso! 🎉");
      navigate("/dashboard/store-products");
    } catch (err: any) {
      toast.error("Erro ao criar: " + err.message);
    } finally {
      submittingRef.current = false;
      setCreating(false);
    }
  };

  const categoryName = categories.find((c) => c.id === details.categoryId)?.name || "";

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3 space-y-3">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Criar Produto</h1>
          <span className="text-sm text-muted-foreground">
            {step + 1}/{STEPS.length}
          </span>
        </div>
        <div className="flex gap-2">
          {STEPS.map((label, i) => (
            <div key={label} className="flex-1 space-y-1">
              <div
                className={`h-1 rounded-full transition-colors ${
                  i <= step ? "bg-primary" : "bg-muted"
                }`}
              />
              <p className={`text-[10px] text-center ${i <= step ? "text-primary font-medium" : "text-muted-foreground"}`}>
                {label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-6">
        {step === 0 && <MQPCStepSKU onSKUResult={handleSKUResult} onSkip={handleSKUSkip} initialSku={initialBarcode} />}
        {step === 1 && <MQPCStepImages images={images} onImagesChange={setImages} />}
        {step === 2 && <MQPCStepDetails details={details} onDetailsChange={setDetails} errors={detailErrors} aiPrefilled={aiPrefilled} />}
        {step === 3 && (
          <MQPCStepExtras
            extras={extras}
            onExtrasChange={setExtras}
            productName={details.name}
            categoryName={categoryName}
            aiPrefilled={aiPrefilled}
          />
        )}
      </div>

      {/* Footer - hidden on SKU step (it has its own buttons) */}
      {step > 0 && (
        <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm border-t px-4 py-4 safe-area-pb">
          {step < 3 ? (
            <Button onClick={goNext} className="w-full h-12 text-base gap-2">
              Seguinte
              <ArrowRight className="h-5 w-5" />
            </Button>
          ) : (
            <Button
              onClick={handleCreate}
              disabled={creating}
              className="w-full h-12 text-base gap-2"
            >
              {creating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  A criar...
                </>
              ) : (
                <>
                  <Check className="h-5 w-5" />
                  Criar Produto
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
