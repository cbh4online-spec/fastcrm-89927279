import { describe, expect, it } from "vitest";
import {
  buildStorePaymentMethods,
  enabledStorePaymentMethods,
  ifthenpayStoreReadiness,
  readStorePaymentMethods,
} from "@/lib/store/storePaymentMethods";
import { resolveStorePaymentProvider } from "../../../supabase/functions/_shared/storeIfthenpay";
import { parseCredentialsStatus } from "@/lib/payments/credentialStatus";

describe("métodos de pagamento da loja (browser)", () => {
  it("lê o formato antigo sem mudar nada", () => {
    expect(readStorePaymentMethods({ stripe_card: true, mbway: true, multibanco: false, bank_transfer: true })).toEqual({
      enabled: { stripe_card: true, mbway: true, multibanco: false, bank_transfer: true },
      providers: { mbway: "stripe", multibanco: "stripe" },
    });
  });

  it("grava booleanos para Stripe e objeto só para Ifthenpay; o servidor lê o mesmo", () => {
    const enabled = { stripe_card: true, mbway: true, multibanco: false, bank_transfer: false };
    const saved = buildStorePaymentMethods(enabled, { mbway: "ifthenpay", multibanco: "stripe" });
    expect(saved).toEqual({ stripe_card: true, bank_transfer: false, mbway: { enabled: true, provider: "ifthenpay" }, multibanco: false });
    expect(readStorePaymentMethods(saved).enabled).toEqual(enabled);
    expect(resolveStorePaymentProvider(saved, "mbway")).toEqual({ ok: true, provider: "ifthenpay" });
    expect(resolveStorePaymentProvider(saved, "multibanco").ok).toBe(false);
  });

  it("objeto desligado não aparece no checkout (antes contava como ligado por ser truthy)", () => {
    expect(enabledStorePaymentMethods({ mbway: { enabled: false, provider: "ifthenpay" } }).mbway).toBe(false);
  });

  it("Ifthenpay pronta só com conta ativa, método ligado e chave configurada", () => {
    const creds = parseCredentialsStatus({ ifthenpay: { mb_key: { configured: true, hint: "1234" } } });
    expect(ifthenpayStoreReadiness({ is_active: true, enabled_methods: ["multibanco", "mbway"] }, creds)).toEqual({ mbway: false, multibanco: true });
    expect(ifthenpayStoreReadiness({ is_active: false, enabled_methods: [] }, creds).multibanco).toBe(false);
    expect(ifthenpayStoreReadiness({ is_active: true, enabled_methods: ["mbway"] }, creds).multibanco).toBe(false);
    expect(ifthenpayStoreReadiness({ is_active: true }, null).multibanco).toBe(false);
  });
});
