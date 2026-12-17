import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StoreShippingOption } from "./useCheckoutPricing";

interface CheckoutShippingSectionProps {
  totalWeight: number | null;
  shippingLoading: boolean;
  shippingError: boolean;
  /** O que falta para calcular os portes (peso, destino, tarifa…). */
  shippingMessages: string[];
  shippingOptions: StoreShippingOption[];
  selectedShippingId: string;
  onSelectShipping: (id: string) => void;
  shippingCountry: string;
  servedCountries: string[];
  onCountryChange: (country: string) => void;
  /** Os portes deste país dependem do código postal (ex.: ilhas): pede-o antes das opções. */
  postalCodeRequired?: boolean;
  shippingPostalCode?: string;
  onPostalCodeChange?: (postalCode: string) => void;
}

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(["pt-PT"], { type: "region" }).of(code) || code;
  } catch {
    return code;
  }
}

export function CheckoutShippingSection({
  totalWeight,
  shippingLoading,
  shippingError,
  shippingMessages,
  shippingOptions,
  selectedShippingId,
  onSelectShipping,
  shippingCountry,
  servedCountries,
  onCountryChange,
  postalCodeRequired,
  shippingPostalCode = "",
  onPostalCodeChange,
}: CheckoutShippingSectionProps) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <span>🚛</span> Método de Envio
      </h2>

      {servedCountries.length > 0 && (
        <div className="space-y-1">
          <Label htmlFor="shipping-country" className="text-xs text-muted-foreground">
            País de entrega
          </Label>
          <select
            id="shipping-country"
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            value={shippingCountry}
            onChange={(e) => onCountryChange(e.target.value)}
          >
            <option value="">Escolha o país…</option>
            {servedCountries.map((c) => (
              <option key={c} value={c}>
                {countryName(c)}
              </option>
            ))}
          </select>
        </div>
      )}

      {postalCodeRequired && onPostalCodeChange && (
        <div className="space-y-1">
          <Label htmlFor="shipping-postal-code" className="text-xs text-muted-foreground">
            Código postal de entrega
          </Label>
          <Input
            id="shipping-postal-code"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder={shippingCountry === "PT" ? "0000-000" : ""}
            maxLength={16}
            value={shippingPostalCode}
            onChange={(e) => onPostalCodeChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Use o mesmo código postal na morada de envio que vai indicar no pagamento.
          </p>
        </div>
      )}

      {totalWeight !== null && totalWeight > 0 && (
        <p className="text-xs text-muted-foreground">
          Peso total: {totalWeight >= 1 ? `${totalWeight.toFixed(2)} kg` : `${Math.round(totalWeight * 1000)} g`}
        </p>
      )}

      {shippingLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-3">
          <Loader2 className="h-4 w-4 animate-spin" />
          A calcular portes...
        </div>
      ) : shippingError ? (
        <div className="flex items-center gap-2 text-sm text-amber-600 border border-amber-200 rounded-lg p-3 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>Não foi possível calcular os portes. Tente novamente.</span>
        </div>
      ) : shippingOptions.length > 0 ? (
        <RadioGroup value={selectedShippingId} onValueChange={onSelectShipping}>
          {shippingOptions.map((option) => (
            <div
              key={option.id}
              className={cn(
                "flex items-center justify-between border rounded-lg p-3 cursor-pointer transition-colors",
                selectedShippingId === option.id ? "border-primary bg-primary/5" : "hover:border-muted-foreground/30"
              )}
              onClick={() => onSelectShipping(option.id)}
            >
              <div className="flex items-center gap-3">
                <RadioGroupItem value={option.id} />
                <div>
                  <p className="text-sm font-medium">
                    {option.name}
                    {option.serviceType === "pickup" && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">(recolha)</span>
                    )}
                  </p>
                  {option.serviceType === "pickup" && option.details && (
                    <p className="text-xs text-muted-foreground">{option.details}</p>
                  )}
                  {option.estimate ? (
                    <p className="text-xs text-muted-foreground">Prazo indicado pela loja: {option.estimate}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground" data-testid="shipping-estimate-missing">
                      Prazo a confirmar pela loja
                    </p>
                  )}
                  {option.freeShippingApplied && (
                    <p className="text-xs text-green-600">Portes grátis nesta encomenda</p>
                  )}
                </div>
              </div>
              <span className="text-sm font-medium">
                {option.price === 0 ? "Grátis" : `€${option.price.toFixed(2)}`}
              </span>
            </div>
          ))}
        </RadioGroup>
      ) : null}
      {!shippingLoading && !shippingError && shippingMessages.length > 0 ? (
        <div className="space-y-2">
          {shippingMessages.map((m) => (
            <div
              key={m}
              className="flex items-center gap-2 text-sm text-amber-600 border border-amber-200 rounded-lg p-3 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800"
            >
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              <span>{m}</span>
            </div>
          ))}
        </div>
      ) : !shippingLoading && !shippingError && shippingOptions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma opção de envio disponível.</p>
      ) : null}
    </div>
  );
}
