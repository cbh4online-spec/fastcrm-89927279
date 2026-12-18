import { sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateC2CListing, useC2CCategories } from "@/hooks/useC2CListings";
import { useAnalyzePhoto, useGenerateTitle, useGenerateDescription, useSuggestPrice, useSuggestCategory, useGenerateListingImage, useGenerate360, useSearchWebImages } from "@/hooks/useC2CListingAI";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { ArrowLeft, ImagePlus, X, Sparkles, TrendingUp, Loader2, Wand2, Zap, Camera, Video, RotateCw, Globe, Search, Package, Truck, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { safeRandomId } from "@/lib/browser/safeBrowser";
import { toast } from "sonner";

interface SkuProduct {
  name: string;
  short_description: string | null;
  base_price: number;
  images: string[] | null;
  sku: string | null;
  _source?: "catalog" | "web" | undefined;
}

function SkuLookup({
  workspaceId,
  onProductFound,
}: {
  workspaceId: string | undefined;
  onProductFound: (product: SkuProduct) => void;
}) {
  const [skuQuery, setSkuQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [results, setResults] = useState<SkuProduct[]>([]);
  const [notFound, setNotFound] = useState(false);

  const searchCatalog = async (trimmed: string): Promise<SkuProduct[]> => {
    const { data, error } = await (supabase
      .from("products")
      .select("name, short_description, base_price, images, sku")
      .eq("workspace_id", workspaceId!)
      .or(`sku.ilike.%${sanitizeIlikeTerm(trimmed)}%,name.ilike.%${sanitizeIlikeTerm(trimmed)}%`)
      .limit(5) as any);
    if (error) throw error;
    return (data || []).map((p: any) => ({ ...p, _source: "catalog" as const }));
  };

  const searchWeb = async (trimmed: string): Promise<SkuProduct[]> => {
    if (!workspaceId) return [];
    try {
      setSearchingWeb(true);
      const { data, error } = await supabase.functions.invoke("firecrawl-search", {
        body: {
          workspace_id: workspaceId,
          purpose: "general",
          module_slug: "marketplace-c2c",
          request_id: safeRandomId(),
          query: `${trimmed} product price specifications`,
          limit: 5,
          include_content: true,
        },
      });
      if (error || !data?.success) return [];

      const webResults: SkuProduct[] = (data.data || [])
        .filter((r: any) => r.title)
        .slice(0, 3)
        .map((r: any) => {
          // Try to extract price from description/content
          const text = (r.description || "") + " " + (r.markdown || "");
          const priceMatch = text.match(/(?:€|EUR)\s*([\d.,]+)|(\d+[.,]\d{2})\s*€/);
          const price = priceMatch
            ? parseFloat((priceMatch[1] || priceMatch[2])!.replace(",", "."))
            : 0;

          return {
            name: r.title || trimmed,
            short_description: r.description?.slice(0, 200) || null,
            base_price: price,
            images: null,
            sku: trimmed,
            _source: "web" as const,
          };
        });
      return webResults;
    } catch {
      return [];
    } finally {
      setSearchingWeb(false);
    }
  };

  const handleSearch = async () => {
    if (!skuQuery.trim() || !workspaceId) return;
    setSearching(true);
    setResults([]);
    setNotFound(false);
    try {
      const trimmed = skuQuery.trim();

      // 1. Search local catalog
      const catalogResults = await searchCatalog(trimmed);

      if (catalogResults.length > 0) {
        setResults(catalogResults);
      } else {
        // 2. If not found locally, search the web
        const webResults = await searchWeb(trimmed);
        if (webResults.length > 0) {
          setResults(webResults);
        } else {
          setNotFound(true);
        }
      }
    } catch (err) {
      console.error("SKU search error:", err);
      toast.error("Erro ao pesquisar produto");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="rounded-lg border p-4 space-y-3 bg-muted/30">
      <div className="flex items-center gap-2">
        <Package className="h-5 w-5 text-primary" />
        <div>
          <p className="font-medium text-sm">Importar por SKU / Pesquisa</p>
          <p className="text-xs text-muted-foreground">Pesquisa no catálogo interno e na internet</p>
        </div>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Introduzir SKU ou nome do produto..."
            value={skuQuery}
            onChange={(e) => setSkuQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9"
          />
        </div>
        <Button variant="outline" size="default" onClick={handleSearch} disabled={searching || searchingWeb || !skuQuery.trim()}>
          {(searching || searchingWeb) ? <Loader2 className="h-4 w-4 animate-spin" /> : "Pesquisar"}
        </Button>
      </div>

      {searchingWeb && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
          <Globe className="h-3.5 w-3.5" />
          <span>A pesquisar na internet...</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-background">
              {r.images?.[0] && (
                <img src={r.images[0]} alt="" className="w-12 h-12 rounded-xs object-cover" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium truncate">{r.name}</p>
                  <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                    r._source === "catalog"
                      ? "bg-primary/10 text-primary"
                      : "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                  }`}>
                    {r._source === "catalog" ? "Catálogo" : "Internet"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {r.sku && `SKU: ${r.sku} • `}
                  {r.base_price > 0
                    ? new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(r.base_price)
                    : "Preço não encontrado"}
                </p>
                {r.short_description && (
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{r.short_description}</p>
                )}
              </div>
              <Button size="sm" onClick={() => onProductFound(r)}>
                Usar
              </Button>
            </div>
          ))}
        </div>
      )}

      {notFound && (
        <p className="text-sm text-muted-foreground text-center py-2">Nenhum produto encontrado no catálogo nem na internet</p>
      )}
    </div>
  );
}

export default function C2CCreateListing() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { data: categories = [] } = useC2CCategories(workspaceId);
  const createListing = useCreateC2CListing(workspaceId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState("used");
  const [categoryId, setCategoryId] = useState("");
  const [location, setLocation] = useState("");
  const [stockQuantity, setStockQuantity] = useState("1");
  const [deliveryMode, setDeliveryMode] = useState("both");
  const [shippingCost, setShippingCost] = useState("");
  const [meetupLocation, setMeetupLocation] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [photos360, setPhotos360] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [autoAnalyzed, setAutoAnalyzed] = useState(false);
  const prevPhotosLen = useRef(0);

  // CPC State
  const [cpcEnabled, setCpcEnabled] = useState(false);
  const [cpcBid, setCpcBid] = useState("0.10");
  const [cpcDailyBudget, setCpcDailyBudget] = useState("5.00");

  // Price suggestion state
  const [priceSuggestion, setPriceSuggestion] = useState<{
    min_price: number;
    max_price: number;
    suggested_price: number;
    price_assessment: string;
    reasoning: string;
  } | null>(null);

  // AI hooks
  const analyzePhoto = useAnalyzePhoto();
  const generateTitle = useGenerateTitle();
  const generateDescription = useGenerateDescription();
  const suggestPrice = useSuggestPrice();
  const suggestCategory = useSuggestCategory();
  const generateImage = useGenerateListingImage();
  const generate360 = useGenerate360();
  const searchWebImages = useSearchWebImages();

  // Auto-trigger AI analysis when first photo is uploaded and title is empty
  useEffect(() => {
    if (photos.length > 0 && prevPhotosLen.current === 0 && !title && !autoAnalyzed && !analyzePhoto.isPending) {
      setAutoAnalyzed(true);
      handleAnalyzeWithAI();
    }
    prevPhotosLen.current = photos.length;
  }, [photos]);

  const isAnyAILoading = analyzePhoto.isPending || generateTitle.isPending || generateDescription.isPending || suggestPrice.isPending || suggestCategory.isPending || generateImage.isPending || generate360.isPending || searchWebImages.isPending;

  // Progress calculation
  const progress = useMemo(() => {
    let score = 0;
    if (photos.length > 0) score += 25;
    if (title.trim().length >= 10) score += 25;
    if (description.trim().length >= 30) score += 25;
    if (price && Number(price) > 0) score += 25;
    return score;
  }, [photos, title, description, price]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !workspaceId) return;
    setUploading(true);
    try {
      const newPhotos: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `${workspaceId}/c2c/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("c2c-photos").upload(path, file);
        if (uploadError) {
          const reader = new FileReader();
          const dataUrl = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          newPhotos.push(dataUrl);
        } else {
          const { data: urlData } = supabase.storage.from("c2c-photos").getPublicUrl(path);
          newPhotos.push(urlData.publicUrl);
        }
      }
      setPhotos((prev) => [...prev, ...newPhotos]);
    } catch {
      toast.error("Erro ao carregar fotos");
    } finally {
      setUploading(false);
    }
  };

  const handlePhoto360Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !workspaceId) return;
    setUploading(true);
    try {
      const newPhotos: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `${workspaceId}/c2c/360/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("c2c-photos").upload(path, file);
        if (uploadError) {
          const reader = new FileReader();
          const dataUrl = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          newPhotos.push(dataUrl);
        } else {
          const { data: urlData } = supabase.storage.from("c2c-photos").getPublicUrl(path);
          newPhotos.push(urlData.publicUrl);
        }
      }
      setPhotos360((prev) => [...prev, ...newPhotos]);
    } catch {
      toast.error("Erro ao carregar fotos 360°");
    } finally {
      setUploading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !workspaceId) return;
    setUploading(true);
    try {
      const newVideos: string[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 50 * 1024 * 1024) {
          toast.error("Vídeo demasiado grande (máx 50MB)");
          continue;
        }
        const ext = file.name.split(".").pop();
        const path = `${workspaceId}/c2c/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("c2c-videos").upload(path, file);
        if (uploadError) {
          toast.error("Erro ao carregar vídeo");
          continue;
        }
        const { data: urlData } = supabase.storage.from("c2c-videos").getPublicUrl(path);
        newVideos.push(urlData.publicUrl);
      }
      setVideos((prev) => [...prev, ...newVideos]);
    } catch {
      toast.error("Erro ao carregar vídeo");
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateAIImages = () => {
    if (!title.trim()) {
      toast.error("Introduz um título primeiro para gerar imagens.");
      return;
    }
    generateImage.mutate(
      { title, description, condition, count: 3 },
      {
        onSuccess: (images) => {
          setPhotos((prev) => [...prev, ...images]);
          toast.success(`${images.length} imagem(ns) gerada(s) com IA!`);
        },
      }
    );
  };

  const handleSearchWebImages = () => {
    if (!title.trim()) {
      toast.error("Introduz um título primeiro para pesquisar.");
      return;
    }
    searchWebImages.mutate(
      { title, description, condition },
      {
        onSuccess: (images) => {
          if (images.length === 0) {
            toast.info("Nenhuma imagem encontrada na internet para este produto.");
            return;
          }
          setPhotos((prev) => [...prev, ...images]);
          toast.success(`${images.length} imagem(ns) encontrada(s) na internet!`);
        },
      }
    );
  };

  const handleAnalyzeWithAI = async () => {
    const firstPhoto = photos[0];
    analyzePhoto.mutate(
      { image: firstPhoto, title: title || undefined, categories },
      {
        onSuccess: (data) => {
          if (data.title) setTitle(data.title);
          if (data.description) setDescription(data.description);
          if (data.suggested_price) setPrice(String(data.suggested_price));
          if (data.condition) setCondition(data.condition);
          if (data.category_id) setCategoryId(data.category_id);
          if (data.suggested_price_min && data.suggested_price_max) {
            setPriceSuggestion({
              min_price: data.suggested_price_min,
              max_price: data.suggested_price_max,
              suggested_price: data.suggested_price,
              price_assessment: "competitive",
              reasoning: "Baseado na análise IA do produto",
            });
          }
          toast.success("Anúncio preenchido com IA!");
        },
      }
    );
  };

  const handleGenerateTitle = () => {
    generateTitle.mutate(
      { title, description, condition },
      { onSuccess: (t) => { setTitle(t); toast.success("Título gerado!"); } }
    );
  };

  const handleGenerateDescription = () => {
    generateDescription.mutate(
      { title, description, condition, price: price ? Number(price) : undefined },
      { onSuccess: (d) => { setDescription(d); toast.success("Descrição gerada!"); } }
    );
  };

  const handleSuggestPrice = () => {
    suggestPrice.mutate(
      { title, description, condition, price: price ? Number(price) : undefined },
      { onSuccess: (data) => { setPriceSuggestion(data); setPrice(String(data.suggested_price)); toast.success("Preço sugerido!"); } }
    );
  };

  const handleSuggestCategory = () => {
    suggestCategory.mutate(
      { title, description, categories },
      { onSuccess: (catId) => { setCategoryId(catId); toast.success("Categoria sugerida!"); } }
    );
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !price) {
      toast.error("Preenche título, descrição e preço.");
      return;
    }
    const listingData: any = {
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      currency: "EUR",
      condition: condition as any,
      stock_quantity: Math.max(1, parseInt(stockQuantity) || 1),
      category_id: categoryId || null,
      photos,
      photos_360: photos360,
      videos,
      location: location || null,
      delivery_mode: deliveryMode,
      shipping_cost: deliveryMode !== "in_person" ? Number(shippingCost || 0) : 0,
      meetup_location: deliveryMode !== "shipping" ? (meetupLocation || location || null) : null,
      status: "active",
    };
    if (cpcEnabled) {
      listingData.cpc_bid = Number(cpcBid);
      listingData.cpc_daily_budget = Number(cpcDailyBudget);
      listingData.cpc_is_active = true;
    }
    await createListing.mutateAsync(listingData);
    navigate("/dashboard/c2c");
  };

  const priceAssessmentLabel = (assessment: string) => {
    switch (assessment) {
      case "below_market": return { text: "Abaixo do mercado", color: "text-green-600 bg-green-50 border-green-200" };
      case "competitive": return { text: "Competitivo", color: "text-blue-600 bg-blue-50 border-blue-200" };
      case "above_market": return { text: "Acima do mercado", color: "text-orange-600 bg-orange-50 border-orange-200" };
      default: return { text: "", color: "" };
    }
  };

  const estimatedClicks = cpcBid && cpcDailyBudget && Number(cpcBid) > 0
    ? Math.floor(Number(cpcDailyBudget) / Number(cpcBid))
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 -ml-2">
          <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>

        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold">Criar Anúncio</h1>
          <Button
            variant="default"
            size="sm"
            onClick={handleAnalyzeWithAI}
            disabled={isAnyAILoading || (!photos.length && !title)}
            className="gap-1.5"
          >
            {analyzePhoto.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            Assistente IA
          </Button>
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span>Completude do anúncio</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* SKU Lookup Section */}
        <SkuLookup
          workspaceId={workspaceId}
          onProductFound={(product) => {
            if (product.name) setTitle(product.name);
            if (product.short_description) setDescription(product.short_description);
            if (product.base_price) setPrice(String(product.base_price));
            if (product.images?.length) setPhotos(product.images);
            toast.success("Produto encontrado e campos preenchidos!");
          }}
        />

        <div className="space-y-5">
          {/* Media Section with Tabs */}
          <div>
            <Label className="mb-2 block">Media</Label>
            <Tabs defaultValue="photos" className="w-full">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="photos" className="gap-1.5">
                  <Camera className="h-3.5 w-3.5" />
                  Fotos {photos.length > 0 && `(${photos.length})`}
                </TabsTrigger>
                <TabsTrigger value="360" className="gap-1.5">
                  <RotateCw className="h-3.5 w-3.5" />
                  360° {photos360.length > 0 && `(${photos360.length})`}
                </TabsTrigger>
                <TabsTrigger value="video" className="gap-1.5">
                  <Video className="h-3.5 w-3.5" />
                  Vídeo {videos.length > 0 && `(${videos.length})`}
                </TabsTrigger>
              </TabsList>

              {/* Photos Tab */}
              <TabsContent value="photos" className="mt-3">
                <div className="flex flex-wrap gap-3">
                  {photos.map((photo, i) => (
                    <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border">
                      <img src={photo} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <label className="w-24 h-24 rounded-lg border-2 border-dashed flex items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors">
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                    <ImagePlus className="h-6 w-6 text-muted-foreground" />
                  </label>
                </div>

                {/* AI Banner after photo upload */}
                {analyzePhoto.isPending && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-primary">A analisar a tua foto com IA...</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 mt-3">
                  {photos.length > 0 && !analyzePhoto.isPending && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAnalyzeWithAI}
                      disabled={isAnyAILoading}
                      className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                    >
                      <Wand2 className="h-4 w-4" />
                      Preencher tudo com IA
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateAIImages}
                    disabled={generateImage.isPending || !title.trim()}
                    className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                  >
                    {generateImage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Gerar fotos com IA
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSearchWebImages}
                    disabled={searchWebImages.isPending || !title.trim()}
                    className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                  >
                    {searchWebImages.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                    Buscar na internet
                  </Button>
                </div>

                {generateImage.isPending && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-primary">A gerar imagens com IA (pode demorar ~30s)...</span>
                  </div>
                )}

                {searchWebImages.isPending && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-primary">A pesquisar imagens na internet...</span>
                  </div>
                )}
              </TabsContent>

              {/* 360° Tab */}
              <TabsContent value="360" className="mt-3">
                <p className="text-xs text-muted-foreground mb-3">
                  Gera automaticamente vistas 360° a partir de uma foto ou carrega manualmente.
                </p>

                {/* AI Generate 360 button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const refImage = photos[0];
                    if (!refImage) {
                      toast.error("Carrega pelo menos uma foto primeiro.");
                      return;
                    }
                    generate360.mutate(
                      { image: refImage, title, description },
                      {
                        onSuccess: (images) => {
                          setPhotos360(images);
                          toast.success(`${images.length} vistas 360° geradas com IA!`);
                        },
                      }
                    );
                  }}
                  disabled={generate360.isPending || !photos.length}
                  className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5 mb-3"
                >
                  {generate360.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Gerar 360° com IA
                </Button>

                {generate360.isPending && (
                  <div className="mb-3 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-primary">A gerar 8 vistas 360° com IA (pode demorar ~60s)...</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  {photos360.map((photo, i) => (
                    <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border">
                      <img src={photo} alt="" className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 left-0 right-0 bg-background/80 text-center">
                        <span className="text-[10px] font-medium">360°</span>
                      </div>
                      <button
                        onClick={() => setPhotos360(photos360.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <label className="w-24 h-24 rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors gap-1">
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhoto360Upload} disabled={uploading} />
                    <RotateCw className="h-5 w-5 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">Manual</span>
                  </label>
                </div>
              </TabsContent>

              {/* Video Tab */}
              <TabsContent value="video" className="mt-3">
                <p className="text-xs text-muted-foreground mb-3">
                  Adiciona um vídeo curto do produto (máx 50MB).
                </p>
                <div className="flex flex-wrap gap-3">
                  {videos.map((video, i) => (
                    <div key={i} className="relative w-40 h-24 rounded-lg overflow-hidden border bg-muted">
                      <video src={video} className="w-full h-full object-cover" muted />
                      <button
                        onClick={() => setVideos(videos.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="absolute bottom-1 left-1 bg-background/80 rounded-xs px-1.5 py-0.5">
                        <span className="text-[10px] font-medium">Vídeo</span>
                      </div>
                    </div>
                  ))}
                  <label className="w-40 h-24 rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors gap-1">
                    <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} disabled={uploading} />
                    <Video className="h-5 w-5 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">Adicionar vídeo</span>
                  </label>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Title */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label htmlFor="title">Título *</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGenerateTitle}
                disabled={generateTitle.isPending || (!title && !description)}
                className="h-7 px-2 gap-1 text-xs"
              >
                {generateTitle.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                Gerar com IA
              </Button>
            </div>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: iPhone 14 Pro Max 256GB" />
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label htmlFor="description">Descrição *</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGenerateDescription}
                disabled={generateDescription.isPending || !title}
                className="h-7 px-2 gap-1 text-xs"
              >
                {generateDescription.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                Gerar com IA
              </Button>
            </div>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreve o produto em detalhe..." rows={5} />
          </div>

          {/* Price + Condition */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="price">Preço (€) *</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSuggestPrice}
                  disabled={suggestPrice.isPending || !title}
                  className="h-7 px-2 gap-1 text-xs"
                >
                  {suggestPrice.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <TrendingUp className="h-3 w-3" />}
                  Sugerir
                </Button>
              </div>
              <Input id="price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" />
              {priceSuggestion && (
                <div className="mt-2 space-y-1">
                  <span className={`inline-block text-xs px-2 py-0.5 rounded-full border ${priceAssessmentLabel(priceSuggestion.price_assessment).color}`}>
                    {priceAssessmentLabel(priceSuggestion.price_assessment).text}
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Mercado: {priceSuggestion.min_price}€ - {priceSuggestion.max_price}€ • Sugerido: {priceSuggestion.suggested_price}€
                  </p>
                  <p className="text-xs text-muted-foreground">{priceSuggestion.reasoning}</p>
                </div>
              )}
            </div>
            <div>
              <Label className="mb-1 block">Condição</Label>
              <Select value={condition} onValueChange={setCondition}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">Novo</SelectItem>
                  <SelectItem value="like_new">Como novo</SelectItem>
                  <SelectItem value="used">Usado</SelectItem>
                  <SelectItem value="for_parts">Para peças</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Stock Quantity */}
          <div>
            <Label htmlFor="stockQuantity">Quantidade em stock</Label>
            <Input
              id="stockQuantity"
              type="number"
              min="1"
              step="1"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              placeholder="1"
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">Número de unidades disponíveis para venda</p>
          </div>

          {/* Category + Location */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Categoria</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSuggestCategory}
                  disabled={suggestCategory.isPending || !title}
                  className="h-7 px-2 gap-1 text-xs"
                >
                  {suggestCategory.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Auto
                </Button>
              </div>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="location" className="mb-1 block">Localização</Label>
              <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex: Lisboa" />
            </div>
          </div>

          {/* Delivery / Shipping Section */}
          <div className="rounded-lg border p-4 space-y-4 bg-muted/30">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-sm">Método de Entrega</p>
                <p className="text-xs text-muted-foreground">Define como o comprador recebe o produto</p>
              </div>
            </div>
            <div className="flex gap-2">
              {[
                { value: "shipping", label: "Envio", icon: <Package className="h-3.5 w-3.5" /> },
                { value: "in_person", label: "Em mão", icon: <MapPin className="h-3.5 w-3.5" /> },
                { value: "both", label: "Ambos", icon: <Truck className="h-3.5 w-3.5" /> },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDeliveryMode(opt.value)}
                  className={`flex-1 text-xs py-2.5 px-3 rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${
                    deliveryMode === opt.value
                      ? "bg-primary/10 border-primary text-primary font-medium"
                      : "border-border hover:border-muted-foreground/30"
                  }`}
                >
                  {opt.icon} {opt.label}
                </button>
              ))}
            </div>
            {deliveryMode !== "in_person" && (
              <div>
                <Label htmlFor="shipping-cost" className="text-xs">Portes de envio (€)</Label>
                <Input
                  id="shipping-cost"
                  type="number"
                  min="0"
                  step="0.50"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(e.target.value)}
                  placeholder="0.00 (grátis)"
                  className="mt-1"
                />
                {(!shippingCost || Number(shippingCost) === 0) && (
                  <p className="text-xs text-green-600 mt-1">✓ Envio gratuito</p>
                )}
              </div>
            )}
            {deliveryMode !== "shipping" && (
              <div>
                <Label htmlFor="meetup-location" className="text-xs">Local de entrega em mão</Label>
                <Input
                  id="meetup-location"
                  value={meetupLocation}
                  onChange={(e) => setMeetupLocation(e.target.value)}
                  placeholder="Ex: Centro Comercial Colombo, Lisboa"
                  className="mt-1"
                />
              </div>
            )}
          </div>

          {/* CPC Boost Section */}
          <div className="rounded-lg border p-4 space-y-4 bg-muted/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium text-sm">Impulsionar Anúncio</p>
                  <p className="text-xs text-muted-foreground">Sistema de leilão CPC – paga por clique</p>
                </div>
              </div>
              <Switch checked={cpcEnabled} onCheckedChange={setCpcEnabled} />
            </div>

            {cpcEnabled && (
              <div className="space-y-3 pt-2 border-t">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="cpc-bid" className="text-xs">Lance por clique (€)</Label>
                    <Input
                      id="cpc-bid"
                      type="number"
                      min="0.05"
                      step="0.01"
                      value={cpcBid}
                      onChange={(e) => setCpcBid(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cpc-budget" className="text-xs">Orçamento diário (€)</Label>
                    <Input
                      id="cpc-budget"
                      type="number"
                      min="1"
                      step="0.50"
                      value={cpcDailyBudget}
                      onChange={(e) => setCpcDailyBudget(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
                {estimatedClicks > 0 && (
                  <p className="text-xs text-muted-foreground bg-primary/5 rounded-md p-2">
                    💡 Com {cpcBid}€/clique e {cpcDailyBudget}€/dia, estima-se ~<strong>{estimatedClicks} cliques/dia</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          <Button className="w-full" size="lg" onClick={handleSubmit} disabled={createListing.isPending}>
            {createListing.isPending ? "A publicar..." : "Publicar Anúncio"}
          </Button>
        </div>
      </div>
    </div>
  );
}
