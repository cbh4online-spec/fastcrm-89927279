import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSaveStorePolicies, useStorePolicies } from "@/hooks/useStorePolicies";
import {
  EMPTY_STORE_POLICIES,
  MAX_LEGAL_PAGE_TEXT,
  MAX_POLICY_SHORT,
  MAX_POLICY_TEXT,
  stampLegalPages,
  storeLegalChecklist,
  type SellerFacts,
  type StorePolicies,
} from "@/lib/store/storePolicies";

/** Dia de hoje em Lisboa (AAAA-MM-DD). */
const lisbonToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(
    new Date(),
  );

interface Props {
  workspaceId: string | undefined;
  /** Dados do vendedor como estão no formulário «Geral». */
  seller: SellerFacts;
  /** A loja tem um serviço de montagem configurado em Envio. */
  hasAssembly?: boolean | undefined;
}

/**
 * Condições e informação legal desta loja (devoluções, garantia comercial, entrega, montagem,
 * contacto e entidade RAL). Campos vazios aparecem na loja como «por indicar»; nada é sugerido.
 */
export function StoreLegalSettings({ workspaceId, seller, hasAssembly }: Props) {
  const { data, isLoading } = useStorePolicies(workspaceId);
  const save = useSaveStorePolicies(workspaceId);
  const [form, setForm] = useState<StorePolicies>(EMPTY_STORE_POLICIES);
  useEffect(() => {
    if (data) setForm(data.policies);
  }, [data]);

  const set = <K extends keyof StorePolicies>(
    k: K,
    patch: Partial<StorePolicies[K]>,
  ) => setForm((f) => ({ ...f, [k]: { ...f[k], ...patch } }));
  const val = (v: string | null) => v ?? "";
  const checklist = storeLegalChecklist(seller, form, { hasAssembly });
  const missing = checklist.filter((i) => !i.done);

  if (isLoading) return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-4" data-testid="store-legal-settings">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">O que falta indicar</CardTitle>
          <CardDescription>
            Verificação de campos preenchidos, não é aconselhamento jurídico. Os textos são os da loja: nada é gerado.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5 text-sm">
          {data?.migrationMissing && (
            <p className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-4 w-4" /> A migração 0252 ainda não foi aplicada: estas condições não podem ser guardadas.
            </p>
          )}
          {checklist.map((i) => (
            <p key={i.key} className={i.done ? "flex items-center gap-2 text-green-700" : "flex items-center gap-2 text-amber-700"} data-done={i.done}>
              {i.done ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {i.label}
              {!i.done && (i.required ? " — em falta" : " — recomendado")}
            </p>
          ))}
          {missing.length === 0 && <p className="text-muted-foreground">Tudo indicado.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Contacto para clientes</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="policy-email">Email</Label>
            <Input id="policy-email" type="email" maxLength={MAX_POLICY_SHORT} value={val(form.contact.email)} onChange={(e) => set("contact", { email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-phone">Telefone</Label>
            <Input id="policy-phone" maxLength={40} value={val(form.contact.phone)} onChange={(e) => set("contact", { phone: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Devoluções</CardTitle>
          <CardDescription>O prazo legal de 14 dias para resolução já aparece nas condições; aqui indica como devolver.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="policy-returns">Como devolver</Label>
            <Textarea id="policy-returns" rows={4} maxLength={MAX_POLICY_TEXT} value={val(form.returns.text)} onChange={(e) => set("returns", { text: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="policy-returns-address">Morada de devolução</Label>
              <Input id="policy-returns-address" maxLength={MAX_POLICY_SHORT} value={val(form.returns.address)} onChange={(e) => set("returns", { address: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="policy-returns-costs">Custos de devolução</Label>
              <Input id="policy-returns-costs" maxLength={MAX_POLICY_SHORT} value={val(form.returns.costs)} onChange={(e) => set("returns", { costs: e.target.value })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Garantia, entrega e montagem</CardTitle>
          <CardDescription>A garantia legal de conformidade já aparece nas condições; aqui só garantias ou condições próprias da loja.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="policy-warranty">Garantia comercial (opcional)</Label>
            <Textarea id="policy-warranty" rows={3} maxLength={MAX_POLICY_TEXT} value={val(form.warranty.text)} onChange={(e) => set("warranty", { text: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-delivery">Condições de entrega</Label>
            <Textarea id="policy-delivery" rows={3} maxLength={MAX_POLICY_TEXT} value={val(form.delivery_terms.text)} onChange={(e) => set("delivery_terms", { text: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-assembly">Condições de montagem</Label>
            <Textarea id="policy-assembly" rows={3} maxLength={MAX_POLICY_TEXT} value={val(form.assembly_terms.text)} onChange={(e) => set("assembly_terms", { text: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Resolução alternativa de litígios (RAL)</CardTitle>
          <CardDescription>Entidade RAL a que a loja aderiu ou que é competente para a sua zona.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="policy-ral-name">Nome da entidade</Label>
            <Input id="policy-ral-name" maxLength={MAX_POLICY_SHORT} value={val(form.ral.name)} onChange={(e) => set("ral", { name: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-ral-site">Site</Label>
            <Input id="policy-ral-site" maxLength={MAX_POLICY_SHORT} value={val(form.ral.website)} onChange={(e) => set("ral", { website: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Privacidade e cookies</CardTitle>
          <CardDescription>
            Páginas próprias desta loja, ligadas no rodapé, no aviso de cookies
            e no checkout. Sem texto, a loja continua a abrir as páginas da
            plataforma. Escreva «## » antes de um título e «- » antes de cada
            ponto de uma lista.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="policy-privacy">Política de privacidade</Label>
            <Textarea
              id="policy-privacy"
              rows={12}
              maxLength={MAX_LEGAL_PAGE_TEXT}
              value={val(form.privacy.text)}
              onChange={(e) => set("privacy", { text: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="policy-cookies">Política de cookies</Label>
            <Textarea
              id="policy-cookies"
              rows={10}
              maxLength={MAX_LEGAL_PAGE_TEXT}
              value={val(form.cookies.text)}
              onChange={(e) => set("cookies", { text: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={() =>
            save.mutate(
              stampLegalPages(
                data?.policies ?? EMPTY_STORE_POLICIES,
                form,
                lisbonToday(),
              ),
            )
          }
          disabled={save.isPending || data?.migrationMissing}
          className="gap-2"
        >
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar condições
        </Button>
      </div>
    </div>
  );
}
