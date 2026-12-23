import { PhoneInput } from "@/components/ui/PhoneInput";
import { emptyToNull } from "@/lib/contacts/editPayload";
import { useState, useEffect } from "react";
import { useCompanies, Company } from "@/hooks/useCompanies";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CustomFieldsForm } from "@/components/custom-fields/CustomFieldsForm";
import { SocialMediaFields } from "@/components/shared/SocialMediaFields";
import { OptionalFieldsSection } from "@/components/crm/shared/OptionalFieldsSection";

interface EditCompanyDialogProps {
  company: Company;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const companySizes = [
  { value: "1-10", label: "1-10 funcionários" },
  { value: "11-50", label: "11-50 funcionários" },
  { value: "51-200", label: "51-200 funcionários" },
  { value: "201-500", label: "201-500 funcionários" },
  { value: "501-1000", label: "501-1000 funcionários" },
  { value: "1000+", label: "1000+ funcionários" },
];

const industries = [
  "Tecnologia",
  "Saúde",
  "Finanças",
  "Educação",
  "Retalho",
  "Manufatura",
  "Construção",
  "Consultoria",
  "Marketing",
  "Imobiliário",
  "Hotelaria",
  "Outro",
];

export function EditCompanyDialog({ company, open, onOpenChange }: EditCompanyDialogProps) {
  const { updateCompany } = useCompanies();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [optionalsOpen, setOptionalsOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    website: "",
    industry: "",
    size: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
    tags: "",
    linkedin_url: "",
    facebook_url: "",
    instagram_url: "",
    twitter_url: "",
    youtube_url: "",
    tiktok_url: "",
    pinterest_url: "",
    whatsapp_url: "",
  });

  useEffect(() => {
    if (company) {
      setFormData({
        name: company.name,
        website: company.website || "",
        industry: company.industry || "",
        size: company.size || "",
        phone: company.phone || "",
        email: company.email || "",
        address: company.address || "",
        notes: company.notes || "",
        tags: company.tags?.join(", ") || "",
        linkedin_url: company.linkedin_url || "",
        facebook_url: company.facebook_url || "",
        instagram_url: company.instagram_url || "",
        twitter_url: company.twitter_url || "",
        youtube_url: (company as any).youtube_url || "",
        tiktok_url: (company as any).tiktok_url || "",
        pinterest_url: (company as any).pinterest_url || "",
        whatsapp_url: (company as any).whatsapp_url || "",
      });
    }
  }, [company]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      await updateCompany.mutateAsync({
        id: company.id,
        name: formData.name.trim(),
        website: emptyToNull(formData.website)!,
        industry: emptyToNull(formData.industry)!,
        size: emptyToNull(formData.size)!,
        phone: emptyToNull(formData.phone)!,
        email: emptyToNull(formData.email)!,
        address: emptyToNull(formData.address)!,
        notes: emptyToNull(formData.notes)!,
        tags: formData.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        linkedin_url: emptyToNull(formData.linkedin_url)!,
        facebook_url: emptyToNull(formData.facebook_url)!,
        instagram_url: emptyToNull(formData.instagram_url)!,
        twitter_url: emptyToNull(formData.twitter_url)!,
      });
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Empresa</DialogTitle>
          <DialogDescription>
            Atualize as informações da empresa.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} onKeyDown={(e) => { const t = e.target as HTMLElement; if (e.key === "Enter" && !(e.ctrlKey || e.metaKey) && t.tagName === "INPUT") e.preventDefault(); }} className="space-y-4">
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome da Empresa</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Acme Corporation"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="geral@empresa.pt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefone</Label>
                <PhoneInput
                  value={formData.phone}
                  onChange={(val) => setFormData({ ...formData, phone: val })}
                  placeholder="+351 21 123 4567"
                />
              </div>
            </div>
          </div>

          <OptionalFieldsSection open={optionalsOpen} onOpenChange={setOptionalsOpen}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-industry">Indústria</Label>
                <Select
                  value={formData.industry}
                  onValueChange={(value) => setFormData({ ...formData, industry: value })}
                >
                  <SelectTrigger id="edit-industry">
                    <SelectValue placeholder="Selecionar indústria" />
                  </SelectTrigger>
                  <SelectContent>
                    {industries.map((industry) => (
                      <SelectItem key={industry} value={industry}>
                        {industry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-size">Tamanho</Label>
                <Select
                  value={formData.size}
                  onValueChange={(value) => setFormData({ ...formData, size: value })}
                >
                  <SelectTrigger id="edit-size">
                    <SelectValue placeholder="Selecionar tamanho" />
                  </SelectTrigger>
                  <SelectContent>
                    {companySizes.map((size) => (
                      <SelectItem key={size.value} value={size.value}>
                        {size.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-website">Website</Label>
                <Input
                  id="edit-website"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="www.empresa.pt"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-tags">Tags (separadas por vírgula)</Label>
                <Input
                  id="edit-tags"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="parceiro, premium, ativo"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-address">Morada</Label>
              <Input
                id="edit-address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Rua, Cidade, País"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notas</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Informações adicionais sobre a empresa..."
                rows={3}
              />
            </div>

            <div className="pt-2 border-t">
              <SocialMediaFields
                linkedinUrl={formData.linkedin_url}
                facebookUrl={formData.facebook_url}
                instagramUrl={formData.instagram_url}
                twitterUrl={formData.twitter_url}
                youtubeUrl={formData.youtube_url}
                tiktokUrl={formData.tiktok_url}
                pinterestUrl={formData.pinterest_url}
                whatsappUrl={formData.whatsapp_url}
                onChange={handleSocialChange}
              />
            </div>

            <div className="pt-2 border-t">
              <CustomFieldsForm entityType="company" entityId={company.id} />
            </div>
          </OptionalFieldsSection>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.name.trim()}>
              {isSubmitting ? "A guardar..." : "Guardar Alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
