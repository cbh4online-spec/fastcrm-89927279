import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { parsePackageContents } from "@/lib/products/supplierAttributes";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  Package,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  TrendingUp,
  Percent,
  Layers,
  Info,
  BarChart3,
  Sparkles,
  Trash2,
  Wrench,
  Search,
  AlertTriangle,
  Save,
  MapPin,
  ScanLine,
} from "lucide-react";
import { BarcodeScannerModal } from "@/components/barcode/BarcodeScannerModal";
import { MarketResearchPanel } from "./pricing/MarketResearchPanel";

import { LocationMapEmbed } from "./LocationMapEmbed";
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
import { Switch } from "@/components/ui/switch";
import { useCapability } from "@/hooks/useCapability";

import { LaborConfigEditor } from "./LaborConfigEditor";
import { PriceWithVatInput } from "./PriceWithVatInput";
import { netFromGross } from "@/utils/productPricing";
import { useCreateProduct, useUpdateProduct } from "@/hooks/useProducts";
import { toast } from "sonner";
import type {
  Product,
  ProductType,
  BillingType,
  ConsumptionModel,
  RecommendedFrequency,
} from "@/types/product";
import {
  consumptionModelLabels,
  recommendedFrequencyLabels,
} from "@/types/product";
import {
  AICommerceAssistantPanel,
  type AICommerceSuggestion,
  type AICommerceTechnical,
} from "./AICommerceAssistantPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SKUSearchPanel } from "./SKUSearchPanel";
import { ProductImageGenerator } from "./ProductImageGenerator";
import {
  CostInput,
  type CostMode,
  type CostBase,
  resolveCostAmount,
} from "./CostInput";
import { ProductImageGalleryManager } from "./ProductImageGalleryManager";
import {
  ProductPhysicalAttributesSection,
  EMPTY_PHYSICAL,
  physicalToPayload,
  physicalFromProduct,
  type PhysicalAttributesValue,
} from "./ProductPhysicalAttributesSection";
import { ProductSpecificationsEditor } from "./ProductSpecificationsEditor";
import { ProductVideoSearch } from "./ProductVideoSearch";
import { PostCreationSuggestionsCard } from "./PostCreationSuggestionsCard";
import { ProductImage360Viewer } from "./ProductImage360Viewer";
import { ProductVariantsEditor } from "./ProductVariantsEditor";
import { ProductStoreOptionsEditor } from "./ProductStoreOptionsEditor";
import { ProductStoreAvailabilityEditor } from "./ProductStoreAvailabilityEditor";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import {
  usePricingRules,
  resolveSuggestedOperationalCostPct,
} from "@/hooks/useProductPricingIntelligence";
import { useProductTypes, useBillingTypes } from "@/hooks/useProductSettings";
import { ProductPublishingPanel } from "./ProductPublishingPanel";
import { ProductCategoryPicker } from "./ProductCategoryPicker";
import { findUniqueCategoryByName } from "@/lib/products/categoryOptions";
import { supabase } from "@/integrations/supabase/client";

const DRAFT_STORAGE_KEY = "product-form-draft";

interface ProductFormDraft {
  name: string;
  productType: ProductType;
  category: string;
  basePrice: string;
  currency: string;
  billingType: BillingType;
  shortDescription: string;
  sku: string;
  directCost: string;
  operationalCost: string;
  commissionDefault: string;
  taxRateEstimate: string;
  targetMargin: string;
  bundlePriceMode: "auto" | "manual";
  consumptionModel: ConsumptionModel;
  includedQuantity: string;
  recommendedFrequency: RecommendedFrequency | "";
  typicalDurationDays: string;
  isTrackable: boolean;
  productImages: string[];
  specifications: Record<string, string>;
  packageContents?: string;
  demoVideoUrl: string;
  laborHours: number;
  laborHourlyRate: number | null;
  laborIncludedInPrice: boolean;
  laborNotes: string;
  skuFoundImages: string[];
  savedAt: number;
}

interface CreateProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | undefined;
}

export function CreateProductDialog({
  open,
  onOpenChange,
  product,
}: CreateProductDialogProps) {
  const [name, setName] = useState("");
  const [productType, setProductType] = useState<ProductType>("simple");
  const [category, setCategory] = useState("");
  // Categoria ligada (products.store_category_id): a escolha na árvore é feita por id
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [basePrice, setBasePrice] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [billingType, setBillingType] = useState<BillingType>("one-off");
  const [shortDescription, setShortDescription] = useState("");
  const [sku, setSku] = useState("");
  const [directCost, setDirectCost] = useState("");
  const [directCostMode, setDirectCostMode] = useState<CostMode>("value");
  const [operationalCost, setOperationalCost] = useState("");
  const [operationalCostMode, setOperationalCostMode] =
    useState<CostMode>("value");
  const [operationalCostBase, setOperationalCostBase] =
    useState<CostBase>("price");
  const [commissionDefault, setCommissionDefault] = useState("");
  const [commissionMode, setCommissionMode] = useState<CostMode>("percent");
  const [commissionBase, setCommissionBase] = useState<CostBase>("price");
  const [taxRateEstimate, setTaxRateEstimate] = useState("");
  const [taxIncluded, setTaxIncluded] = useState(false);
  const [taxRateMode, setTaxRateMode] = useState<CostMode>("percent");
  const [targetMargin, setTargetMargin] = useState("");
  const [targetMarginMode, setTargetMarginMode] = useState<CostMode>("percent");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const canViewCostMargin = useCapability("finance.view");

  const [bundlePriceMode, setBundlePriceMode] = useState<"auto" | "manual">(
    "auto",
  );
  // Consumption model fields
  const [consumptionModel, setConsumptionModel] =
    useState<ConsumptionModel>("units");
  const [includedQuantity, setIncludedQuantity] = useState("");
  const [recommendedFrequency, setRecommendedFrequency] = useState<
    RecommendedFrequency | ""
  >("");
  const [typicalDurationDays, setTypicalDurationDays] = useState("");
  const [isTrackable, setIsTrackable] = useState(true);
  const [showConsumption, setShowConsumption] = useState(false);
  // Conteúdo estruturado gerado pelo motor AI Commerce (aplicado ao gravar).
  const [aiCommerceContent, setAiCommerceContent] =
    useState<AICommerceSuggestion | null>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [skuFoundImages, setSkuFoundImages] = useState<string[]>([]);
  const [specifications, setSpecifications] = useState<Record<string, string>>(
    {},
  );
  const [suggestedSpecs, setSuggestedSpecs] = useState<Record<string, string>>(
    {},
  );
  // Conteúdo da embalagem: um item por linha (products.package_contents)
  const [packageContentsText, setPackageContentsText] = useState("");
  const [isSpecsAutoFilled, setIsSpecsAutoFilled] = useState(false);
  const [demoVideoUrl, setDemoVideoUrl] = useState("");
  const [hasDraft, setHasDraft] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  // Labor config
  const [laborHours, setLaborHours] = useState(0);
  const [laborHourlyRate, setLaborHourlyRate] = useState<number | null>(null);
  const [laborIncludedInPrice, setLaborIncludedInPrice] = useState(true);
  const [laborNotes, setLaborNotes] = useState("");
  const [showCostWarning, setShowCostWarning] = useState(false);
  const [showMarginWarning, setShowMarginWarning] = useState(false);
  const [skuSearchTrigger, setSkuSearchTrigger] = useState(0);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [showWebSearch, setShowWebSearch] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  // B2B Portal visibility
  const [b2bPublished, setB2bPublished] = useState(true);
  const [storePublished, setStorePublished] = useState(false);
  const [sheetPublished, setSheetPublished] = useState(false);
  const [pendingCatalogIds, setPendingCatalogIds] = useState<string[]>([]);
  // Location
  const [location, setLocation] = useState("");
  const [physical, setPhysical] =
    useState<PhysicalAttributesValue>(EMPTY_PHYSICAL);
  // Identificação comercial e garantia (feeds, portes e ficha técnica)
  const [brand, setBrand] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [gtin, setGtin] = useState("");
  const [mpn, setMpn] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState("");
  const [warrantyType, setWarrantyType] = useState("");
  const [activeTab, setActiveTab] = useState("geral");
  // Post-creation suggestions
  const [createdProduct, setCreatedProduct] = useState<{
    id: string;
    name: string;
    workspace_id: string;
  } | null>(null);

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const { data: existingCategories } = useProductCategoriesList();
  const { data: pricingRules = [] } = usePricingRules();
  const { data: productTypesConfig } = useProductTypes();
  const { data: billingTypesConfig } = useBillingTypes();

  const isEditing = !!product;
  const isLoading = createProduct.isPending || updateProduct.isPending;
  const isBundle = productType === "composite";

  // Pré-preenche custos a partir dos defaults da categoria (apenas em criação e quando campos vazios)
  useEffect(() => {
    if (isEditing || !category || !existingCategories) return;
    const cat = existingCategories.find((c: any) => c.name === category) as any;
    if (!cat) return;
    if (!directCost && cat.default_direct_cost != null) {
      setDirectCost(String(cat.default_direct_cost));
      if (cat.default_direct_cost_mode)
        setDirectCostMode(cat.default_direct_cost_mode);
    }
    if (!operationalCost && cat.default_operational_cost != null) {
      setOperationalCost(String(cat.default_operational_cost));
      if (cat.default_operational_cost_mode)
        setOperationalCostMode(cat.default_operational_cost_mode);
      if (cat.default_operational_cost_base)
        setOperationalCostBase(cat.default_operational_cost_base);
    } else if (!operationalCost) {
      // Fallback: regra global/categoria das margens (custo operacional sugerido)
      const suggested = resolveSuggestedOperationalCostPct(
        pricingRules,
        category,
      );
      if (suggested != null) {
        setOperationalCost(String(suggested));
        setOperationalCostMode("percent");
        setOperationalCostBase("price");
      }
    }
    if (!commissionDefault && cat.default_commission != null) {
      setCommissionDefault(String(cat.default_commission));
      if (cat.default_commission_mode)
        setCommissionMode(cat.default_commission_mode);
      if (cat.default_commission_base)
        setCommissionBase(cat.default_commission_base);
    }
    if (!taxRateEstimate && cat.default_tax_rate != null) {
      setTaxRateEstimate(String(cat.default_tax_rate));
      if (cat.default_tax_rate_mode) setTaxRateMode(cat.default_tax_rate_mode);
    }
    if (!targetMargin && cat.default_target_margin != null) {
      setTargetMargin(String(cat.default_target_margin));
      if (cat.default_target_margin_mode)
        setTargetMarginMode(cat.default_target_margin_mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, existingCategories, isEditing]);

  // Calculate margins in real-time (resolve mode/base into € amounts)
  // Margens são sempre calculadas sobre o valor líquido (sem IVA).
  const rawPrice = parseFloat(basePrice) || 0;
  const vatRateNum = parseFloat(taxRateEstimate) || 23; // mesma taxa que o seletor de IVA mostra
  const price = taxIncluded ? netFromGross(rawPrice, vatRateNum) : rawPrice;
  const directCostNum = parseFloat(directCost) || 0;
  const operationalCostNum = parseFloat(operationalCost) || 0;
  // Direct cost: if percent, base is always price (no other base makes sense)
  const cost = resolveCostAmount(directCostNum, directCostMode, "price", {
    price,
    directCost: 0,
  });
  const opCost = resolveCostAmount(
    operationalCostNum,
    operationalCostMode,
    operationalCostBase,
    { price, directCost: cost },
  );
  const grossMargin = price - cost;
  const grossMarginPct = price > 0 ? (grossMargin / price) * 100 : 0;
  const contributionMargin = price - cost - opCost;
  const contributionMarginPct =
    price > 0 ? (contributionMargin / price) * 100 : 0;

  // Save draft to localStorage whenever form changes (only for new products)
  const saveDraft = useCallback(() => {
    if (isEditing) return;

    const hasContent =
      name ||
      sku ||
      basePrice ||
      shortDescription ||
      category ||
      packageContentsText;
    if (!hasContent) return;

    const now = Date.now();
    const draft: ProductFormDraft = {
      name,
      productType,
      category,
      basePrice,
      currency,
      billingType,
      shortDescription,
      sku,
      directCost,
      operationalCost,
      commissionDefault,
      taxRateEstimate,
      targetMargin,
      bundlePriceMode,
      consumptionModel,
      includedQuantity,
      recommendedFrequency,
      typicalDurationDays,
      isTrackable,
      productImages,
      specifications,
      packageContents: packageContentsText,
      demoVideoUrl,
      laborHours,
      laborHourlyRate,
      laborIncludedInPrice,
      laborNotes,
      skuFoundImages,
      savedAt: now,
    };

    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    setDraftSavedAt(now);
  }, [
    isEditing,
    name,
    productType,
    category,
    basePrice,
    currency,
    billingType,
    shortDescription,
    sku,
    directCost,
    operationalCost,
    commissionDefault,
    taxRateEstimate,
    targetMargin,
    bundlePriceMode,
    consumptionModel,
    includedQuantity,
    recommendedFrequency,
    typicalDurationDays,
    isTrackable,
    productImages,
    specifications,
    packageContentsText,
    demoVideoUrl,
    laborHours,
    laborHourlyRate,
    laborIncludedInPrice,
    laborNotes,
    skuFoundImages,
  ]);

  // Load draft or product data on open
  useEffect(() => {
    if (!open) return;

    if (product) {
      setName(product.name);
      setProductType(product.product_type);
      setCategory(product.category || "");
      setCategoryId((product as any).store_category_id ?? null);
      setBasePrice(product.base_price.toString());
      setCurrency(product.currency);
      setBillingType(product.billing_type);
      setShortDescription(product.short_description || "");
      setSku(product.sku || "");
      setDirectCost(product.direct_cost?.toString() || "");
      setDirectCostMode(
        ((product as any).direct_cost_mode as CostMode) || "value",
      );
      setOperationalCost(product.operational_cost?.toString() || "");
      setOperationalCostMode(
        ((product as any).operational_cost_mode as CostMode) || "value",
      );
      setOperationalCostBase(
        ((product as any).operational_cost_base as CostBase) || "price",
      );
      setCommissionDefault(product.commission_default?.toString() || "");
      setCommissionMode(
        ((product as any).commission_mode as CostMode) || "percent",
      );
      setCommissionBase(
        ((product as any).commission_base as CostBase) || "price",
      );
      setTaxRateEstimate(product.tax_rate_estimate_pct?.toString() || "");
      setTaxIncluded(!!(product as any).tax_included);
      setTaxRateMode(((product as any).tax_rate_mode as CostMode) || "percent");
      setTargetMargin(product.target_margin_pct?.toString() || "");
      setTargetMarginMode(
        ((product as any).target_margin_mode as CostMode) || "percent",
      );
      setBundlePriceMode(
        (product.bundle_price_mode as "auto" | "manual") || "auto",
      );
      setShowAdvanced(
        !!product.direct_cost ||
          !!product.operational_cost ||
          !!product.commission_default ||
          !!product.tax_rate_estimate_pct ||
          !!product.target_margin_pct,
      );
      // Consumption model fields
      setConsumptionModel(product.consumption_model || "units");
      setIncludedQuantity(product.included_quantity?.toString() || "");
      setRecommendedFrequency(product.recommended_frequency || "");
      setTypicalDurationDays(product.typical_duration_days?.toString() || "");
      setIsTrackable(product.is_trackable ?? true);
      setShowConsumption(
        !!product.consumption_model ||
          !!product.included_quantity ||
          !!product.recommended_frequency ||
          !!product.typical_duration_days,
      );
      // Technical specifications
      setSpecifications(product.specifications || {});
      setPackageContentsText((product.package_contents ?? []).join("\n"));
      setIsSpecsAutoFilled(false);
      // Demo video
      setDemoVideoUrl(product.demo_video_url || "");
      // Load existing images from product
      setProductImages(product.images || []);
      setSkuFoundImages([]);
      // Labor config
      setLaborHours(product.labor_hours || 0);
      setLaborHourlyRate(product.labor_hourly_rate || null);
      setLaborIncludedInPrice(product.labor_included_in_price ?? true);
      setLaborNotes(product.labor_notes || "");
      // Publishing channels
      setB2bPublished(product.b2b_published ?? true);
      setStorePublished((product as any).store_published ?? false);
      setSheetPublished(product.sheet_published ?? false);
      setPendingCatalogIds([]);
      // Location
      setLocation((product as any).location || "");
      // Physical attributes
      setPhysical(physicalFromProduct(product as any));
      const p = product as any;
      setBrand(p.brand || "");
      setManufacturer(p.manufacturer || "");
      setModel(p.model || "");
      setGtin(p.gtin || "");
      setMpn(p.mpn || "");
      setWarrantyMonths(
        p.warranty_months != null ? String(p.warranty_months) : "",
      );
      setWarrantyType(p.warranty_type || "");
      setActiveTab("geral");
      setHasDraft(false);
    } else {
      // Try to load draft from localStorage
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft) as ProductFormDraft;
          // Only restore if saved within last 30 minutes
          if (Date.now() - draft.savedAt < 30 * 60 * 1000) {
            setName(draft.name);
            setProductType(draft.productType);
            setCategory(draft.category);
            setBasePrice(draft.basePrice);
            setCurrency(draft.currency);
            setBillingType(draft.billingType);
            setShortDescription(draft.shortDescription);
            setSku(draft.sku);
            setDirectCost(draft.directCost);
            setOperationalCost(draft.operationalCost);
            setCommissionDefault(draft.commissionDefault);
            setTaxRateEstimate(draft.taxRateEstimate);
            setTargetMargin(draft.targetMargin);
            setBundlePriceMode(draft.bundlePriceMode);
            setConsumptionModel(draft.consumptionModel);
            setIncludedQuantity(draft.includedQuantity);
            setRecommendedFrequency(draft.recommendedFrequency);
            setTypicalDurationDays(draft.typicalDurationDays);
            setIsTrackable(draft.isTrackable);
            setProductImages(draft.productImages || []);
            // Restore new fields
            setSpecifications(draft.specifications || {});
            setPackageContentsText(draft.packageContents || "");
            setDemoVideoUrl(draft.demoVideoUrl || "");
            setLaborHours(draft.laborHours || 0);
            setLaborHourlyRate(draft.laborHourlyRate || null);
            setLaborIncludedInPrice(draft.laborIncludedInPrice ?? true);
            setLaborNotes(draft.laborNotes || "");
            setSkuFoundImages(draft.skuFoundImages || []);
            setDraftSavedAt(draft.savedAt);
            setHasDraft(true);
            return;
          }
        } catch {
          // Invalid draft, ignore
        }
      }
      // No valid draft, reset form
      resetForm();
      setHasDraft(false);
      setDraftSavedAt(null);
    }
  }, [product, open]);

  // Auto-save draft on changes (debounced via effect cleanup)
  useEffect(() => {
    if (!open || isEditing) return;
    const timeout = setTimeout(saveDraft, 500);
    return () => clearTimeout(timeout);
  }, [open, saveDraft, isEditing]);

  // Save immediately when tab becomes hidden or window loses focus
  useEffect(() => {
    if (!open || isEditing) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        saveDraft();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      saveDraft();
      const hasContent = name || sku || basePrice;
      if (hasContent) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    const handleBlur = () => {
      saveDraft();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("blur", handleBlur);
    };
  }, [open, isEditing, saveDraft, name, sku, basePrice]);

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setHasDraft(false);
    setDraftSavedAt(null);
    resetForm();
  };

  const resetForm = () => {
    setName("");
    setProductType("simple");
    setCategory("");
    setCategoryId(null);
    setBasePrice("");
    setCurrency("EUR");
    setBillingType("one-off");
    setShortDescription("");
    setSku("");
    setDirectCost("");
    setOperationalCost("");
    setCommissionDefault("");
    setTaxRateEstimate("");
    setTaxIncluded(false);
    setTargetMargin("");
    setShowAdvanced(false);
    setBundlePriceMode("auto");
    // Reset consumption fields
    setConsumptionModel("units");
    setIncludedQuantity("");
    setRecommendedFrequency("");
    setTypicalDurationDays("");
    setIsTrackable(true);
    setShowConsumption(false);
    setProductImages([]);
    setSkuFoundImages([]);
    setSpecifications({});
    setPackageContentsText("");
    setDemoVideoUrl("");
    setIsSpecsAutoFilled(false);
    // Reset labor
    setLaborHours(0);
    setLaborHourlyRate(null);
    setLaborIncludedInPrice(true);
    setLaborNotes("");
    // Reset publishing channels
    setB2bPublished(true);
    setStorePublished(false);
    setSheetPublished(false);
    setPendingCatalogIds([]);
    // Reset physical attributes
    setPhysical(EMPTY_PHYSICAL);
    // Reset post-creation suggestions
    setCreatedProduct(null);
    setAiCommerceContent(null);
    setBrand("");
    setManufacturer("");
    setModel("");
    setGtin("");
    setMpn("");
    setWarrantyMonths("");
    setWarrantyType("");
    setActiveTab("geral");
  };

  const handleActualSubmit = async () => {
    // Categoria: por id; sem id (rascunho/produto antigo) só se o nome corresponder a UMA categoria.
    // Texto antigo sem correspondência e não alterado numa edição não é regravado (não cria nem adivinha).
    const resolvedCategoryId =
      categoryId ??
      findUniqueCategoryByName(category, existingCategories ?? [])?.id ??
      null;
    const keepLegacyCategory =
      isEditing &&
      !resolvedCategoryId &&
      !!category &&
      category === (product?.category || "");
    const data: any = {
      name,
      product_type: productType,
      // Limpar a categoria numa edição grava null (antes ficava a antiga)
      category: keepLegacyCategory
        ? undefined
        : category || (isEditing ? null : undefined),
      store_category_id: keepLegacyCategory
        ? undefined
        : resolvedCategoryId || (isEditing ? null : undefined),
      base_price: parseFloat(basePrice) || 0,
      currency,
      billing_type: billingType,
      short_description: shortDescription || undefined,
      sku: sku || undefined,
      images: productImages.length > 0 ? productImages : undefined,
      specifications:
        Object.keys(specifications).length > 0 ? specifications : undefined,
      demo_video_url: demoVideoUrl || undefined,
      // Lista limpa (sem HTML nem repetidos); numa edição, lista vazia limpa o campo
      package_contents: (() => {
        const list = parsePackageContents(packageContentsText);
        return list.length > 0 ? list : isEditing ? null : undefined;
      })(),
      direct_cost: directCost ? parseFloat(directCost) : undefined,
      direct_cost_mode: directCostMode,
      operational_cost: operationalCost
        ? parseFloat(operationalCost)
        : undefined,
      operational_cost_mode: operationalCostMode,
      operational_cost_base: operationalCostBase,
      commission_default: commissionDefault
        ? parseFloat(commissionDefault)
        : undefined,
      commission_mode: commissionMode,
      commission_base: commissionBase,
      tax_rate_estimate_pct: taxRateEstimate
        ? parseFloat(taxRateEstimate)
        : undefined,
      tax_included: taxIncluded,
      tax_rate_mode: taxRateMode,
      target_margin_pct: targetMargin ? parseFloat(targetMargin) : undefined,
      target_margin_mode: targetMarginMode,
    };

    // Bundle specific fields
    if (productType === "composite") {
      data.bundle_price_mode = bundlePriceMode;
    }

    // Consumption model fields
    data.consumption_model = consumptionModel;
    data.included_quantity = includedQuantity
      ? parseInt(includedQuantity)
      : undefined;
    data.recommended_frequency = recommendedFrequency || undefined;
    data.typical_duration_days = typicalDurationDays
      ? parseInt(typicalDurationDays)
      : undefined;
    data.is_trackable = isTrackable;

    // Labor fields
    data.labor_hours = laborHours > 0 ? laborHours : undefined;
    data.labor_hourly_rate = laborHourlyRate || undefined;
    data.labor_included_in_price = laborIncludedInPrice;
    data.labor_notes = laborNotes || undefined;

    // Publishing channels
    data.b2b_published = b2bPublished;
    (data as any).store_published = storePublished;
    (data as any).sheet_published = sheetPublished;
    // Location
    data.location = location || undefined;
    // Physical attributes (frascos líquidos, peso, dimensões, embalagem)
    Object.assign(data, physicalToPayload(physical));
    // Identificação comercial e garantia
    data.brand = brand.trim() || undefined;
    data.manufacturer = manufacturer.trim() || undefined;
    data.model = model.trim() || undefined;
    data.gtin = gtin.trim() || undefined;
    data.mpn = mpn.trim() || undefined;
    data.warranty_months = warrantyMonths
      ? parseInt(warrantyMonths, 10)
      : undefined;
    data.warranty_type = warrantyType || undefined;

    // Conteúdo estruturado do motor AI Commerce (sem preços nem stock)
    if (aiCommerceContent) {
      const ai = aiCommerceContent;
      if (ai.ai_long_description)
        data.commercial_description = ai.ai_long_description;
      if (ai.main_benefits.length) data.main_benefits = ai.main_benefits;
      if (ai.ai_key_features.length) data.features = ai.ai_key_features;
      if (ai.ai_use_cases.length) data.use_cases = ai.ai_use_cases;
      if (ai.ai_target_audience) data.target_audience = ai.ai_target_audience;
      if (ai.ai_problem_solved) data.problem_solved = ai.ai_problem_solved;
      if (ai.seo_title) data.seo_title = ai.seo_title;
      if (ai.seo_description) data.seo_description = ai.seo_description;
      if (ai.schema_type) data.schema_type = ai.schema_type;
    }

    let savedProductId: string | null = null;
    if (isEditing) {
      await updateProduct.mutateAsync({ id: product!.id, ...data });
      savedProductId = product!.id;
      await persistAICommerce(
        product!.id,
        (product as any)?.workspace_id ?? null,
      );
    } else {
      const created = await createProduct.mutateAsync(data);
      savedProductId = created?.id ?? null;
      // Show post-creation suggestions instead of closing immediately
      if (created?.id && created?.workspace_id) {
        // Apply selected digital catalogs (create mode)
        await applyPendingCatalogs(created.id);
        await persistAICommerce(created.id, created.workspace_id);
        setCreatedProduct({
          id: created.id,
          name: created.name,
          workspace_id: created.workspace_id,
        });
        // Clear draft after successful save
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setHasDraft(false);
        setDraftSavedAt(null);
        setShowCostWarning(false);
        return; // Don't close dialog yet - show suggestions
      }
    }

    // Apply pending catalogs (edit mode or fallback)
    if (savedProductId) {
      await applyPendingCatalogs(savedProductId);
    }

    // Clear draft after successful save
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setHasDraft(false);
    setDraftSavedAt(null);
    setShowCostWarning(false);
    onOpenChange(false);
  };

  /** Guarda o conteúdo gerado na camada AI Commerce do produto. */
  const persistAICommerce = async (
    productId: string,
    workspaceId: string | null,
  ) => {
    if (!aiCommerceContent || !workspaceId) return;
    const ai = aiCommerceContent;
    try {
      const { error } = await supabase.from("product_ai_commerce").upsert(
        {
          workspace_id: workspaceId,
          product_id: productId,
          ai_title: ai.ai_title || null,
          ai_category: ai.ai_category || null,
          ai_short_description: ai.ai_short_description || null,
          ai_long_description: ai.ai_long_description || null,
          ai_target_audience: ai.ai_target_audience || null,
          ai_problem_solved: ai.ai_problem_solved || null,
          ai_use_cases: ai.ai_use_cases,
          ai_key_features: ai.ai_key_features,
          ai_keywords: ai.ai_keywords,
          ai_recommendation_context: ai.ai_recommendation_context || null,
          ai_exclusions: ai.ai_exclusions || null,
          ai_faq: ai.ai_faq,
        } as any,
        { onConflict: "product_id" },
      );
      if (error) {
        console.error("[AI Commerce] upsert failed:", error);
        toast.error(
          "Produto guardado, mas o conteúdo AI Commerce não foi gravado",
        );
      }
    } catch (e) {
      console.error("[AI Commerce] persist error:", e);
    }
  };

  const applyPendingCatalogs = async (productId: string) => {
    if (!pendingCatalogIds.length) return;
    try {
      const rows = pendingCatalogIds.map((catalog_id) => ({
        catalog_id,
        product_id: productId,
        sort_order: 0,
      }));
      // Upsert ignoring duplicates via onConflict
      const { error } = await supabase
        .from("product_catalog_items")
        .upsert(rows as any, {
          onConflict: "catalog_id,product_id",
          ignoreDuplicates: true,
        });
      if (error) {
        console.error("[Publishing] Failed to add to catalogs:", error);
        toast.error(
          "Produto guardado, mas falhou ao adicionar a alguns catálogos",
        );
      }
    } catch (e: any) {
      console.error("[Publishing] applyPendingCatalogs:", e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Valores líquidos (sem IVA) e custos já resolvidos em € — ver cálculo em tempo real acima.
    const priceValue = price;
    const costValue = cost;

    // Hard block: preço líquido abaixo do custo direto
    if (priceValue > 0 && costValue > 0 && priceValue < costValue) {
      toast.error(
        "O preço de venda sem IVA não pode ser inferior ao custo. Corrija antes de guardar.",
      );
      return;
    }

    // Warning: no cost defined
    if (priceValue > 0 && costValue === 0) {
      setShowCostWarning(true);
      return;
    }

    // Warning: margem comercial (sobre PVP líquido, custo total) abaixo de 10%
    if (priceValue > 0 && costValue > 0 && contributionMarginPct < 10) {
      setShowMarginWarning(true);
      return;
    }

    await handleActualSubmit();
  };

  const handleConfirmWithoutCost = async () => {
    setShowCostWarning(false);
    await handleActualSubmit();
  };

  const handleConfirmLowMargin = async () => {
    setShowMarginWarning(false);
    await handleActualSubmit();
  };

  // For bundles in auto mode, price is optional (calculated from components)
  const isValid =
    name.trim() &&
    (isBundle && bundlePriceMode === "auto"
      ? true
      : parseFloat(basePrice) >= 0);

  const getMarginColor = (pct: number) => {
    if (pct < 0) return "text-destructive";
    if (pct >= 30) return "text-green-600";
    if (pct >= 15) return "text-yellow-600";
    return "text-destructive";
  };

  // AI Assistant handlers
  // Sugestões (IA/pesquisa) só são aceites se a categoria já existir — nunca criam categorias novas
  const handleApplyCategory = (cat: string) => {
    const match = findUniqueCategoryByName(cat, existingCategories ?? []);
    if (match) {
      setCategory(match.name);
      setCategoryId(match.id);
    } else if (cat?.trim()) {
      toast.info(
        `Categoria sugerida «${cat.trim()}» não corresponde a uma única categoria existente. Escolha-a na lista.`,
      );
    }
  };
  const handleApplyDescription = (desc: string) => setShortDescription(desc);
  const handleApplyProductType = (type: ProductType) => setProductType(type);
  const handleApplyName = (newName: string) => setName(newName);
  const handleApplySpecifications = (specs: Record<string, string>) => {
    // Separate specs that have values vs empty ones
    const filledSpecs: Record<string, string> = {};
    const emptySpecs: Record<string, string> = {};

    Object.entries(specs).forEach(([key, value]) => {
      if (value) {
        filledSpecs[key] = value;
      } else {
        emptySpecs[key] = value;
      }
    });

    // Apply filled specs directly
    setSpecifications((prev) => ({ ...prev, ...filledSpecs }));

    // Store any additional found specs as suggestions (for specs not yet in specifications)
    setSuggestedSpecs((prev) => {
      const newSuggested = { ...prev };
      Object.entries(filledSpecs).forEach(([key, value]) => {
        // Only suggest if not already in specifications
        if (!specifications[key]) {
          newSuggested[key] = value;
        }
      });
      return newSuggested;
    });

    setIsSpecsAutoFilled(true);
  };
  const handleApplyAll = (data: {
    name?: string | undefined;
    description?: string | undefined;
    category?: string | undefined;
    images?: string[] | undefined;
    specifications?: Record<string, string> | undefined;
  }) => {
    if (data.name) setName(data.name);
    if (data.description) setShortDescription(data.description);
    if (data.category) handleApplyCategory(data.category);
    if (data.images && data.images.length > 0) {
      // Store found images for gallery selection
      setSkuFoundImages((prev) => {
        const allImages = [...prev, ...data.images!];
        return [...new Set(allImages)];
      });
    }
    if (data.specifications && Object.keys(data.specifications).length > 0) {
      // Apply specs and also set as suggestions for the editor
      handleApplySpecifications(data.specifications);
    }
  };

  /** Aplica dados técnicos sugeridos pelo AI Commerce, sem sobrepor o que já está preenchido. */
  const handleApplyTechnical = (t: AICommerceTechnical) => {
    if (t.brand && !brand.trim()) setBrand(t.brand);
    if (t.manufacturer && !manufacturer.trim()) setManufacturer(t.manufacturer);
    if (t.model && !model.trim()) setModel(t.model);
    if (t.warranty_months && !warrantyMonths)
      setWarrantyMonths(String(t.warranty_months));
    if (t.warranty_type && !warrantyType) setWarrantyType(t.warranty_type);
    const specs = t.specifications || {};
    if (Object.keys(specs).length > 0) {
      setSpecifications((prev) => {
        const next = { ...prev };
        Object.entries(specs).forEach(([k, v]) => {
          if (!next[k]) next[k] = v;
        });
        return next;
      });
      setIsSpecsAutoFilled(true);
    }
    toast.success("Dados técnicos aplicados na ficha");
  };

  const handleApplyImages = (images: string[]) => {
    // Store found images for gallery selection
    setSkuFoundImages((prev) => {
      const allImages = [...prev, ...images];
      return [...new Set(allImages)];
    });
  };

  const handleSkuImagesFound = (images: string[]) => {
    // Store SKU found images without auto-applying
    setSkuFoundImages(images);
  };

  // If we have a created product, show suggestions view
  if (createdProduct) {
    return (
      <Dialog
        open={open}
        onOpenChange={() => {
          setCreatedProduct(null);
          onOpenChange(false);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pr-6">
              <Sparkles className="h-5 w-5 text-amber-500" />
              Sugestões de Cross-sell & Up-sell
            </DialogTitle>
          </DialogHeader>
          <PostCreationSuggestionsCard
            productId={createdProduct.id}
            workspaceId={createdProduct.workspace_id}
            productName={createdProduct.name}
            onDismiss={() => {
              setCreatedProduct(null);
              onOpenChange(false);
            }}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-2xl font-bold tracking-tight">
                {isEditing ? "Editar produto" : "Criar produto"}
              </DialogTitle>
              {hasDraft && !isEditing && (
                <p className="text-xs text-muted-foreground mt-1">
                  Rascunho restaurado automaticamente
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {draftSavedAt && !isEditing && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Save className="h-3 w-3" />
                  Guardado
                </span>
              )}
              {hasDraft && !isEditing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground hover:text-destructive"
                  onClick={clearDraft}
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Limpar rascunho
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
              <TabsTrigger value="geral">Geral &amp; IA</TabsTrigger>
              <TabsTrigger value="preco">Preço &amp; IVA</TabsTrigger>
              <TabsTrigger value="tecnico">Especificações</TabsTrigger>
              <TabsTrigger value="media">Fotos &amp; Vídeo</TabsTrigger>
            </TabsList>

            {/* ---------------- GERAL & IDENTIFICAÇÃO ---------------- */}
            <TabsContent value="geral" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="sku">Código / SKU / Referência</Label>
                <div className="flex gap-2">
                  <Input
                    id="sku"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Código EAN, referência, SKU..."
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setScannerOpen(true)}
                    title="Ler código de barras com a câmara"
                    aria-label="Ler com câmara"
                  >
                    <ScanLine className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={!sku.trim()}
                    onClick={() => {
                      setShowWebSearch(true);
                      setSkuSearchTrigger((prev) => prev + 1);
                    }}
                    title="Pesquisar dados do produto"
                    aria-label="Pesquisar dados do produto"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Insira o código, leia com a câmara ou clique na lupa para
                  pesquisar automaticamente
                </p>
              </div>

              <BarcodeScannerModal
                open={scannerOpen}
                onOpenChange={setScannerOpen}
                onScan={(code) => {
                  setSku(code);
                  setScannerOpen(false);
                  setShowWebSearch(true);
                  setTimeout(() => setSkuSearchTrigger((prev) => prev + 1), 50);
                }}
              />

              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome do produto"
                  required
                />
              </div>

              {/* AI Commerce — motor central, aqui no Geral */}
              <AICommerceAssistantPanel
                productId={product?.id}
                draft={{
                  name,
                  sku,
                  brand,
                  category,
                  productType,
                  shortDescription,
                }}
                onApplyName={handleApplyName}
                onApplyCategory={handleApplyCategory}
                onApplyShortDescription={handleApplyDescription}
                onApplyStructured={setAiCommerceContent}
                onApplyTechnical={handleApplyTechnical}
              />

              <Collapsible open={showWebSearch} onOpenChange={setShowWebSearch}>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between h-8 text-xs"
                  >
                    <span className="flex items-center gap-1.5">
                      <Search className="h-3.5 w-3.5" />
                      Pesquisar ficha e fotos na internet pelo código
                    </span>
                    {showWebSearch ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2">
                  <SKUSearchPanel
                    sku={sku}
                    searchTrigger={skuSearchTrigger}
                    onApplyName={handleApplyName}
                    onApplyDescription={handleApplyDescription}
                    onApplyCategory={handleApplyCategory}
                    onApplyImages={handleApplyImages}
                    onImagesFound={handleSkuImagesFound}
                    onApplySpecifications={handleApplySpecifications}
                    onApplyAll={handleApplyAll}
                  />
                </CollapsibleContent>
              </Collapsible>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="brand">Marca</Label>
                  <Input
                    id="brand"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="ex: Ajax Systems"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manufacturer">Fabricante</Label>
                  <Input
                    id="manufacturer"
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="ex: Ajax Systems LLC"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model">Modelo</Label>
                  <Input
                    id="model"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="ex: BulletCam 5 HLVF"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gtin">EAN / GTIN</Label>
                  <Input
                    id="gtin"
                    value={gtin}
                    onChange={(e) => setGtin(e.target.value)}
                    placeholder="Código de barras do fabricante"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpn">MPN (referência do fabricante)</Label>
                  <Input
                    id="mpn"
                    value={mpn}
                    onChange={(e) => setMpn(e.target.value)}
                    placeholder="ex: AJ-BULLETCAM-5-HLVF-W"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                EAN/GTIN e MPN são obrigatórios nos feeds de compras e nunca são
                inventados pela IA.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select
                    value={productType}
                    onValueChange={(v) => setProductType(v as ProductType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {productTypesConfig
                        ?.filter((t) => t.is_active)
                        .map((type) => (
                          <SelectItem key={type.id} value={type.code}>
                            {type.code === "composite" ||
                            type.code === "programa" ? (
                              <span className="flex items-center gap-2">
                                <Layers className="h-4 w-4" />
                                {type.label}
                              </span>
                            ) : (
                              type.label
                            )}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Categoria</Label>
                  <ProductCategoryPicker
                    id="category"
                    value={category}
                    categoryId={categoryId}
                    onChange={(name, id) => {
                      setCategory(name);
                      setCategoryId(id);
                    }}
                  />
                </div>
              </div>

              {isBundle && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Bundles são compostos por outros produtos. Depois de criar,
                    adicione componentes na aba "Componentes".
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">Descrição curta</Label>
                  <span className="text-xs text-muted-foreground">
                    Use o AI Commerce no topo para gerar
                  </span>
                </div>

                <Textarea
                  id="description"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Breve descrição do produto"
                  rows={3}
                />
              </div>

              <Collapsible open={showLocation} onOpenChange={setShowLocation}>
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between h-8 text-xs"
                  >
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      Localização {location ? `· ${location}` : "(opcional)"}
                    </span>
                    {showLocation ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 pt-2">
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="ex: Albergaria-a-Velha, Portugal"
                  />
                  {location && (
                    <LocationMapEmbed
                      location={location}
                      height={180}
                      showHeader={false}
                    />
                  )}
                </CollapsibleContent>
              </Collapsible>

              <Card className="p-4">
                <ProductPublishingPanel
                  productId={isEditing && product ? product.id : null}
                  initial={{
                    b2b_published: b2bPublished,
                    store_published: storePublished,
                    sheet_published: sheetPublished,
                  }}
                  onLocalChange={(next) => {
                    setB2bPublished(next.b2b_published);
                    setStorePublished(next.store_published);
                    setSheetPublished(next.sheet_published);
                    setPendingCatalogIds(next.catalogIds);
                  }}
                />
              </Card>

              {isEditing && product ? (
                <>
                  <ProductVariantsEditor
                    productId={product.id}
                    workspaceId={product.workspace_id}
                    basePrice={product.base_price}
                    currency={product.currency}
                  />
                  <ProductStoreOptionsEditor productId={product.id} />
                  <ProductStoreAvailabilityEditor productId={product.id} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tem cores, tamanhos ou tecidos? Crie o produto primeiro e abra
                  a ficha para acrescentar as variantes.
                </p>
              )}
            </TabsContent>

            {/* ---------------- PREÇO & FISCALIDADE ---------------- */}
            <TabsContent value="preco" className="space-y-4 pt-4">
              {isBundle && (
                <div className="space-y-2">
                  <Label>Modo de Preço</Label>
                  <Select
                    value={bundlePriceMode}
                    onValueChange={(v) =>
                      setBundlePriceMode(v as "auto" | "manual")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">
                        Automático (soma dos componentes)
                      </SelectItem>
                      <SelectItem value="manual">
                        Manual (preço fixo)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {bundlePriceMode === "auto" && (
                    <p className="text-xs text-muted-foreground">
                      O preço será calculado automaticamente com base nos
                      componentes.
                    </p>
                  )}
                </div>
              )}

              <PriceWithVatInput
                label={isBundle ? "Preço do Bundle" : "Preço Base"}
                basePrice={basePrice}
                onBasePriceChange={setBasePrice}
                taxIncluded={taxIncluded}
                onTaxIncludedChange={setTaxIncluded}
                vatRate={taxRateEstimate || "23"}
                onVatRateChange={setTaxRateEstimate}
                currency={currency}
                required={!isBundle || bundlePriceMode === "manual"}
                disabled={isBundle && bundlePriceMode === "auto"}
                placeholder={
                  isBundle && bundlePriceMode === "auto"
                    ? "Calculado automaticamente"
                    : "0.00"
                }
              />

              {isEditing && product && (
                <MarketResearchPanel
                  productId={product.id}
                  workspaceId={product.workspace_id || ""}
                  productName={name}
                  sku={sku || undefined}
                  brand={brand || undefined}
                  category={category || undefined}
                  currentPrice={parseFloat(basePrice) || undefined}
                  costPrice={parseFloat(directCost) || undefined}
                  vatRate={parseFloat(taxRateEstimate) || 23}
                  onApplyPrice={(netPrice, grossPrice) => {
                    // Os preços das lojas são PVP c/IVA: guarda conforme o modo do produto.
                    setBasePrice(
                      (taxIncluded ? grossPrice : netPrice).toFixed(2),
                    );
                  }}
                />
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Moeda</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="BRL">BRL (R$)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Cobrança</Label>
                  <Select
                    value={billingType}
                    onValueChange={(v) => setBillingType(v as BillingType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {billingTypesConfig
                        ?.filter((t) => t.is_active)
                        .map((type) => (
                          <SelectItem key={type.id} value={type.code}>
                            {type.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {canViewCostMargin && (
                <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full justify-between"
                    >
                      <span className="text-muted-foreground flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Custos e Margens
                      </span>
                      {showAdvanced ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-4">
                    <p className="text-xs text-muted-foreground">
                      {isBundle
                        ? "Para bundles, os custos podem ser calculados automaticamente a partir dos componentes."
                        : "Define custos para calcular margens automaticamente."}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <CostInput
                        id="directCost"
                        label="Custo Direto"
                        value={directCost}
                        onValueChange={setDirectCost}
                        mode={directCostMode}
                        onModeChange={setDirectCostMode}
                      />
                      <CostInput
                        id="operationalCost"
                        label="Custo Operacional"
                        value={operationalCost}
                        onValueChange={setOperationalCost}
                        mode={operationalCostMode}
                        onModeChange={setOperationalCostMode}
                        base={operationalCostBase}
                        onBaseChange={setOperationalCostBase}
                        showBase
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <CostInput
                        id="commission"
                        label="Comissão"
                        value={commissionDefault}
                        onValueChange={setCommissionDefault}
                        mode={commissionMode}
                        onModeChange={setCommissionMode}
                        base={commissionBase}
                        onBaseChange={setCommissionBase}
                        showBase
                      />
                      <CostInput
                        id="taxRate"
                        label="Imposto"
                        value={taxRateEstimate}
                        onValueChange={setTaxRateEstimate}
                        mode={taxRateMode}
                        onModeChange={setTaxRateMode}
                        percentOnly
                      />
                      <CostInput
                        id="targetMargin"
                        label="Margem Alvo"
                        value={targetMargin}
                        onValueChange={setTargetMargin}
                        mode={targetMarginMode}
                        onModeChange={setTargetMarginMode}
                      />
                    </div>

                    {price > 0 && (cost > 0 || opCost > 0) && (
                      <Card className="p-4 bg-muted/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Percent className="h-4 w-4" />
                          <span className="text-sm font-medium">
                            Margens calculadas
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">
                              Margem Bruta
                            </p>
                            <p
                              className={`font-semibold ${getMarginColor(grossMarginPct)}`}
                            >
                              {new Intl.NumberFormat("pt-PT", {
                                style: "currency",
                                currency,
                              }).format(grossMargin)}{" "}
                              ({grossMarginPct.toFixed(1)}%)
                            </p>
                          </div>
                          {opCost > 0 && (
                            <div>
                              <p className="text-muted-foreground">
                                Margem Contribuição
                              </p>
                              <p
                                className={`font-semibold ${getMarginColor(contributionMarginPct)}`}
                              >
                                {new Intl.NumberFormat("pt-PT", {
                                  style: "currency",
                                  currency,
                                }).format(contributionMargin)}{" "}
                                ({contributionMarginPct.toFixed(1)}%)
                              </p>
                            </div>
                          )}
                        </div>
                      </Card>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              )}

              <Collapsible
                open={showConsumption}
                onOpenChange={setShowConsumption}
              >
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between"
                  >
                    <span className="text-muted-foreground flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Modelo de Consumo
                    </span>
                    {showConsumption ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-4">
                  <p className="text-xs text-muted-foreground">
                    Define como este produto é consumido. A IA usa estes dados
                    para prever e sugerir ações.
                  </p>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Modelo de Consumo</Label>
                      <Select
                        value={consumptionModel}
                        onValueChange={(v) =>
                          setConsumptionModel(v as ConsumptionModel)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sessions">
                            {consumptionModelLabels.sessions}
                          </SelectItem>
                          <SelectItem value="units">
                            {consumptionModelLabels.units}
                          </SelectItem>
                          <SelectItem value="time">
                            {consumptionModelLabels.time}
                          </SelectItem>
                          <SelectItem value="free">
                            {consumptionModelLabels.free}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="includedQuantity">
                        {consumptionModel === "sessions"
                          ? "Sessões Incluídas"
                          : consumptionModel === "units"
                            ? "Unidades Incluídas"
                            : "Quantidade Incluída"}
                      </Label>
                      <Input
                        id="includedQuantity"
                        type="number"
                        min="0"
                        value={includedQuantity}
                        onChange={(e) => setIncludedQuantity(e.target.value)}
                        placeholder={
                          consumptionModel === "free" ? "Ilimitado" : "ex: 10"
                        }
                        disabled={consumptionModel === "free"}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Frequência Recomendada</Label>
                      <Select
                        value={recommendedFrequency}
                        onValueChange={(v) =>
                          setRecommendedFrequency(v as RecommendedFrequency)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecionar..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">
                            {recommendedFrequencyLabels.daily}
                          </SelectItem>
                          <SelectItem value="weekly">
                            {recommendedFrequencyLabels.weekly}
                          </SelectItem>
                          <SelectItem value="biweekly">
                            {recommendedFrequencyLabels.biweekly}
                          </SelectItem>
                          <SelectItem value="monthly">
                            {recommendedFrequencyLabels.monthly}
                          </SelectItem>
                          <SelectItem value="quarterly">
                            {recommendedFrequencyLabels.quarterly}
                          </SelectItem>
                          <SelectItem value="yearly">
                            {recommendedFrequencyLabels.yearly}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="typicalDuration">
                        Duração Típica (dias)
                      </Label>
                      <Input
                        id="typicalDuration"
                        type="number"
                        min="0"
                        value={typicalDurationDays}
                        onChange={(e) => setTypicalDurationDays(e.target.value)}
                        placeholder="ex: 30, 90, 365"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div className="space-y-0.5">
                      <Label htmlFor="trackable">Rastreável</Label>
                      <p className="text-xs text-muted-foreground">
                        Permite acompanhar uso e consumo deste produto
                      </p>
                    </div>
                    <Switch
                      id="trackable"
                      checked={isTrackable}
                      onCheckedChange={setIsTrackable}
                    />
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <LaborConfigEditor
                laborHours={laborHours}
                laborHourlyRate={laborHourlyRate}
                laborIncludedInPrice={laborIncludedInPrice}
                laborNotes={laborNotes}
                onChange={(config) => {
                  setLaborHours(config.laborHours);
                  setLaborHourlyRate(config.laborHourlyRate);
                  setLaborIncludedInPrice(config.laborIncludedInPrice);
                  setLaborNotes(config.laborNotes);
                }}
                productName={name}
                productCategory={category}
                productType={productType}
              />
            </TabsContent>

            {/* ---------------- ESPECIFICAÇÕES, PESO & GARANTIA ---------------- */}
            <TabsContent value="tecnico" className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="warrantyMonths">Garantia (meses)</Label>
                  <Input
                    id="warrantyMonths"
                    type="number"
                    min="0"
                    max="240"
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                    placeholder="ex: 36"
                  />
                  <p className="text-xs text-muted-foreground">
                    Na União Europeia, a garantia legal para consumidor final é
                    de 36 meses.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de garantia</Label>
                  <Select
                    value={warrantyType || undefined}
                    onValueChange={setWarrantyType}
                  >
                    <SelectTrigger aria-label="Tipo de garantia">
                      <SelectValue placeholder="Selecionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="legal">Garantia legal</SelectItem>
                      <SelectItem value="manufacturer">
                        Garantia do fabricante
                      </SelectItem>
                      <SelectItem value="store">Garantia da loja</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <ProductPhysicalAttributesSection
                value={physical}
                onChange={setPhysical}
                defaultOpen
              />

              <ProductSpecificationsEditor
                specifications={specifications}
                onChange={(specs) => {
                  setSpecifications(specs);
                  const newSuggested = { ...suggestedSpecs };
                  Object.keys(specs).forEach((key) => {
                    delete newSuggested[key];
                  });
                  setSuggestedSpecs(newSuggested);
                }}
                suggestedCategory={category}
                isAutoFilled={isSpecsAutoFilled}
                suggestedSpecs={suggestedSpecs}
              />

              <div className="space-y-2">
                <Label htmlFor="packageContents">Conteúdo da embalagem</Label>
                <Textarea
                  id="packageContents"
                  value={packageContentsText}
                  onChange={(e) => setPackageContentsText(e.target.value)}
                  rows={4}
                  placeholder={
                    "1 × Câmara\n1 × Suporte de parede\n1 × Guia rápido"
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Um item por linha. Aparece na loja no separador «Conteúdo da
                  embalagem» do modelo de página de produto «Técnico
                  (separadores)».
                </p>
              </div>
            </TabsContent>

            {/* ---------------- FOTOS & VÍDEO ---------------- */}
            <TabsContent value="media" className="space-y-4 pt-4">
              <ProductImageGalleryManager
                images={productImages}
                onImagesChange={setProductImages}
                skuImages={skuFoundImages}
                maxImages={10}
                productName={name}
              />

              <ProductImageGenerator
                productName={name}
                category={category}
                description={shortDescription}
                images={productImages}
                onImagesChange={setProductImages}
                maxImages={10}
              />

              {productImages.length >= 3 && (
                <ProductImage360Viewer
                  images={productImages}
                  productName={name}
                />
              )}

              <ProductVideoSearch
                productName={name}
                sku={sku}
                videoUrl={demoVideoUrl}
                onVideoChange={setDemoVideoUrl}
              />
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!isValid || isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEditing ? "Guardar" : "Criar Produto"}
            </Button>
          </DialogFooter>
        </form>

        {/* Cost Warning Dialog */}
        <AlertDialog open={showCostWarning} onOpenChange={setShowCostWarning}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Produto sem Preço de Custo
              </AlertDialogTitle>
              <AlertDialogDescription className="space-y-3">
                <p>
                  Este produto tem preço de venda (
                  {new Intl.NumberFormat("pt-PT", {
                    style: "currency",
                    currency,
                  }).format(parseFloat(basePrice) || 0)}
                  ) mas não tem preço de custo definido.
                </p>
                <div className="bg-muted/50 rounded-lg p-3 text-sm">
                  <p className="font-medium mb-1">
                    Sem custo, não é possível calcular:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Margem bruta</li>
                    <li>Margem de contribuição</li>
                    <li>Rentabilidade do produto</li>
                  </ul>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  setShowCostWarning(false);
                  setShowAdvanced(true);
                  // Focus on cost field after a short delay
                  setTimeout(() => {
                    document.getElementById("directCost")?.focus();
                  }, 100);
                }}
              >
                Adicionar Custo
              </AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmWithoutCost}>
                Gravar Sem Custo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Low margin warning */}
        <AlertDialog
          open={showMarginWarning}
          onOpenChange={setShowMarginWarning}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Margem abaixo do recomendado
              </AlertDialogTitle>
              <AlertDialogDescription className="space-y-3">
                <p>
                  A margem deste produto ({grossMarginPct.toFixed(1)}%) está
                  abaixo do mínimo recomendado (10%).
                </p>
                <div className="bg-muted/50 rounded-lg p-3 text-sm">
                  <p>
                    Preço:{" "}
                    {new Intl.NumberFormat("pt-PT", {
                      style: "currency",
                      currency,
                    }).format(price)}
                  </p>
                  <p>
                    Custo:{" "}
                    {new Intl.NumberFormat("pt-PT", {
                      style: "currency",
                      currency,
                    }).format(cost)}
                  </p>
                  <p className="font-medium mt-1">
                    Margem: {grossMarginPct.toFixed(1)}%
                  </p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Corrigir Preço</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmLowMargin}>
                Guardar Mesmo Assim
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
