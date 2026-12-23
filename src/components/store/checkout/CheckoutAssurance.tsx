import { Building2, Lock, RotateCcw } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { StorePaymentMarks } from "@/components/store/StorePaymentMarks";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";

interface CheckoutAssuranceProps {
  workspaceId: string;
  storeSlug: string;
  paymentMethods: unknown;
  sellerName?: string | null | undefined;
  sellerNif?: string | null | undefined;
}

/**
 * Confiança no momento de pagar: como o pagamento é tratado, quem vende e como devolver.
 * Só factos do checkout e dados configurados na loja; sem selos ou certificações.
 */
export function CheckoutAssurance({
  workspaceId,
  storeSlug,
  paymentMethods,
  sellerName,
  sellerNif,
}: CheckoutAssuranceProps) {
  const { data } = usePublicStorePolicies(workspaceId);
  const { email, phone } = data?.policies.contact ?? {};

  return (
    <section
      aria-label="Compra segura"
      className="mt-6 space-y-4 rounded-xl border bg-muted/20 p-4 text-xs text-muted-foreground"
    >
      <div className="flex items-start gap-3">
        <Lock
          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-2">
          <p>
            <span className="block text-sm font-medium text-foreground">
              Pagamento seguro
            </span>
            Os dados do cartão são introduzidos na página da Stripe. A loja
            nunca os recebe nem os guarda.
          </p>
          <StorePaymentMarks paymentMethods={paymentMethods} />
        </div>
      </div>
      {sellerName && (
        <div className="flex items-start gap-3">
          <Building2
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              Vendido por {sellerName}
            </p>
            {sellerNif && <p>NIF {sellerNif}</p>}
            {(email || phone) && (
              <p className="flex flex-wrap gap-x-3">
                {phone && (
                  <a
                    href={`tel:${phone.replace(/\s+/g, "")}`}
                    className="underline hover:text-foreground"
                  >
                    {phone}
                  </a>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="underline hover:text-foreground"
                  >
                    {email}
                  </a>
                )}
              </p>
            )}
          </div>
        </div>
      )}
      <div className="flex items-start gap-3">
        <RotateCcw
          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <p>
          <span className="block text-sm font-medium text-foreground">
            14 dias para desistir da compra
          </span>
          Direito de livre resolução do consumidor.{" "}
          <Link
            to={`/store/${encodeURIComponent(storeSlug)}/terms`}
            target="_blank"
            className="underline hover:text-foreground"
          >
            Condições de venda e devolução
          </Link>
        </p>
      </div>
    </section>
  );
}
