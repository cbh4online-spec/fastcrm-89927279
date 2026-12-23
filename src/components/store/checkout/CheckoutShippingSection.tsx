import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CheckoutShippingAddress, StoreShippingOption } from "./useCheckoutPricing";
import type { ShippingAddressField } from "@/lib/store/storeShippingAddress";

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
  postalCodeRequired?: boolean | undefined;
  shippingPostalCode?: string | undefined;
  onPostalCodeChange?: ((postalCode: string) => void) | undefined;
  /** Envio até à morada: pede a morada completa aqui (o pagamento já não a pede). */
  addressRequired?: boolean | undefined;
  shippingAddress?: CheckoutShippingAddress | undefined;
  onAddressChange?: ((field: keyof CheckoutShippingAddress, value: string) => void) | undefined;
  /** Campos assinalados depois de tentar pagar. */
  addressErrors?: ShippingAddressField[] | undefined;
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
  addressRequired = false,
  shippingAddress,
  onAddressChange,
  addressErrors = [],
}: CheckoutShippingSectionProps) {
  const showAddress = addressRequired && !!shippingAddress && !!onAddressChange;
  const showPostalCode = (postalCodeRequired || showAddress) && !!onPostalCodeChange;
  const err = (f: ShippingAddressField) => addressErrors.includes(f);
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

      {showPostalCode && onPostalCodeChange && (
        <div className="space-y-1">
          <Label htmlFor="shipping-postal-code" className="text-xs text-muted-foreground">
            Código postal de entrega
          </Label>
          <Input
            id="shipping-postal-code"
            inputMode="numeric"
            autoComplete="shipping postal-code"
            placeholder={shippingCountry === "PT" ? "0000-000" : ""}
            maxLength={16}
            value={shippingPostalCode}
            onChange={(e) => onPostalCodeChange(e.target.value)}
            aria-invalid={err("postal_code")}
          />
          {err("postal_code") && (
            <p className="text-xs text-destructive">
              {shippingCountry === "PT" ? "Indique o código postal completo (ex.: 2785-064)." : "Indique o código postal."}
            </p>
          )}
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
          <AlertTriangle className="h-4 w-4 shrink-0" />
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
                {option.price === 0 ? "Grátis" : `${formatStorePrice(option.price)}`}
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
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{m}</span>
            </div>
          ))}
        </div>
      ) : !shippingLoading && !shippingError && shippingOptions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma opção de envio disponível.</p>
      ) : null}
      {showAddress && shippingAddress && onAddressChange && (
        <div className="space-y-3 rounded-lg border p-3" data-testid="shipping-address">
          <p className="text-sm font-medium">Morada de entrega</p>
          <div className="space-y-1">
            <Label htmlFor="shipping-line1" className="text-xs text-muted-foreground">Morada</Label>
            <Input
              id="shipping-line1"
              autoComplete="shipping address-line1"
              placeholder="Rua, número, andar"
              maxLength={120}
              value={shippingAddress.line1}
              onChange={(e) => onAddressChange("line1", e.target.value)}
              aria-invalid={err("line1")}
            />
            {err("line1") && <p className="text-xs text-destructive">Indique a morada de entrega.</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="shipping-line2" className="text-xs text-muted-foreground">Complemento (opcional)</Label>
            <Input
              id="shipping-line2"
              autoComplete="shipping address-line2"
              placeholder="Lote, porta, empresa…"
              maxLength={120}
              value={shippingAddress.line2}
              onChange={(e) => onAddressChange("line2", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="shipping-city" className="text-xs text-muted-foreground">Localidade</Label>
            <Input
              id="shipping-city"
              autoComplete="shipping address-level2"
              maxLength={80}
              value={shippingAddress.city}
              onChange={(e) => onAddressChange("city", e.target.value)}
              aria-invalid={err("city")}
            />
            {err("city") && <p className="text-xs text-destructive">Indique a localidade.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
