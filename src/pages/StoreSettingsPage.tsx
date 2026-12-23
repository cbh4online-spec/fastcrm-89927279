import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useStoreSettings, useUpsertStoreSettings } from "@/hooks/useStoreSettings";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Store,
  Palette,
  Bell,
  Save,
  Loader2,
  Truck,
  TrendingUp,
  ShoppingBag,
  CreditCard,
  FileText,
  Scale,
  SlidersHorizontal,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { StoreShareCard } from "@/components/store-settings/StoreShareCard";
import { ShippingMethodsManager } from "@/components/store-settings/ShippingMethodsManager";
import { StoreC2CSettings } from "@/components/store-settings/StoreC2CSettings";
import { StoreIdentitySettings } from "@/components/store-settings/sections/StoreIdentitySettings";
import { StoreBrandingSettings } from "@/components/store-settings/sections/StoreBrandingSettings";
import { StoreNotificationSettings } from "@/components/store-settings/sections/StoreNotificationSettings";
import { StoreGrowthSettings } from "@/components/store-settings/sections/StoreGrowthSettings";
import { StorePaymentSettings } from "@/components/store-settings/sections/StorePaymentSettings";
import { StoreSellerSettings } from "@/components/store-settings/sections/StoreSellerSettings";
import { StoreLegalSettings } from "@/components/store-settings/sections/StoreLegalSettings";
import { useShippingMethods } from "@/hooks/useShippingMethods";
import { validateSeller, sellerPayload, type SellerForm } from "@/lib/store/sellerInfo";
import { StoreMetaPixelSettings } from "@/components/store/settings/StoreMetaPixelSettings";
import { StoreHomeTitleSettings } from "@/components/store/settings/StoreHomeTitleSettings";
import { StoreFaviconSettings } from "@/components/store/settings/StoreFaviconSettings";
import { StoreThemeSettingsCard } from "@/components/store/settings/StoreThemeSettingsCard";
import { StoreProductPageSettings } from "@/components/store/settings/StoreProductPageSettings";
import { StoreCatalogFilterSettings } from "@/components/store/settings/StoreCatalogFilterSettings";
import { StoreCommunitySettings } from "@/components/store/settings/StoreCommunitySettings";
import { StoreWhatsAppButtonSettings } from "@/components/store/settings/StoreWhatsAppButtonSettings";
import { StoreBusinessPageSettings } from "@/components/store/settings/StoreBusinessPageSettings";

export default function StoreSettingsPage() {
  const { currentWorkspace } = useWorkspace();
  const { data: settings, isLoading } = useStoreSettings();
  const upsert = useUpsertStoreSettings();
  const { data: shippingMethods = [] } = useShippingMethods();
  const hasAssembly = shippingMethods.some((m) => m.is_active && m.service_type === "assembly");
  const [isGeneratingBanner, setIsGeneratingBanner] = useState(false);
  const [isSuggestingColors, setIsSuggestingColors] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  const [seller, setSeller] = useState<SellerForm>({
    seller_legal_name: "", seller_tax_id: "", seller_address: "", delivery_business_days: "",
  });
  const [form, setForm] = useState({
    store_name: "",
    store_description: "",
    logo_url: "",
    banner_url: "",
    primary_color: "#6366f1",
    accent_color: "#f59e0b",
    footer_text: "",
    show_categories: true,
    show_search: true,
    hide_out_of_stock: false,
    notification_email: "",
    store_slug: "",
    custom_domain: "",
  });

  useEffect(() => {
    if (settings) {
      const st = settings as any;
      setSeller({
        seller_legal_name: st.seller_legal_name || "",
        seller_tax_id: st.seller_tax_id || "",
        seller_address: st.seller_address || "",
        delivery_business_days: st.delivery_business_days ? String(st.delivery_business_days) : "",
      });
      setForm({
        store_name: settings.store_name || "",
        store_description: settings.store_description || "",
        logo_url: settings.logo_url || "",
        banner_url: settings.banner_url || "",
        primary_color: settings.primary_color || "#6366f1",
        accent_color: settings.accent_color || "#f59e0b",
        footer_text: settings.footer_text || "",
        show_categories: settings.show_categories ?? true,
        show_search: settings.show_search ?? true,
        hide_out_of_stock: settings.hide_out_of_stock ?? false,
        notification_email: settings.notification_email || "",
        store_slug: settings.store_slug || "",
        custom_domain: settings.custom_domain || "",
      });
    }
  }, [settings]);

  const RESERVED_SLUGS = ["admin", "api", "checkout", "store", "dashboard", "auth", "login", "signup"];
  const SLUG_REGEX = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/;

  const slugError = (() => {
    const s = form.store_slug.trim();
    if (!s) return null;
    if (s.length < 3) return "Mínimo 3 caracteres";
    if (!SLUG_REGEX.test(s)) return "Apenas letras minúsculas, números e hífens";
    if (RESERVED_SLUGS.includes(s)) return "Este nome está reservado";
    return null;
  })();

  const handleFileUpload = useCallback(async (file: File, type: "logo" | "banner") => {
    if (!currentWorkspace?.id) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Ficheiro demasiado grande. Máximo: 2MB"); return; }
    if (!file.type.startsWith("image/")) { toast.error("Apenas ficheiros de imagem são permitidos"); return; }
    const setUploading = type === "logo" ? setIsUploadingLogo : setIsUploadingBanner;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${currentWorkspace.id}/${type}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("store-assets").upload(filePath, file, { contentType: file.type, upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("store-assets").getPublicUrl(filePath);
      setForm(p => ({ ...p, [type === "logo" ? "logo_url" : "banner_url"]: publicUrl }));
      toast.success(`${type === "logo" ? "Logotipo" : "Banner"} carregado com sucesso!`);
    } catch (err: any) {
      toast.error("Erro no upload: " + (err.message || "Erro desconhecido"));
    } finally {
      setUploading(false);
    }
  }, [currentWorkspace?.id]);

  const handleGenerateBanner = async () => {
    if (!form.store_name.trim()) { toast.error("Preencha o nome da loja primeiro"); return; }
    if (!currentWorkspace?.id) return;
    setIsGeneratingBanner(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: { mode: "generate-store-banner", storeName: form.store_name, description: form.store_description || undefined },
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error);
      const imageBase64 = data.data.imageBase64;
      if (!imageBase64) throw new Error("Imagem não gerada");
      const base64Match = imageBase64.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
      if (!base64Match) throw new Error("Formato de imagem inválido");
      const mimeType = base64Match[1];
      const base64Data = base64Match[2];
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      const ext = mimeType === "jpeg" ? "jpg" : mimeType;
      const filePath = `${currentWorkspace.id}/banner-ai-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("store-assets").upload(filePath, bytes, { contentType: `image/${mimeType}`, upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("store-assets").getPublicUrl(filePath);
      setForm(p => ({ ...p, banner_url: publicUrl }));
      toast.success("Banner gerado com IA!");
    } catch (err: any) {
      toast.error("Erro ao gerar banner: " + (err.message || "Erro desconhecido"));
    } finally {
      setIsGeneratingBanner(false);
    }
  };

  const handleSuggestColors = async () => {
    if (!form.store_name.trim()) { toast.error("Preencha o nome da loja primeiro"); return; }
    setIsSuggestingColors(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: { mode: "suggest-brand-colors", storeName: form.store_name, description: form.store_description || undefined },
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error);
      const { primaryColor, accentColor, rationale } = data.data;
      setForm(p => ({ ...p, primary_color: primaryColor, accent_color: accentColor }));
      toast.success(rationale || "Cores sugeridas com IA!");
    } catch (err: any) {
      toast.error("Erro ao sugerir cores: " + (err.message || "Erro desconhecido"));
    } finally {
      setIsSuggestingColors(false);
    }
  };

  const handleSave = () => {
    if (slugError) { toast.error(slugError); return; }
    const sellerError = validateSeller(seller);
    if (sellerError) { toast.error(sellerError); return; }
    upsert.mutate({ ...form, ...(sellerPayload(seller) as any), store_slug: form.store_slug.trim() || null, custom_domain: form.custom_domain.trim() || null });
  };

  const storeSlugOrId = form.store_slug.trim() || currentWorkspace?.id || "";
  const baseUrl = form.custom_domain.trim() ? `https://${form.custom_domain.trim()}` : "https://fastcrm.metodopare.ai";
  const storeUrl = storeSlugOrId ? `${baseUrl}/store/${storeSlugOrId}` : "";

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-6 flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <>
      <Helmet>
        <title>Configurações da Loja | FastCRM</title>
      </Helmet>
      <DashboardLayout>
        <div className="mx-auto w-full max-w-5xl px-4 pb-10 sm:px-6">
          <div className="sticky top-0 z-20 -mx-4 mb-6 border-b bg-background/95 px-4 py-4 backdrop-blur-sm supports-[backdrop-filter]:bg-background/75 sm:-mx-6 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  <Store className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <span className="truncate">Configurações da Loja</span>
                </h1>
                <p className="mt-0.5 text-sm text-muted-foreground">Personalizar a loja online do workspace</p>
              </div>
              <Button onClick={handleSave} disabled={upsert.isPending} className="gap-2 sm:shrink-0">
                {upsert.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Guardar
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            {storeUrl && (
              <StoreShareCard storeUrl={storeUrl} storeName={form.store_name || currentWorkspace?.name} />
            )}

            <Tabs defaultValue="general">
              <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <TabsList className="inline-flex w-max min-w-full justify-start gap-1">
                  <TabsTrigger value="general" className="shrink-0 gap-1.5 whitespace-nowrap"><Store className="h-4 w-4" /> Geral</TabsTrigger>
                  <TabsTrigger value="branding" className="shrink-0 gap-1.5 whitespace-nowrap"><Palette className="h-4 w-4" /> Branding</TabsTrigger>
                  <TabsTrigger value="notifications" className="shrink-0 gap-1.5 whitespace-nowrap"><Bell className="h-4 w-4" /> Notificações</TabsTrigger>
                  <TabsTrigger value="payments" className="shrink-0 gap-1.5 whitespace-nowrap"><CreditCard className="h-4 w-4" /> Pagamentos</TabsTrigger>
                  <TabsTrigger value="shipping" className="shrink-0 gap-1.5 whitespace-nowrap"><Truck className="h-4 w-4" /> Envio</TabsTrigger>
                  <TabsTrigger value="legal" className="shrink-0 gap-1.5 whitespace-nowrap"><Scale className="h-4 w-4" /> Condições e legal</TabsTrigger>
                  <TabsTrigger value="growth" className="shrink-0 gap-1.5 whitespace-nowrap"><TrendingUp className="h-4 w-4" /> Crescimento</TabsTrigger>
                  <TabsTrigger value="marketplace" className="shrink-0 gap-1.5 whitespace-nowrap"><ShoppingBag className="h-4 w-4" /> Marketplace</TabsTrigger>
                  <TabsTrigger value="product-page" className="shrink-0 gap-1.5 whitespace-nowrap"><FileText className="h-4 w-4" /> Ficha de Produto</TabsTrigger>
                  <TabsTrigger
                    value="catalog-filters"
                    className="shrink-0 gap-1.5 whitespace-nowrap"
                  >
                    <SlidersHorizontal className="h-4 w-4" /> Filtros
                  </TabsTrigger>
                </TabsList>
              </div>


            <TabsContent value="general" className="space-y-4 mt-4">
              <StoreIdentitySettings form={form} setForm={setForm} slugError={slugError} />
              <StoreSellerSettings form={seller} onChange={(k, v) => setSeller((prev) => ({ ...prev, [k]: v }))} />
              <StoreWhatsAppButtonSettings />
              <StoreBusinessPageSettings storeUrl={storeUrl} />
            </TabsContent>

            <TabsContent value="branding" className="space-y-4 mt-4">
              <StoreBrandingSettings
                form={form}
                setForm={setForm}
                handleFileUpload={handleFileUpload}
                handleGenerateBanner={handleGenerateBanner}
                handleSuggestColors={handleSuggestColors}
                isUploadingLogo={isUploadingLogo}
                isUploadingBanner={isUploadingBanner}
                isGeneratingBanner={isGeneratingBanner}
                isSuggestingColors={isSuggestingColors}
              />
                <StoreHomeTitleSettings
                  storeName={form.store_name}
                  description={form.store_description}
                />
                <StoreFaviconSettings storeName={form.store_name} />
              <StoreThemeSettingsCard />
            </TabsContent>

            <TabsContent value="notifications" className="space-y-4 mt-4">
              <StoreNotificationSettings form={form} setForm={setForm} />
            </TabsContent>

            <TabsContent value="payments" className="mt-4">
              <StorePaymentSettings />
            </TabsContent>

            <TabsContent value="shipping" className="mt-4">
              <ShippingMethodsManager />
            </TabsContent>

            <TabsContent value="legal" className="mt-4">
              <StoreLegalSettings workspaceId={currentWorkspace?.id} seller={seller} hasAssembly={hasAssembly} />
            </TabsContent>

            <TabsContent value="growth" className="mt-4 space-y-4">
                <StoreCommunitySettings />
                <StoreMetaPixelSettings />
              <StoreGrowthSettings />
            </TabsContent>

            <TabsContent value="marketplace" className="mt-4">
              <StoreC2CSettings />
            </TabsContent>

            <TabsContent value="product-page" className="mt-4">
              <StoreProductPageSettings />
            </TabsContent>

              <TabsContent value="catalog-filters" className="mt-4">
                <StoreCatalogFilterSettings />
              </TabsContent>
            </Tabs>
          </div>
        </div>

      </DashboardLayout>
    </>
  );
}
