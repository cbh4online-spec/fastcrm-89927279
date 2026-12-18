import { normalizeSearchTerm } from "@/lib/search/normalize";
import { useState, useMemo } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ModuleCard } from "@/components/marketplace/ModuleCard";
import { CategoryFilter } from "@/components/marketplace/CategoryFilter";
import { ModuleDetailSheet } from "@/components/marketplace/ModuleDetailSheet";
import { FeaturedModules } from "@/components/marketplace/FeaturedModules";
import { ExtensionPackCard } from "@/components/marketplace/ExtensionPackCard";
import { MarketplaceModule, ModuleCategory } from "@/types/marketplace";
import { EXTENSION_PACKS } from "@/config/extensionPacks";
import { Search, Store, Package, Sparkles, ArrowLeft, Check, Boxes, Puzzle, Loader2 } from "lucide-react";
import { useWorkspaceModules } from "@/hooks/useWorkspaceModules";
import { useExtensionManifests } from "@/hooks/useExtensionManifests";
import { useMarketplaceModules } from "@/hooks/useMarketplaceModules";
import type { ExtensionManifest } from "@/types/extensionManifest";

export default function Marketplace() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory | "all">("all");
  const [selectedModule, setSelectedModule] = useState<MarketplaceModule | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "extensions" | "packs" | "installed">("all");
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);

  const { installedModuleIds, installModule, uninstallModule, isLoading: isLoadingModules } = useWorkspaceModules();
  const { modulesWithManifest } = useExtensionManifests();
  const { data: allModules = [], isLoading: isLoadingMarketplace } = useMarketplaceModules();

  // Build manifest lookup
  const manifestMap = useMemo(() => {
    const map: Record<string, ExtensionManifest> = {};
    modulesWithManifest.forEach((m) => { map[m.slug] = m.manifest; });
    return map;
  }, [modulesWithManifest]);

  // Modules that have manifests (are official extensions)
  const extensionSlugs = useMemo(() => {
    return allModules
      .filter((m) => {
        return manifestMap[m.id] || ["proposals", "invoices", "b2b-portal"].includes(m.id);
      })
      .map((m) => m.id);
  }, [allModules, manifestMap]);

  const filteredModules = useMemo(() => {
    let modules = allModules;

    if (activeTab === "installed") {
      modules = modules.filter(m => installedModuleIds.includes(m.id));
    } else if (activeTab === "extensions") {
      modules = modules.filter(m => extensionSlugs.includes(m.id));
    }

    if (selectedCategory !== "all") {
      modules = modules.filter(m => m.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      modules = modules.filter(m =>
        m.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
        m.tagline.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
        m.description.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query))
      );
    }

    return modules;
  }, [allModules, searchQuery, selectedCategory, activeTab, installedModuleIds, extensionSlugs]);

  const featuredModules = useMemo(() => {
    return allModules.filter(m => m.is_featured);
  }, [allModules]);

  // Base modules for the active tab (before category/search filter)
  const tabModules = useMemo(() => {
    if (activeTab === "installed") {
      return allModules.filter(m => installedModuleIds.includes(m.id));
    } else if (activeTab === "extensions") {
      return allModules.filter(m => extensionSlugs.includes(m.id));
    }
    return allModules;
  }, [allModules, activeTab, installedModuleIds, extensionSlugs]);

  const moduleCounts = useMemo(() => {
    const counts: Record<ModuleCategory | "all", number> = {
      all: tabModules.length,
      prospecting: 0, real_estate: 0, customer_service: 0, sales: 0,
      marketing: 0, finance: 0, analytics: 0, communication: 0,
      automation: 0, ai: 0, integrations: 0, education: 0, operations: 0,
      strategy: 0, intelligence: 0,
    };
    tabModules.forEach(m => { counts[m.category]++; });
    return counts;
  }, [tabModules]);

  const handleToggle = async (module: MarketplaceModule) => {
    setTogglingSlug(module.id);
    try {
      if (installedModuleIds.includes(module.id)) {
        await uninstallModule(module.id);
      } else {
        await installModule(module.id);
      }
    } finally {
      setTogglingSlug(null);
    }
  };

  if (isLoadingMarketplace) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">A carregar marketplace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-gradient-to-r from-primary/5 via-primary/3 to-background">
        <div className="container mx-auto px-4 py-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dashboard")}
            className="mb-4 -ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Voltar ao Dashboard
          </Button>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-primary/10">
              <Store className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Marketplace de Extensões</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Expanda as capacidades do seu CRM com extensões oficiais.
            Cada extensão adiciona objects, automações e intelligence — sem complexidade.
          </p>

          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Package className="w-3.5 h-3.5" />
              <span>{allModules.length} módulos</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>{installedModuleIds.length} ativos</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{allModules.filter(m => m.is_new).length} novos</span>
            </div>
          </div>

          <div className="relative mt-6 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Pesquisar módulos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="mb-6">
          <TabsList>
            <TabsTrigger value="all" className="gap-2">
              <Sparkles className="w-4 h-4" />
              Descobrir
            </TabsTrigger>
            <TabsTrigger value="extensions" className="gap-2">
              <Puzzle className="w-4 h-4" />
              Extensões
            </TabsTrigger>
            <TabsTrigger value="packs" className="gap-2">
              <Boxes className="w-4 h-4" />
              Packs
            </TabsTrigger>
            <TabsTrigger value="installed" className="gap-2">
              <Package className="w-4 h-4" />
              Ativos ({installedModuleIds.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {(activeTab === "all" || activeTab === "extensions") && (
          <>
            {activeTab === "all" && !searchQuery && selectedCategory === "all" && (
              <FeaturedModules modules={featuredModules} onViewDetails={setSelectedModule} />
            )}
            <CategoryFilter
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              moduleCounts={moduleCounts}
            />
          </>
        )}

        {activeTab === "packs" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Extension Packs</h2>
              <p className="text-sm text-muted-foreground">
                Pacotes temáticos que instalam vários módulos de uma vez.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {EXTENSION_PACKS.map((pack) => (
                <ExtensionPackCard key={pack.id} pack={pack} />
              ))}
            </div>
          </div>
        )}

        {activeTab !== "packs" && filteredModules.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredModules.map((module) => (
              <ModuleCard
                key={module.id}
                module={module}
                onViewDetails={setSelectedModule}
                isInstalled={installedModuleIds.includes(module.id)}
                manifest={manifestMap[module.id] || null}
                onToggle={handleToggle}
                isToggling={togglingSlug === module.id}
              />
            ))}
          </div>
        )}

        {activeTab !== "packs" && filteredModules.length === 0 && (
          <div className="text-center py-16">
            <Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum módulo encontrado</h3>
            <p className="text-muted-foreground">
              {activeTab === "installed"
                ? "Ainda não ativaste nenhuma extensão. Explora o marketplace!"
                : "Tenta ajustar os filtros ou a pesquisa."}
            </p>
            {activeTab === "installed" && (
              <Button variant="outline" className="mt-4" onClick={() => setActiveTab("all")}>
                Explorar módulos
              </Button>
            )}
          </div>
        )}
      </div>

      <ModuleDetailSheet
        module={selectedModule}
        open={!!selectedModule}
        onClose={() => setSelectedModule(null)}
        isInstalled={selectedModule ? installedModuleIds.includes(selectedModule.id) : false}
      />
    </div>
  );
}
