import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import {
  useProductEnrichmentSettings,
  useProductTrustedSources,
  type ProductTrustedSource,
} from "@/hooks/useProductTrustedSources";
import {
  normalizeTrustedDomain,
  TRUSTED_SOURCE_TYPE_LABELS,
  type TrustedSourceType,
} from "@/lib/products/trustedSources";

const TYPE_OPTIONS = Object.entries(TRUSTED_SOURCE_TYPE_LABELS) as [TrustedSourceType, string][];

export function TrustedSourcesTab() {
  const { data: sources, isLoading, isError, create, update, remove } = useProductTrustedSources();
  const settings = useProductEnrichmentSettings();

  const [domain, setDomain] = useState("");
  const [sourceType, setSourceType] = useState<TrustedSourceType>("authorized_distributor");
  const [brand, setBrand] = useState("");
  const [priority, setPriority] = useState("100");
  const [domainError, setDomainError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductTrustedSource | null>(null);

  const handleAdd = async () => {
    const normalized = normalizeTrustedDomain(domain);
    if (!normalized) {
      setDomainError("Indique um domínio válido, por exemplo visiotechsecurity.com.");
      return;
    }
    setDomainError(null);
    const parsedPriority = Math.min(1000, Math.max(1, parseInt(priority, 10) || 100));
    try {
      await create.mutateAsync({ domain: normalized, source_type: sourceType, brand: brand.trim() || null, priority: parsedPriority });
      setDomain("");
      setBrand("");
    } catch {
      // O erro já foi mostrado pela mutação.
    }
  };

  const trustedMode = settings.data?.trusted_mode ?? true;
  const activeCount = (sources ?? []).filter((s) => s.is_active).length;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-medium">
              <ShieldCheck className="h-4 w-4" />
              Modo fiável
            </div>
            <p className="text-sm text-muted-foreground">
              Só são propostos valores com fonte nos domínios de confiança. Sem fonte, o campo fica vazio.
            </p>
          </div>
          <Switch
            checked={trustedMode}
            disabled={settings.isLoading || settings.setTrustedMode.isPending}
            onCheckedChange={(checked) => settings.setTrustedMode.mutate(checked)}
            aria-label="Modo fiável"
          />
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <div>
          <h3 className="font-medium">Fontes de confiança</h3>
          <p className="text-sm text-muted-foreground">
            Sites de onde o FastCRM pode recolher dados de produtos: o distribuidor, o fabricante ou outro fornecedor.
            Deixe a marca em branco para a fonte valer para todos os produtos. A prioridade mais baixa é consultada primeiro.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-[2fr_1.2fr_1.2fr_0.7fr_auto] md:items-end">
          <div className="space-y-1">
            <Label htmlFor="trusted-domain">Domínio</Label>
            <Input
              id="trusted-domain"
              placeholder="visiotechsecurity.com"
              value={domain}
              onChange={(e) => { setDomain(e.target.value); setDomainError(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); }}
            />
          </div>
          <div className="space-y-1">
            <Label>Tipo</Label>
            <Select value={sourceType} onValueChange={(v) => setSourceType(v as TrustedSourceType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="trusted-brand">Marca (opcional)</Label>
            <Input id="trusted-brand" placeholder="Todas as marcas" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="trusted-priority">Prioridade</Label>
            <Input id="trusted-priority" type="number" min={1} max={1000} value={priority} onChange={(e) => setPriority(e.target.value)} />
          </div>
          <Button onClick={handleAdd} disabled={create.isPending} className="gap-2">
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Adicionar
          </Button>
        </div>
        {domainError && <p className="text-sm text-destructive">{domainError}</p>}

        {isLoading ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> A carregar fontes…
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertDescription>Não foi possível carregar as fontes de confiança. Atualize a página para tentar novamente.</AlertDescription>
          </Alert>
        ) : (sources ?? []).length === 0 ? (
          <Alert>
            <AlertDescription>
              Ainda não há fontes de confiança. Adicione pelo menos o site do distribuidor ou do fabricante para obter valores verificados.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {trustedMode && activeCount === 0 && (
              <Alert>
                <AlertDescription>Todas as fontes estão desativadas. Em modo fiável, nenhum campo será preenchido.</AlertDescription>
              </Alert>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domínio</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Marca</TableHead>
                  <TableHead className="w-24">Prioridade</TableHead>
                  <TableHead className="w-20">Ativa</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(sources ?? []).map((source) => (
                  <TableRow key={source.id}>
                    <TableCell className="font-medium">{source.domain}</TableCell>
                    <TableCell><Badge variant="secondary">{TRUSTED_SOURCE_TYPE_LABELS[source.source_type] ?? source.source_type}</Badge></TableCell>
                    <TableCell>{source.brand || <span className="text-muted-foreground">Todas as marcas</span>}</TableCell>
                    <TableCell className="tabular-nums">{source.priority}</TableCell>
                    <TableCell>
                      <Switch
                        checked={source.is_active}
                        onCheckedChange={(checked) => update.mutate({ id: source.id, is_active: checked })}
                        aria-label={`Fonte ${source.domain} ativa`}
                      />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(source)} aria-label={`Remover ${source.domain}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Card>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover fonte de confiança</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.domain} deixa de ser consultado. Os dados já recolhidos desta fonte mantêm-se nos produtos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (deleteTarget) remove.mutate(deleteTarget.id); setDeleteTarget(null); }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
