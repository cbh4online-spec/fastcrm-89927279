import { useState, useRef } from "react";
import { useNavigate } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { getTrendingScore } from "@/hooks/useMarketplaceAnalytics";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "@/components/c2c/ListingCard";
import { ListingFilters } from "@/components/c2c/ListingFilters";
import { MarketplaceSearchOverlay } from "@/components/c2c/MarketplaceSearchOverlay";
import { useC2CListings, useC2CCategories, useC2CFavorites, useToggleC2CFavorite, type C2CListingFilters } from "@/hooks/useC2CListings";
import { useUnreadCount } from "@/hooks/useC2CNotifications";
import { useC2CRealtimeNotifications } from "@/hooks/useC2CRealtimeNotifications";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  Plus, Store, ArrowLeft, MessageCircle, User, Heart, ChevronRight, ChevronLeft,
  ShieldCheck, Truck, Award, Search, Sparkles, TrendingUp, Clock, Bell, Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

function CategoryCarousel({ categories, onSelect, selected }: {
  categories: { id: string; name: string; icon: string | null; image_url?: string | null | undefined; slug: string }[];
  onSelect: (id: string | undefined) => void;
  selected?: string | undefined;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  if (categories.length === 0) return null;

  const categoryButton = (cat: typeof categories[0]) => (
    <button
      key={cat.id}
      onClick={() => onSelect(selected === cat.id ? undefined : cat.id)}
      className={cn(
        "flex flex-col items-center gap-2 px-3 py-3 rounded-xl border transition-all hover:shadow-md min-w-0",
        selected === cat.id
          ? "bg-primary/10 border-primary shadow-xs"
          : "bg-card border-border hover:border-primary/30"
      )}
    >
      {cat.image_url ? (
        <img src={cat.image_url} alt={cat.name} className="w-10 h-10 object-contain rounded-lg" />
      ) : (
        <span className="text-xl">{cat.icon || "📦"}</span>
      )}
      <span className="text-[11px] font-medium text-center leading-tight line-clamp-2">{cat.name}</span>
    </button>
  );

  return (
    <>
      {/* Desktop: grid 2 rows */}
      <div className="hidden md:grid grid-rows-2 grid-flow-col auto-cols-fr gap-2 py-2">
        {categories.map(categoryButton)}
      </div>

      {/* Mobile: horizontal scroll with fade indicators */}
      <div className="relative md:hidden">
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
        <div ref={scrollRef} className="flex gap-3 overflow-x-auto scrollbar-hide snap-x py-2 px-4">
          {categories.map((cat) => (
            <div key={cat.id} className="shrink-0 snap-start w-[90px]">
              {categoryButton(cat)}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function SectionCarousel({ title, icon, listings, favoriteIds, onToggleFavorite, onNavigate, seeMoreHref, seeMoreLabel }: {
  title: string;
  icon: React.ReactNode;
  listings: any[];
  favoriteIds: string[];
  onToggleFavorite: any;
  onNavigate: (id: string) => void;
  seeMoreHref?: (() => void) | undefined;
  seeMoreLabel?: string | undefined;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  if (listings.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          {icon}
          {title}
        </h2>
        {seeMoreHref && (
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={seeMoreHref}>
            {seeMoreLabel || "ver mais"} <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-card shadow-md border hidden md:flex"
          onClick={() => scroll("left")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div ref={scrollRef} className="flex gap-4 overflow-x-auto scrollbar-hide snap-x pb-2">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              variant="carousel"
              isFavorite={favoriteIds.includes(listing.id)}
              onToggleFavorite={() => onToggleFavorite.mutate(listing.id)}
              onClick={() => onNavigate(listing.id)}
            />
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-card shadow-md border hidden md:flex"
          onClick={() => scroll("right")}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}

export default function C2CMarketplace() {
  const { t } = useTranslation('marketplace');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;

  const [filters, setFilters] = useState<C2CListingFilters>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const { data: listings = [], isLoading } = useC2CListings(workspaceId, filters);
  const { data: categories = [] } = useC2CCategories(workspaceId);
  const { data: favoriteIds = [] } = useC2CFavorites(workspaceId);
  const toggleFavorite = useToggleC2CFavorite(workspaceId);
  const { data: unreadCount = 0 } = useUnreadCount(workspaceId);
  useC2CRealtimeNotifications(workspaceId);

  const featuredListings = listings.filter((l) => l.is_featured);
  const recentListings = [...listings].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 12);
  const trendingListings = [...listings].sort((a, b) => getTrendingScore(b) - getTrendingScore(a)).slice(0, 12);
  const mostViewedListings = [...listings].sort((a, b) => (b.views_count || 0) - (a.views_count || 0)).slice(0, 12);

  const listingsByCategory = categories.reduce<Record<string, typeof listings>>((acc, cat) => {
    acc[cat.id] = listings.filter((l) => l.category_id === cat.id).slice(0, 10);
    return acc;
  }, {});

  const hasActiveFilters = filters.search || filters.category || filters.condition || filters.minPrice || filters.maxPrice || filters.deliveryMode;

  return (
    <div className="min-h-screen bg-background">
      {/* Promo Banner */}
      <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
        <div className="container mx-auto px-4 py-2 flex items-center justify-center gap-2 text-sm">
          <Sparkles className="h-4 w-4" />
          <span>{t('promoBanner')}</span>
          <Badge variant="secondary" className="bg-white/20 text-primary-foreground hover:bg-white/30 text-[10px]">
            {t('conditionNew')}
          </Badge>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b shadow-xs">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>

            <div className="flex items-center gap-2 shrink-0">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Store className="w-5 h-5 text-primary" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold leading-tight">{t('title')}</h1>
              </div>
            </div>

            <div className="flex-1 max-w-xl mx-auto">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full h-10 pl-10 pr-4 rounded-full border bg-muted/30 text-sm text-left text-muted-foreground hover:bg-muted/50 focus:outline-hidden focus:ring-2 focus:ring-primary/30 transition-colors relative"
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                {filters.search || t('searchPlaceholder')}
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {user && (
                <>
                  <Button variant="ghost" size="icon" className="relative" onClick={() => navigate("/dashboard/c2c/favorites")}>
                    <Heart className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/c2c/messages")}>
                    <MessageCircle className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="relative" onClick={() => navigate("/dashboard/c2c/notifications")}>
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/c2c/my-listings")}>
                    <User className="h-5 w-5" />
                  </Button>
                  <Button size="sm" className="gap-1 rounded-full hidden sm:flex" onClick={() => navigate("/dashboard/c2c/create")}>
                    <Plus className="h-4 w-4" />
                    {t('sell')}
                  </Button>
                  <Button size="icon" className="sm:hidden rounded-full" onClick={() => navigate("/dashboard/c2c/create")}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-8">
        {!hasActiveFilters && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <CategoryCarousel
              categories={categories}
              onSelect={(id) => setFilters((f) => ({ ...f, category: id }))}
              selected={filters.category}
            />
          </motion.div>
        )}

        {hasActiveFilters ? (
          <div className="space-y-6">
            <ListingFilters filters={filters} onFiltersChange={setFilters} categories={categories} />

            {isLoading ? (
              <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
                ))}
              </div>
            ) : listings.length > 0 ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {listings.length} {listings.length !== 1 ? t('resultsPlural') : t('results')}
                </p>
                <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {listings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      isFavorite={favoriteIds.includes(listing.id)}
                      onToggleFavorite={() => toggleFavorite.mutate(listing.id)}
                      onClick={() => navigate(`/dashboard/c2c/${listing.id}`)}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-16">
                <Search className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-2">{t('noResults')}</h3>
                <p className="text-muted-foreground mb-4">{t('adjustFilters')}</p>
                <Button variant="outline" onClick={() => setFilters({})}>
                  {t('clearFilters')}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-10">
            {featuredListings.length > 0 && (
              <SectionCarousel
                title={t('featured')}
                icon={<Sparkles className="h-5 w-5 text-primary" />}
                listings={featuredListings}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
                onNavigate={(id) => navigate(`/dashboard/c2c/${id}`)}
                seeMoreLabel={t('seeMore')}
              />
            )}

            {trendingListings.length > 0 && (
              <SectionCarousel
                title={t('trending', 'Em Alta')}
                icon={<TrendingUp className="h-5 w-5 text-primary" />}
                listings={trendingListings}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
                onNavigate={(id) => navigate(`/dashboard/c2c/${id}`)}
                seeMoreLabel={t('seeMore')}
              />
            )}

            {mostViewedListings.length > 0 && mostViewedListings[0]!.views_count > 0 && (
              <SectionCarousel
                title={t('mostViewed', 'Mais Vistos')}
                icon={<Eye className="h-5 w-5 text-primary" />}
                listings={mostViewedListings}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
                onNavigate={(id) => navigate(`/dashboard/c2c/${id}`)}
                seeMoreLabel={t('seeMore')}
              />
            )}

            {recentListings.length > 0 && (
              <SectionCarousel
                title={t('mostRecent')}
                icon={<Clock className="h-5 w-5 text-primary" />}
                listings={recentListings}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
                onNavigate={(id) => navigate(`/dashboard/c2c/${id}`)}
                seeMoreLabel={t('seeMore')}
              />
            )}

            {/* Full catalog grid */}
            {listings.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Store className="h-5 w-5 text-primary" />
                  {t('allListings', 'Todos os anúncios')}
                  <Badge variant="secondary" className="text-xs">{listings.length}</Badge>
                </h2>
                <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {listings.slice(0, visibleCount).map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      isFavorite={favoriteIds.includes(listing.id)}
                      onToggleFavorite={() => toggleFavorite.mutate(listing.id)}
                      onClick={() => navigate(`/dashboard/c2c/${listing.id}`)}
                    />
                  ))}
                </div>
                {visibleCount < listings.length && (
                  <div className="text-center pt-4">
                    <Button variant="outline" size="lg" className="rounded-full gap-2" onClick={() => setVisibleCount((c) => c + 20)}>
                      {t('loadMore', 'Carregar mais')} ({listings.length - visibleCount} {t('remaining', 'restantes')})
                    </Button>
                  </div>
                )}
              </section>
            )}

            {listings.length === 0 && !isLoading && (
              <div className="text-center py-20">
                <Store className="w-16 h-16 mx-auto text-muted-foreground/20 mb-6" />
                <h3 className="text-xl font-semibold mb-2">{t('emptyMarketplace')}</h3>
                <p className="text-muted-foreground mb-6">{t('beFirstToPublish')}</p>
                {user && (
                  <Button size="lg" className="gap-2 rounded-full" onClick={() => navigate("/dashboard/c2c/create")}>
                    <Plus className="h-5 w-5" />
                    {t('createListing')}
                  </Button>
                )}
              </div>
            )}

            {isLoading && (
              <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Trust section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 border-t">
          <div className="flex flex-col items-center text-center gap-2 p-4">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium">{t('trustSafePurchase')}</span>
            <span className="text-[11px] text-muted-foreground">{t('trustSafePurchaseDesc')}</span>
          </div>
          <div className="flex flex-col items-center text-center gap-2 p-4">
            <Truck className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium">{t('trustNationalShipping')}</span>
            <span className="text-[11px] text-muted-foreground">{t('trustNationalShippingDesc')}</span>
          </div>
          <div className="flex flex-col items-center text-center gap-2 p-4">
            <Award className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium">{t('trustVerifiedSellers')}</span>
            <span className="text-[11px] text-muted-foreground">{t('trustVerifiedSellersDesc')}</span>
          </div>
          <div className="flex flex-col items-center text-center gap-2 p-4">
            <MessageCircle className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium">{t('trustDirectChat')}</span>
            <span className="text-[11px] text-muted-foreground">{t('trustDirectChatDesc')}</span>
          </div>
        </div>
      </main>

      {/* Mobile FAB */}
      {user && (
        <div className="fixed bottom-6 right-6 sm:hidden z-50">
          <Button
            size="lg"
            className="rounded-full shadow-2xl h-14 w-14 p-0"
            onClick={() => navigate("/dashboard/c2c/create")}
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      )}

      <MarketplaceSearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSearch={(q) => setFilters((f) => ({ ...f, search: q }))}
        initialQuery={filters.search || ""}
        workspaceId={workspaceId}
      />
    </div>
  );
}
