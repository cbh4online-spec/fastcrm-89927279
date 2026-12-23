import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { ChevronDown, ChevronRight, Info } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CategoriesTabContent } from "@/components/products/CategoriesTabContent";
import { useAdminStoreCategories } from "@/hooks/useAdminStoreCategories";
import { useProductCategoriesList } from "@/hooks/useProductCategories";
import { reviewLegacyStoreCategories, type LegacyCategoryStatus } from "@/lib/store/legacyStoreCategories";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATUS_LABEL: Record<LegacyCategoryStatus, string> = {
  existe: "Existe na gestão central",
  varias: "Várias com este nome: rever",
  nao_existe: "Não existe na gestão central",
};

/**
 * «Categorias da Loja» abre a gestão central (product_categories), a mesma da ficha do produto,
 * da loja pública e dos templates. A tabela antiga store_categories fica só para consulta durante
 * a transição: nada é copiado, fundido ou apagado a partir daqui.
 */
export default function StoreCategoriesPage() {
  const [showLegacy, setShowLegacy] = useState(false);
  const { data: legacy = [], isLoading: legacyLoading } = useAdminStoreCategories();
  const { data: central = [] } = useProductCategoriesList();
  const review = useMemo(() => reviewLegacyStoreCategories(legacy, central), [legacy, central]);
  const pending = review.filter((r) => r.status !== "existe").length;

  return (
    <DashboardLayout>
      <Helmet>
        <title>Categorias da Loja | FastCRM</title>
      </Helmet>
      <div className="space-y-6 p-4 md:p-6">
        <div>
          <h1 className="text-2xl font-bold">Categorias da Loja</h1>
          <p className="text-sm text-muted-foreground">
            Gestão central de categorias e subcategorias: as mesmas da ficha do produto, da loja online e dos templates.
          </p>
        </div>

        <CategoriesTabContent />

        {legacy.length > 0 && (
          <Collapsible open={showLegacy} onOpenChange={setShowLegacy}>
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Há {legacy.length} categorias na lista antiga da loja, que já não é usada pela loja online
                  {pending > 0 ? ` (${pending} por rever)` : ""}. Fica só para consulta durante a transição.
                </span>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    {showLegacy ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    {showLegacy ? "Esconder lista antiga" : "Ver lista antiga"}
                  </Button>
                </CollapsibleTrigger>
              </AlertDescription>
            </Alert>
            <CollapsibleContent>
              <div className="mt-3 rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome (lista antiga)</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Estado antigo</TableHead>
                      <TableHead>Gestão central</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {legacyLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">A carregar…</TableCell>
                      </TableRow>
                    ) : (
                      review.map(({ legacy: l, status }) => (
                        <TableRow key={l.id}>
                          <TableCell className="font-medium">{l.name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{l.slug}</TableCell>
                          <TableCell>{l.is_active ? "Ativa" : "Inativa"}</TableCell>
                          <TableCell>
                            <Badge variant={status === "existe" ? "secondary" : "outline"}>{STATUS_LABEL[status]}</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Para usar uma categoria que só existe aqui, crie-a acima na gestão central. Nada é copiado automaticamente.
              </p>
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>
    </DashboardLayout>
  );
}
