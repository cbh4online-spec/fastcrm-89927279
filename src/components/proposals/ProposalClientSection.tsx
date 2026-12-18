import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Building2, User, FileText, MapPin, Link2, Pencil, Info, Sparkles } from "lucide-react";
import { ClientSearchSelect } from "./ClientSearchSelect";
import { CLIENT_TYPE_OPTIONS, type ClientType } from "./proposalConstants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ClientData {
  clientType: ClientType;
  contactId: string | null;
  companyId: string | null;
  leadId?: string | null | undefined;
  billingName: string;
  billingNif: string;
  billingAddress: string;
}

interface ProposalClientSectionProps {
  data: ClientData;
  onChange: (data: ClientData) => void;
  disabled?: boolean | undefined;
}

export function ProposalClientSection({
  data,
  onChange,
  disabled = false,
}: ProposalClientSectionProps) {
  const [editingBilling, setEditingBilling] = useState(false);

  const hasClient = data.clientType === "contact" ? !!data.contactId : data.clientType === "lead" ? !!data.leadId : !!data.companyId;
  const hasBillingData = !!(data.billingName || data.billingNif || data.billingAddress);

  const handleClientTypeChange = (value: ClientType) => {
    onChange({
      ...data,
      clientType: value,
      contactId: value === "contact" ? data.contactId : null,
      companyId: value === "company" ? data.companyId : null,
      leadId: value === "lead" ? data.leadId ?? null : null,
      billingName: "",
      billingNif: "",
      billingAddress: "",
    });
    setEditingBilling(false);
  };

  const handleClientSelect = (
    id: string | null,
    client: { name: string; email?: string | null | undefined; tax_id?: string | null | undefined; address?: string | null | undefined } | null
  ) => {
    if (data.clientType === "lead") {
      onChange({
        ...data,
        leadId: id,
        billingName: client?.name || "",
        billingNif: client?.tax_id || "",
        billingAddress: client?.address || "",
      });
    } else if (data.clientType === "contact") {
      onChange({
        ...data,
        contactId: id,
        billingName: client?.name || "",
        billingNif: client?.tax_id || "",
        billingAddress: client?.address || "",
      });
    } else {
      onChange({
        ...data,
        companyId: id,
        billingName: client?.name || "",
        billingNif: client?.tax_id || "",
        billingAddress: client?.address || "",
      });
    }
    setEditingBilling(false);
  };

  return (
    <div className="space-y-6">
      {/* Client Type Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <User className="h-4 w-4" />
            Tipo de Cliente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={data.clientType}
            onValueChange={(v) => handleClientTypeChange(v as ClientType)}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            disabled={disabled}
          >
            {CLIENT_TYPE_OPTIONS.map((option) => {
              const Icon = option.value === "company" ? Building2 : option.value === "lead" ? Sparkles : User;
              return (
                <Label
                  key={option.value}
                  htmlFor={option.value}
                  className={cn(
                    "flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                    data.clientType === option.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <RadioGroupItem value={option.value} id={option.value} />
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{option.label}</p>
                      <p className="text-xs text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                </Label>
              );
            })}
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Client Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            {data.clientType === "company" ? (
              <Building2 className="h-4 w-4" />
            ) : (
              <User className="h-4 w-4" />
            )}
            Selecionar {data.clientType === "contact" ? "Contacto" : data.clientType === "lead" ? "Lead" : "Empresa"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ClientSearchSelect
            clientType={data.clientType}
            value={data.clientType === "contact" ? data.contactId : data.clientType === "lead" ? data.leadId ?? null : data.companyId}
            onChange={handleClientSelect}
            placeholder={`Pesquisar ${data.clientType === "contact" ? "contacto" : data.clientType === "lead" ? "lead" : "empresa"}...`}
            disabled={disabled}
          />
        </CardContent>
      </Card>

      {/* Billing Information - Auto-filled */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Dados de Faturação
            </CardTitle>
            {hasClient && hasBillingData && !disabled && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingBilling(!editingBilling)}
                className="h-7 text-xs gap-1.5"
              >
                <Pencil className="h-3 w-3" />
                {editingBilling ? "Concluir" : "Editar"}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!hasClient ? (
            <div className="flex items-center gap-3 py-6 justify-center text-muted-foreground">
              <Info className="h-5 w-5" />
              <p className="text-sm">Selecione um cliente acima para preencher os dados de faturação</p>
            </div>
          ) : editingBilling ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="billing-name">Nome / Empresa</Label>
                  <Input
                    id="billing-name"
                    value={data.billingName}
                    onChange={(e) => onChange({ ...data, billingName: e.target.value })}
                    placeholder="Nome para faturação"
                    disabled={disabled}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="billing-nif">NIF</Label>
                  <Input
                    id="billing-nif"
                    value={data.billingNif}
                    onChange={(e) => onChange({ ...data, billingNif: e.target.value })}
                    placeholder="Número de Identificação Fiscal"
                    disabled={disabled}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="billing-address" className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5" />
                  Morada de Faturação
                </Label>
                <Textarea
                  id="billing-address"
                  value={data.billingAddress}
                  onChange={(e) => onChange({ ...data, billingAddress: e.target.value })}
                  placeholder="Morada completa para faturação..."
                  rows={3}
                  disabled={disabled}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                <Link2 className="h-3 w-3" />
                <span>Preenchido automaticamente a partir do cliente selecionado</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Nome / Empresa</p>
                  <p className="text-sm">{data.billingName || <span className="text-muted-foreground italic">Não definido</span>}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">NIF</p>
                  <p className="text-sm">{data.billingNif || <span className="text-muted-foreground italic">Não definido</span>}</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="h-3 w-3" />
                  Morada de Faturação
                </p>
                <p className="text-sm whitespace-pre-line">{data.billingAddress || <span className="text-muted-foreground italic">Não definido</span>}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
