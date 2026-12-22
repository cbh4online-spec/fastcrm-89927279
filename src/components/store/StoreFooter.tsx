import { Link } from "@/lib/router-compat";
import { ArrowUp, Shield, CreditCard, Truck, Heart, ClipboardList, Lock, RotateCcw, BadgeCheck, Star, Users, ExternalLink, BookOpen, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import {
  EMPTY_STORE_POLICIES,
  storeLegalLinks,
} from "@/lib/store/storePolicies";
import { openStoreCookiePreferences } from "@/lib/store/storeConsent";
import type { StoreCategory } from "@/hooks/useStoreProducts";
import { useStoreBusinessPage } from "@/hooks/store/useStoreBusinessPage";

interface StoreFooterProps {
  workspaceSlug: string;
  storeName: string;
  categories?: StoreCategory[] | undefined;
  footerText?: string | null | undefined;
  pricesIncludeVat?: boolean | undefined;
  vatRate?: number | undefined;
}

export function StoreFooter({ workspaceSlug, storeName, categories = [], footerText, pricesIncludeVat = true, vatRate = 23 }: StoreFooterProps) {
  // Identificação do vendedor (DL 7/2004): dados DESTA loja, nunca os da plataforma FastCRM.
  const { workspaceId } = useResolveStoreWorkspace(workspaceSlug);
  const { data: settings } = usePublicStoreSettings(workspaceId || "");
  const { data: policyData } = usePublicStorePolicies(workspaceId);
  const st = ((settings as unknown as Record<string, unknown> | null | undefined) || {});
  const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
  const sellerName = str(st["seller_legal_name"]);
  const sellerNif = str(st["seller_tax_id"]);
  const sellerAddress = str(st["seller_address"]);
  const contactEmail = policyData?.policies.contact.email || null;
  const contactPhone = policyData?.policies.contact.phone || null;
  const legalLinks = storeLegalLinks(
    workspaceSlug,
    policyData?.policies ?? EMPTY_STORE_POLICIES,
  );
  const { data: businessPage } = useStoreBusinessPage(workspaceSlug);

  return (
    <footer className="border-t bg-muted/30 mt-16">
      {/* Trust & Payment bar */}
      <div className="bg-muted/60 border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Pagamento Seguro</p>
                <p className="text-[11px] text-muted-foreground">Encriptação SSL 256-bit</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Truck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Envio</p>
                <p className="text-[11px] text-muted-foreground">Custos indicados antes de pagar</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <RotateCcw className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Devoluções Fáceis</p>
                <p className="text-[11px] text-muted-foreground">14 dias para devolver</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <BadgeCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Garantia Legal</p>
                <p className="text-[11px] text-muted-foreground">3 anos (DL 84/2021)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment methods */}
      <div className="border-b">
        <div className="container mx-auto px-4 py-4 flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="font-medium text-foreground/70">Métodos de pagamento:</span>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-xs bg-background border text-[11px] font-semibold tracking-wider">VISA</span>
            <span className="px-2.5 py-1 rounded-xs bg-background border text-[11px] font-semibold tracking-wider">MASTERCARD</span>
            <span className="px-2.5 py-1 rounded-xs bg-background border text-[11px] font-semibold tracking-wider">MB WAY</span>
            <span className="px-2.5 py-1 rounded-xs bg-background border text-[11px] font-semibold tracking-wider">MULTIBANCO</span>
          </div>
          <span className="flex items-center gap-1 text-muted-foreground">
            <Lock className="h-3 w-3" /> SSL Seguro
          </span>
        </div>
      </div>

      {/* Main footer content */}
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          {/* Brand + Vendor Identification (DL 7/2004) */}
          <div className="col-span-2 md:col-span-1">
            <h3 className="font-bold text-foreground text-lg mb-3">{storeName}</h3>
            <div className="text-muted-foreground text-xs leading-relaxed space-y-1">
              {sellerName && <p className="font-medium text-foreground/80">{sellerName}</p>}
              {sellerNif && <p>NIF: {sellerNif}</p>}
              {sellerAddress && <p>{sellerAddress}</p>}
              {contactEmail && (
                <p>
                  <a href={`mailto:${contactEmail}`} className="hover:text-foreground transition-colors">
                    {contactEmail}
                  </a>
                </p>
              )}
              {contactPhone && (
                <p>
                  <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} className="hover:text-foreground transition-colors">
                    {contactPhone}
                  </a>
                </p>
              )}
            </div>
          </div>

          {/* Account Links */}
          <div>
            <h4 className="font-semibold text-foreground mb-3">A Sua Conta</h4>
            <ul className="space-y-2 text-muted-foreground">
              {businessPage?.enabled && (
                <li>
                  <Link to={`/store/${workspaceSlug}/empresas`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    Para empresas
                  </Link>
                </li>
              )}
              <li>
                <Link to={`/store/${workspaceSlug}/orders`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                  <ClipboardList className="h-3.5 w-3.5" />
                  Encomendas
                </Link>
              </li>
              <li>
                <Link to={`/store/${workspaceSlug}/wishlist`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" />
                  Lista de Desejos
                </Link>
              </li>
              <li>
                <Link to={`/store/${workspaceSlug}/loyalty`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5" />
                  Pontos de Fidelidade
                </Link>
              </li>
              <li>
                <Link to={`/store/${workspaceSlug}/referrals`} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Referrals
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          {categories.length > 0 && (
            <div>
              <h4 className="font-semibold text-foreground mb-3">Categorias</h4>
              <ul className="space-y-2 text-muted-foreground">
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/store/${workspaceSlug}?category=${cat.id}`}
                      className="hover:text-foreground transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Legal & Help */}
          <div>
            <h4 className="font-semibold text-foreground mb-3">Informação Legal</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <Link to={`/store/${workspaceSlug}/terms`} className="hover:text-foreground transition-colors">
                  Condições de Venda
                </Link>
              </li>
              <li>
                <Link
                  to={legalLinks.privacy}
                  className="hover:text-foreground transition-colors"
                >
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <Link
                  to={legalLinks.cookies}
                  className="hover:text-foreground transition-colors"
                >
                  Política de Cookies
                </Link>
              </li>
              {legalLinks.gdpr && (
                <li>
                  <Link
                    to={legalLinks.gdpr}
                    className="hover:text-foreground transition-colors"
                  >
                    RGPD
                  </Link>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={openStoreCookiePreferences}
                  className="hover:text-foreground transition-colors"
                >
                  Gerir cookies
                </button>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Legal compliance section */}
        <div className="space-y-4 text-[11px] text-muted-foreground">
          {/* VAT info */}
          <p className="text-center">
            {pricesIncludeVat
              ? `Todos os preços apresentados incluem IVA à taxa legal em vigor (${vatRate}%).`
              : `Todos os preços apresentados não incluem IVA. Acresce IVA à taxa legal em vigor (${vatRate}%).`}
          </p>

          {/* Warranty (DL 84/2021) */}
          <p className="text-center">
            Os bens de consumo adquiridos nesta loja beneficiam de uma garantia legal de 3 anos, nos termos do Decreto-Lei n.º 84/2021.
          </p>

          {/* Livro de Reclamações + RAL */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-center">
            <a
              href="https://www.livroreclamacoes.pt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors font-medium"
            >
              <BookOpen className="h-3 w-3" />
              Livro de Reclamações Eletrónico
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <span className="hidden sm:inline text-muted-foreground/50">|</span>
            <a
              href="https://www.consumidor.gov.pt/parceiros/sistema-de-defesa-do-consumidor/entidades-de-resolucao-alternativa-de-litigios-de-consumo"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors font-medium"
            >
              <Scale className="h-3 w-3" />
              Entidades de Resolução Alternativa de Litígios (RAL)
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>

          <p className="text-center text-[10px]">
            Em caso de litígio de consumo, o consumidor pode recorrer a uma entidade de Resolução Alternativa de Litígios de Consumo, nos termos da Lei n.º 144/2015, consultando a lista em{" "}
            <a href="https://www.consumidor.gov.pt/parceiros/sistema-de-defesa-do-consumidor/entidades-de-resolucao-alternativa-de-litigios-de-consumo" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
              consumidor.gov.pt
            </a>
            .
          </p>
        </div>

        <Separator className="my-6" />

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <p>{footerText || `© ${new Date().getFullYear()} ${storeName}. Todos os direitos reservados.`}</p>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Voltar ao topo"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </footer>
  );
}
