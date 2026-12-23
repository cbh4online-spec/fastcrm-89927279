import klarnaBadge from "@/assets/payments/klarna.svg";
import {
  publicPaymentLabels,
  enabledStorePaymentMethods,
} from "@/lib/store/storePaymentMethods";
import { klarnaProblem, type KlarnaPurchase } from "@/lib/store/storeKlarna";
import { cn } from "@/lib/utils";

/** Página da própria Klarna com as opções e condições em Portugal. */
const KLARNA_INFO_URL = "https://www.klarna.com/pt/formas-de-pagamento/";

export function KlarnaBadge({ className }: { className?: string | undefined }) {
  return (
    <img
      src={klarnaBadge}
      alt="Klarna"
      width={45}
      height={19}
      className={cn("h-5 w-auto shrink-0", className)}
    />
  );
}

/** Métodos de pagamento que esta loja aceita mesmo (store_settings.payment_methods). */
export function StorePaymentMarks({
  paymentMethods,
  className,
}: {
  paymentMethods: unknown;
  className?: string | undefined;
}) {
  return (
    <ul
      aria-label="Métodos de pagamento aceites"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {publicPaymentLabels(paymentMethods).map((label) => (
        <li key={label} className="flex items-center">
          {label === "Klarna" ? (
            <KlarnaBadge className="h-[22px]" />
          ) : (
            <span className="rounded-sm border bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground/80">
              {label}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Destaque da Klarna na ficha e no carrinho. Só aparece se a loja a tiver ligada e se o valor couber
 * nos limites do checkout. Não anuncia prestações, juros ou prazos: publicidade a crédito só pode usar
 * texto aprovado pela Klarna, por isso as condições ficam na página dela.
 */
export function StoreKlarnaNote({
  paymentMethods,
  purchase,
  className,
}: {
  paymentMethods: unknown;
  purchase: KlarnaPurchase;
  className?: string | undefined;
}) {
  if (
    !enabledStorePaymentMethods(paymentMethods).klarna ||
    klarnaProblem(purchase)
  )
    return null;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border bg-card/50 p-3",
        className,
      )}
    >
      <KlarnaBadge className="mt-0.5" />
      <div className="min-w-0 text-xs text-muted-foreground">
        <p className="text-sm font-medium text-foreground">
          Pode pagar com a Klarna
        </p>
        <p>
          Para particulares, sujeito a aprovação da Klarna.{" "}
          <a
            href={KLARNA_INFO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            Ver opções e condições
          </a>
        </p>
      </div>
    </div>
  );
}
