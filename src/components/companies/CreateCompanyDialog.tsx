import { normalizeTaxIdInput, isPortugueseNifCandidate, toPortugueseNif, TAX_ID_MAX_LENGTH } from "@/utils/nif";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompanies } from "@/hooks/useCompanies";
import { useContacts } from "@/hooks/useContacts";
import { useCompanyEnrichment, EnrichmentResult } from "@/hooks/useCompanyEnrichment";
import { useCompanyDuplicateCheck, DuplicateMatch } from "@/hooks/useCompanyDuplicates";
import { useNifLookup, NifLookupResult } from "@/hooks/useNifLookup";
import { isIndividualNif, getEntityTypeFromNif } from "@/hooks/useCompanyContacts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CustomFieldsFormCreate, CustomFieldsFormCreateRef, type AIAutofillResult } from "@/components/custom-fields/CustomFieldsForm";
import { AIAutofillPreviewDialog } from "@/components/custom-fields/AIAutofillPreviewDialog";
import { OptionalFieldsSection } from "@/components/crm/shared/OptionalFieldsSection";
import { DuplicateWarningCard, type DuplicateWarningItem } from "@/components/crm/shared/DuplicateWarningCard";
import {
  Building2,
  Globe,
  Mail,
  Sparkles,
  Loader2,
  CheckCircle,
  Link2,
  Phone,
  Tag,
  Search,
  MapPin,
  User,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";

interface CreateCompanyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const confidenceColors = {
  high: "text-green-600 bg-green-50 border-green-200",
  medium: "text-yellow-600 bg-yellow-50 border-yellow-200",
  low: "text-red-600 bg-red-50 border-red-200",
};

export function CreateCompanyDialog({ open, onOpenChange }: CreateCompanyDialogProps) {
  const navigate = useNavigate();
  const { createCompany } = useCompanies();
  const { createContact } = useContacts();
  const enrichment = useCompanyEnrichment();
  const nifLookup = useNifLookup({ showToasts: false });
  const customFieldsPrimaryRef = useRef<CustomFieldsFormCreateRef>(null);
  const customFieldsSecondaryRef = useRef<CustomFieldsFormCreateRef>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [enrichmentData, setEnrichmentData] = useState<EnrichmentResult | null>(null);
  const [enrichmentStarted, setEnrichmentStarted] = useState(false);
  const [dismissedDuplicates, setDismissedDuplicates] = useState(false);
  const [createAssociatedContact, setCreateAssociatedContact] = useState(false);
  const [isIndividual, setIsIndividual] = useState(false);
  const [previewResults, setPreviewResults] = useState<AIAutofillResult[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [isApplyingPreview, setIsApplyingPreview] = useState(false);
  const [pendingEntityId, setPendingEntityId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    website: "",
    email: "",
    phone: "",
    notes: "",
    tags: "",
    tax_id: "",
    address: "",
    postal_code: "",
    city: "",
    cae_codes: [] as string[],
    cae_description: "",
    company_status: "",
    legal_nature: "",
    capital_social: "",
    founding_date: "",
    region: "",
    county: "",
    parish: "",
    fax: "",
    about: "",
    activity_description: "",
    racius_url: "",
  });

  // Enriched fields that user can confirm
  const [enrichedFields, setEnrichedFields] = useState<{
    industry?: string | undefined;
    size?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    address?: string | undefined;
    description?: string | undefined;
  }>({});

  // Track which enriched fields user has accepted
  const [acceptedFields, setAcceptedFields] = useState<Set<string>>(new Set());

  // Duplicate detection
  const { data: duplicates = [] } = useCompanyDuplicateCheck(
    formData.name,
    formData.website,
    formData.email
  );

  const duplicateItems: DuplicateWarningItem[] = duplicates.map((dup) => ({
    id: dup.company.id,
    title: dup.company.name,
    matchLabel:
      dup.matchType === "domain"
        ? "Mesmo domínio"
        : dup.matchType === "email_domain"
          ? "Domínio de email"
          : `Nome similar (${Math.round(dup.similarity * 100)}%)`,
    blocking: false,
  }));

  const showDuplicates = duplicateItems.length > 0 && !dismissedDuplicates;

  const canEnrich = formData.website.trim() || formData.email.trim();

  const handleEnrich = async () => {
    if (!canEnrich) return;

    setEnrichmentStarted(true);
    const result = await enrichment.mutateAsync({
      website: formData.website.trim() || undefined,
      email: formData.email.trim() || undefined,
      companyName: formData.name.trim() || undefined,
    });

    if (result) {
      setEnrichmentData(result);

      const newEnrichedFields: typeof enrichedFields = {};
      if (result.industry?.value) newEnrichedFields.industry = result.industry.value;
      if (result.size?.value) newEnrichedFields.size = result.size.value;
      if (result.phone?.value && !formData.phone) newEnrichedFields.phone = result.phone.value;
      if (result.email?.value && !formData.email) newEnrichedFields.email = result.email.value;
      if (result.address?.value) newEnrichedFields.address = result.address.value;
      if (result.description?.value) newEnrichedFields.description = result.description.value;

      setEnrichedFields(newEnrichedFields);
    }
  };

  const toggleAcceptField = (fieldName: string) => {
    setAcceptedFields((prev) => {
      const next = new Set(prev);
      if (next.has(fieldName)) {
        next.delete(fieldName);
      } else {
        next.add(fieldName);
      }
      return next;
    });
  };

  const handleUseDuplicate = (companyId: string) => {
    onOpenChange(false);
    navigate(`/dashboard/companies/${companyId}`);
  };

  const handleSubmit = async (e: React.FormEvent, withEnrich = false) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    // Duplicados: aviso inline, o utilizador confirma com "Criar mesmo assim"
    if (duplicates.length > 0 && !dismissedDuplicates) {
      return;
    }

    if (withEnrich && canEnrich && !enrichmentData) {
      await handleEnrich();
    }

    setIsSubmitting(true);
    try {
      // Determine entity type based on NIF
      const entityType = formData.tax_id ? getEntityTypeFromNif(formData.tax_id) : 'company';

      // Build final data with accepted enriched fields
      const finalData: Record<string, unknown> = {
        name: formData.name.trim(),
        tax_id: formData.tax_id.trim() || undefined,
        website: formData.website.trim() || undefined,
        email: formData.email.trim() || (acceptedFields.has("email") ? enrichedFields.email : undefined),
        phone: formData.phone.trim() || (acceptedFields.has("phone") ? enrichedFields.phone : undefined),
        notes: formData.notes.trim() || (acceptedFields.has("description") ? enrichedFields.description : undefined),
        address: formData.address.trim() || (acceptedFields.has("address") ? enrichedFields.address : undefined),
        entity_type: entityType,
        tags: formData.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (acceptedFields.has("industry") && enrichedFields.industry) {
        finalData["industry"] = enrichedFields.industry;
      }
      if (acceptedFields.has("size") && enrichedFields.size) {
        finalData["size"] = enrichedFields.size;
      }

      // Add NIF lookup fields
      if (formData.postal_code) finalData["postal_code"] = formData.postal_code;
      if (formData.city) finalData["city"] = formData.city;
      if (formData.cae_codes.length > 0) finalData["cae_codes"] = formData.cae_codes;
      if (formData.cae_description) finalData["cae_description"] = formData.cae_description;
      if (formData.company_status) finalData["company_status"] = formData.company_status;
      if (formData.legal_nature) finalData["legal_nature"] = formData.legal_nature;
      if (formData.capital_social) finalData["capital_social"] = formData.capital_social;
      if (formData.founding_date) finalData["founding_date"] = formData.founding_date;
      if (formData.region) finalData["region"] = formData.region;
      if (formData.county) finalData["county"] = formData.county;
      if (formData.parish) finalData["parish"] = formData.parish;
      if (formData.fax) finalData["fax"] = formData.fax;
      if (formData.about) finalData["about"] = formData.about;
      if (formData.activity_description) finalData["activity_description"] = formData.activity_description;
      if (formData.racius_url) finalData["racius_url"] = formData.racius_url;

      const result = await createCompany.mutateAsync(finalData as any);

      // Save custom fields if any (from both primary and secondary refs)
      if (result?.id) {
        await customFieldsPrimaryRef.current?.saveCustomFields(result.id);
        await customFieldsSecondaryRef.current?.saveCustomFields(result.id);
        const aiRecordData = {
          name: formData.name,
          website: formData.website,
          email: formData.email,
          phone: formData.phone,
          tax_id: formData.tax_id,
          address: formData.address,
          notes: formData.notes,
        };
        const [primaryResults, secondaryResults] = await Promise.all([
          customFieldsPrimaryRef.current?.runAIAutofill(result.id, aiRecordData) ?? Promise.resolve([]),
          customFieldsSecondaryRef.current?.runAIAutofill(result.id, aiRecordData) ?? Promise.resolve([]),
        ]);
        const allResults = [...primaryResults, ...secondaryResults];
        if (allResults.length > 0) {
          setPendingEntityId(result.id);
          setPreviewResults(allResults);
          setShowPreview(true);
        }
      }

      // Create associated contact if checkbox is checked (forced for ENI)
      const shouldCreateContact = createAssociatedContact || isIndividual;
      if (result?.id && shouldCreateContact) {
        try {
          await createContact.mutateAsync({
            name: formData.name.trim(),
            email: formData.email.trim() || undefined,
            phone: formData.phone.trim() || undefined,
            company: formData.name.trim(),
            company_id: result.id,
            is_primary_contact: true,
            tax_id: isIndividual ? formData.tax_id.trim() : undefined,
            job_title: isIndividual ? "Empresário em Nome Individual" : undefined,
          });
          if (isIndividual) {
            toast.success("Empresário individual e contacto criados automaticamente");
          } else {
            toast.success("Empresa e contacto criados com sucesso");
          }
        } catch (error) {
          console.error("Error creating associated contact:", error);
          toast.success("Empresa criada. Erro ao criar contacto associado.");
        }
      } else {
        toast.success("Empresa criada com sucesso");
      }

      resetForm();
      onOpenChange(false);

      if (result?.id) {
        navigate(`/dashboard/companies/${result.id}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      website: "",
      email: "",
      phone: "",
      notes: "",
      tags: "",
      tax_id: "",
      address: "",
      postal_code: "",
      city: "",
      cae_codes: [],
      cae_description: "",
      company_status: "",
      legal_nature: "",
      capital_social: "",
      founding_date: "",
      region: "",
      county: "",
      parish: "",
      fax: "",
      about: "",
      activity_description: "",
      racius_url: "",
    });
    setEnrichmentData(null);
    setEnrichedFields({});
    setAcceptedFields(new Set());
    setEnrichmentStarted(false);
    setDismissedDuplicates(false);
    setShowOptionalFields(false);
    setCreateAssociatedContact(false);
    setIsIndividual(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Nova Empresa
            </DialogTitle>
            <DialogDescription>
              Preencha o nome. O resto pode ser completado depois.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
            {/* Campos principais */}
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Acme Corporation"
                  autoFocus
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email" className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="geral@empresa.pt"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    Telefone
                  </Label>
                  <PhoneInput
                  value={formData.phone}
                  onChange={(val) => setFormData({ ...formData, phone: val })}
                    placeholder="+351 21 123 4567"
                  />
                </div>
              </div>
            </div>

            {/* Enrichment CTA */}
            {canEnrich && !enrichmentData && !enrichment.isPending && (
              <Card className="p-3 border-primary/30 bg-primary/5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-sm">Posso completar esta empresa automaticamente. Queres?</span>
                  </div>
                  <Button type="button" size="sm" onClick={handleEnrich} className="shrink-0">
                    Sim
                  </Button>
                </div>
              </Card>
            )}

            {/* Enrichment Loading */}
            {enrichment.isPending && (
              <Card className="p-3 border-primary/30 bg-primary/5">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  <span className="text-sm">A analisar informações…</span>
                </div>
              </Card>
            )}

            {/* Enrichment Results */}
            {enrichmentData && Object.keys(enrichedFields).length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Sugestões
                </p>
                <div className="grid gap-2">
                  {Object.entries(enrichedFields).map(([key, value]) => {
                    if (!value) return null;
                    const field = enrichmentData[key as keyof EnrichmentResult];
                    const confidence = (field as any)?.confidence || "medium";
                    const isAccepted = acceptedFields.has(key);

                    const labels: Record<string, string> = {
                      industry: "Setor",
                      size: "Tamanho",
                      phone: "Telefone",
                      email: "Email",
                      address: "Morada",
                      description: "Descrição",
                    };

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleAcceptField(key)}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-md border text-left transition-colors",
                          isAccepted
                            ? "bg-primary/10 border-primary/40"
                            : "bg-muted/30 border-border hover:border-primary/50"
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground">{labels[key] || key}</p>
                          <p className="text-sm truncate">{value}</p>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <Badge variant="outline" className={cn("text-xs", confidenceColors[confidence as keyof typeof confidenceColors])}>
                            {confidence === "high" ? "Alta" : confidence === "medium" ? "Média" : "Baixa"}
                          </Badge>
                          {isAccepted && <CheckCircle className="w-4 h-4 text-green-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {enrichmentData.socialLinks && Object.keys(enrichmentData.socialLinks).length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground mb-2">Redes sociais encontradas:</p>
                    <div className="flex gap-2 flex-wrap">
                      {Object.entries(enrichmentData.socialLinks).map(([platform, url]) => (
                        <a
                          key={platform}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          <Link2 className="w-3 h-3" />
                          {platform}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Aviso de duplicados */}
            {showDuplicates && (
              <DuplicateWarningCard
                items={duplicateItems}
                onUseExisting={handleUseDuplicate}
                onContinue={() => setDismissedDuplicates(true)}
                useLabel="Usar esta"
              />
            )}

            {/* Primary Custom Fields (position 0-1) */}
            <CustomFieldsFormCreate
              ref={customFieldsPrimaryRef}
              entityType="company"
              positionFilter="primary"
            />

            {/* Campos opcionais */}
            <OptionalFieldsSection open={showOptionalFields} onOpenChange={setShowOptionalFields}>
              {/* NIF */}
              <div className="space-y-2">
                <Label htmlFor="tax_id" className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  NIF
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="tax_id"
                    value={formData.tax_id}
                    onChange={(e) => setFormData({ ...formData, tax_id: normalizeTaxIdInput(e.target.value) })}
                    placeholder="Número de identificação fiscal"
                    maxLength={TAX_ID_MAX_LENGTH}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      const result: NifLookupResult | null = await nifLookup.lookup(toPortugueseNif(formData.tax_id));
                      if (result) {
                        setFormData(prev => ({
                          ...prev,
                          name: result.company_name || prev.name,
                          website: result.website || prev.website,
                          email: result.email || prev.email,
                          phone: result.phone || prev.phone,
                          address: result.address || prev.address,
                          postal_code: result.postal_code || prev.postal_code,
                          city: result.city || prev.city,
                          cae_codes: result.cae_codes || prev.cae_codes,
                          cae_description: result.cae_description || prev.cae_description,
                          company_status: result.company_status || prev.company_status,
                          legal_nature: result.legal_nature || prev.legal_nature,
                          capital_social: result.capital_social || prev.capital_social,
                          founding_date: result.founding_date || prev.founding_date,
                          region: result.region || prev.region,
                          county: result.county || prev.county,
                          parish: result.parish || prev.parish,
                          fax: result.fax || prev.fax,
                          about: result.about || prev.about,
                          activity_description: result.activity_description || prev.activity_description,
                          racius_url: result.racius_url || prev.racius_url,
                        }));

                        const individual = isIndividualNif(formData.tax_id);
                        setIsIndividual(individual);
                        if (individual) {
                          setCreateAssociatedContact(true);
                        }
                      }
                    }}
                    disabled={nifLookup.isLoading || !isPortugueseNifCandidate(formData.tax_id)}
                  >
                    {nifLookup.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Pesquisar
                      </>
                    )}
                  </Button>
                </div>
                {nifLookup.status !== "idle" && nifLookup.message && (
                  <Alert variant={nifLookup.status === "success" ? "default" : "destructive"} className="mt-2">
                    <AlertDescription>{nifLookup.message}</AlertDescription>
                  </Alert>
                )}
              </div>

              {/* ENI / contacto associado */}
              {isIndividual ? (
                <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/30">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <User className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                        Empresário em Nome Individual Detectado
                      </span>
                      <Badge variant="outline" className="ml-auto border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-300">
                        ENI
                      </Badge>
                    </div>
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Este NIF pertence a uma pessoa singular com atividade comercial.
                      Serão criados automaticamente:
                    </p>
                    <div className="flex flex-col gap-1 text-xs text-amber-700 dark:text-amber-300">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Registo de empresa (para faturação)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Registo de contacto com NIF (para comunicação)</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <Checkbox
                        id="createContactEni"
                        checked
                        disabled
                        className="data-[state=checked]:bg-amber-600"
                      />
                      <label className="text-xs text-amber-600 dark:text-amber-400">
                        Contacto será criado automaticamente (obrigatório para ENI)
                      </label>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="flex items-start space-x-3 py-3 px-4 rounded-lg border border-border/50 bg-muted/30">
                  <Checkbox
                    id="createContact"
                    checked={createAssociatedContact}
                    onCheckedChange={(checked) => setCreateAssociatedContact(checked === true)}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <label
                      htmlFor="createContact"
                      className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2"
                    >
                      <UserPlus className="w-4 h-4" />
                      Criar contacto associado automaticamente
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Cria um contacto principal vinculado a esta empresa.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="website" className="flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" />
                    Website
                  </Label>
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="www.empresa.pt"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tags" className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    Tags (separadas por vírgula)
                  </Label>
                  <Input
                    id="tags"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="parceiro, premium"
                  />
                </div>
              </div>

              {/* Morada */}
              <div className="space-y-3 rounded-lg border border-border/60 p-3">
                <Label className="flex items-center gap-1 text-sm font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  Morada
                </Label>
                <div className="grid gap-3 sm:grid-cols-6">
                  <div className="space-y-2 sm:col-span-6">
                    <Label htmlFor="company_address">Endereço</Label>
                    <Input
                      id="company_address"
                      maxLength={300}
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Rua, avenida, lugar..."
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="company_postal_code">Código Postal</Label>
                    <Input
                      id="company_postal_code"
                      maxLength={20}
                      value={formData.postal_code}
                      onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                      placeholder="1000-001"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="company_city">Cidade</Label>
                    <Input
                      id="company_city"
                      maxLength={100}
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Lisboa"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="company_region">Região</Label>
                    <Input
                      id="company_region"
                      maxLength={100}
                      value={formData.region}
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                      placeholder="Lisboa"
                    />
                  </div>
                </div>
              </div>

              {/* NIF Data Preview */}
              {(formData.legal_nature || formData.cae_codes.length > 0 || formData.about) && (
                <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30">
                  <CardContent className="p-4 space-y-3">
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5" />
                      Dados obtidos via NIF
                    </p>
                    <div className="grid gap-1.5 text-xs">
                      {formData.region && (
                        <div><span className="text-muted-foreground">Distrito/Concelho:</span> {formData.region}{formData.county ? ` / ${formData.county}` : ""}{formData.parish ? ` / ${formData.parish}` : ""}</div>
                      )}
                      {formData.legal_nature && (
                        <div><span className="text-muted-foreground">Natureza Jurídica:</span> {formData.legal_nature}</div>
                      )}
                      {formData.capital_social && (
                        <div><span className="text-muted-foreground">Capital Social:</span> {formData.capital_social}</div>
                      )}
                      {formData.founding_date && (
                        <div><span className="text-muted-foreground">Data de Constituição:</span> {formData.founding_date}</div>
                      )}
                      {formData.company_status && (
                        <div><span className="text-muted-foreground">Estado:</span> {formData.company_status}</div>
                      )}
                      {formData.cae_codes.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="text-muted-foreground">CAE:</span>
                          {formData.cae_codes.map((code) => (
                            <Badge key={code} variant="secondary" className="text-[10px] px-1.5 py-0">{code}</Badge>
                          ))}
                          {formData.cae_description && <span className="text-muted-foreground">— {formData.cae_description}</span>}
                        </div>
                      )}
                      {formData.activity_description && (
                        <div><span className="text-muted-foreground">Atividade:</span> {formData.activity_description}</div>
                      )}
                      {formData.about && (
                        <div className="pt-1 border-t border-blue-200 dark:border-blue-800 mt-1">
                          <span className="text-muted-foreground">Acerca:</span> <span className="line-clamp-3">{formData.about}</span>
                        </div>
                      )}
                      {formData.racius_url && (
                        <div>
                          <a href={formData.racius_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                            <Link2 className="w-3 h-3" /> Ver no Racius
                          </a>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes">Notas</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Informações adicionais..."
                  rows={3}
                />
              </div>

              {/* Secondary Custom Fields (position > 1) */}
              <CustomFieldsFormCreate
                ref={customFieldsSecondaryRef}
                entityType="company"
                positionFilter="secondary"
                hideLabel
              />
            </OptionalFieldsSection>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              {canEnrich && !enrichmentStarted ? (
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={isSubmitting || !formData.name.trim()}
                  >
                    Criar agora
                  </Button>
                  <Button
                    type="button"
                    onClick={(e) => handleSubmit(e, true)}
                    disabled={isSubmitting || !formData.name.trim()}
                    className="gap-2"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    Criar & Enriquecer
                  </Button>
                </div>
              ) : (
                <Button type="submit" disabled={isSubmitting || !formData.name.trim()}>
                  {isSubmitting ? "A criar..." : "Criar Empresa"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AIAutofillPreviewDialog
        open={showPreview}
        onOpenChange={setShowPreview}
        results={previewResults}
        onConfirm={async (selected) => {
          if (!pendingEntityId) return;
          setIsApplyingPreview(true);
          let filled = 0;
          for (const r of selected) {
            try {
              const { error } = await supabase
                .from("custom_field_values")
                .upsert({ custom_field_id: r.fieldId, entity_id: pendingEntityId, value: r.generatedValue, origin: 'ai' }, { onConflict: "custom_field_id,entity_id" });
              if (!error) filled++;
            } catch {}
          }
          setIsApplyingPreview(false);
          setShowPreview(false);
          setPreviewResults([]);
          setPendingEntityId(null);
          if (filled > 0) toast.success(`${filled} campo(s) preenchido(s) com IA`);
        }}
        isApplying={isApplyingPreview}
      />
    </>
  );
}
