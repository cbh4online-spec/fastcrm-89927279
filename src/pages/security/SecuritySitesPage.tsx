import { normalizeSearchTerm } from "@/lib/search/normalize";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useTranslation } from "react-i18next";
import { useSecuritySites } from "@/hooks/security/useSecuritySites";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@/lib/router-compat";
import { Building2, Plus, MapPin, Search } from "lucide-react";
import { useState } from "react";
import { SecuritySiteDialog } from "@/components/security/SecuritySiteDialog";
import { SecurityQRBatchPrint } from "@/components/security/SecurityQRCode";
import { SecuritySitesMap } from "@/components/security/SecuritySitesMap";

export default function SecuritySitesPage() {
  const { t } = useTranslation("security");
  const { sites, isLoading } = useSecuritySites();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = sites.filter((s: any) =>
    [s.site_name, s.locality, s.district, s.address_line_1]
      .filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(search))
  );

  // KPIs
  const districts = [...new Set(sites.map((s: any) => s.district).filter(Boolean))];
  const types = [...new Set(sites.map((s: any) => s.establishment_type).filter(Boolean))];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="h-7 w-7 text-primary" />
            <h1 className="text-2xl font-bold">{t("sites")}</h1>
          </div>
          <div className="flex gap-2">
            <SecurityQRBatchPrint
              entityType="site"
              items={filtered.map((s: any) => ({
                id: s.id,
                label: s.site_name,
                sublabel: [s.locality, s.district].filter(Boolean).join(", "),
              }))}
            />
            <Button onClick={() => setDialogOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" /> {t("addNew")}
            </Button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{sites.length}</p>
              <p className="text-xs text-muted-foreground">Total Locais</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{districts.length}</p>
              <p className="text-xs text-muted-foreground">Distritos</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{types.length}</p>
              <p className="text-xs text-muted-foreground">Tipos</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">{sites.filter((s: any) => s.onsite_responsible_name).length}</p>
              <p className="text-xs text-muted-foreground">Com Responsável</p>
            </CardContent>
          </Card>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder={t("search")} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        {/* Map */}
        <SecuritySitesMap sites={filtered} />

        {isLoading ? (
          <div className="grid gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground/40" />
              <p className="text-muted-foreground">Nenhum local de instalação registado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {filtered.map((site: any) => (
              <Card
                key={site.id}
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => navigate(`/dashboard/security/sites/${site.id}`)}
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{site.site_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {[site.address_line_1, site.locality, site.district].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {site.establishment_type && <Badge variant="outline">{site.establishment_type}</Badge>}
                    {site.postal_code && <span className="text-xs text-muted-foreground">{site.postal_code}</span>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      <SecuritySiteDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </DashboardLayout>
  );
}
