import { Link } from "@/lib/router-compat";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User, Phone, Mail, ChevronRight, ShieldCheck, FileText, Building2 } from "lucide-react";

interface CheckoutLeadStepProps {
  formData: { name: string; phone: string; email: string; taxId?: string | undefined; company?: string | undefined };
  fieldErrors: Record<string, string>;
  isStep1Valid: () => boolean;
  onFieldChange: (field: string, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  /** Política de privacidade da loja (ou da plataforma, se a loja não tiver a sua). */
  privacyHref?: string | undefined;
}

export function CheckoutLeadStep({
  formData,
  fieldErrors,
  isStep1Valid,
  onFieldChange,
  onSubmit,
  privacyHref = "/privacy",
}: CheckoutLeadStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="rounded-xl border bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Identificação
          </h2>
          <p className="text-sm text-muted-foreground">Precisamos do seu contacto para atualizações da encomenda</p>
        </div>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="flex items-center gap-1.5 text-sm">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              Nome completo <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="O seu nome completo"
              value={formData.name}
              onChange={(e) => onFieldChange("name", e.target.value)}
              required
              autoFocus
              className={fieldErrors["name"] ? "border-destructive" : ""}
            />
            {fieldErrors["name"] && <p className="text-xs text-destructive">{fieldErrors["name"]}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className="flex items-center gap-1.5 text-sm">
              <Mail className="h-3.5 w-3.5 text-muted-foreground" />
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="o-seu@email.com"
              value={formData.email}
              onChange={(e) => onFieldChange("email", e.target.value)}
              required
              className={fieldErrors["email"] ? "border-destructive" : ""}
            />
            {fieldErrors["email"] ? (
              <p className="text-xs text-destructive">{fieldErrors["email"]}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Para recibo e atualizações da encomenda</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-1.5 text-sm">
              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
              Telefone <span className="text-destructive">*</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+351 912 345 678"
              value={formData.phone}
              onChange={(e) => onFieldChange("phone", e.target.value)}
              required
              className={fieldErrors["phone"] ? "border-destructive" : ""}
            />
            {fieldErrors["phone"] && <p className="text-xs text-destructive">{fieldErrors["phone"]}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="taxId" className="flex items-center gap-1.5 text-sm">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                NIF <span className="text-xs font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="taxId"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Para fatura com contribuinte"
                value={formData.taxId ?? ""}
                onChange={(e) => onFieldChange("taxId", e.target.value)}
                className={fieldErrors["taxId"] ? "border-destructive" : ""}
              />
              {fieldErrors["taxId"] && <p className="text-xs text-destructive">{fieldErrors["taxId"]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="company" className="flex items-center gap-1.5 text-sm">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                Empresa <span className="text-xs font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="company"
                autoComplete="organization"
                placeholder="Nome na fatura"
                value={formData.company ?? ""}
                onChange={(e) => onFieldChange("company", e.target.value)}
                className={fieldErrors["company"] ? "border-destructive" : ""}
              />
              {fieldErrors["company"] && <p className="text-xs text-destructive">{fieldErrors["company"]}</p>}
            </div>
          </div>
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full gap-2 h-12 text-base font-semibold shadow-md" disabled={!isStep1Valid()}>
        Continuar
        <ChevronRight className="h-5 w-5" />
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Ao continuar, guardamos estes contactos e o carrinho para tratar da
        encomenda, mesmo que não a conclua. Saiba mais na{" "}
        <Link
          to={privacyHref}
          target="_blank"
          className="underline hover:text-foreground"
        >
          Política de Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
