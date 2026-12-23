import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";
import { isValidPtNif, MAX_CUSTOMER_COMPANY, normalizeCustomerNif } from "../../../../supabase/functions/_shared/storeCustomerTax";

export const checkoutStep1Schema = z.object({
  name: z.string().trim().min(1, "Preencha o nome").max(100, "Nome demasiado longo"),
  email: z.string().trim().min(1, "Preencha o email").email("Email inválido").max(255, "Email demasiado longo"),
  phone: z
    .string()
    .trim()
    .min(1, "Preencha o telefone")
    .refine((val) => isValidPhoneNumber(val, "PT"), "Número de telefone inválido"),
  // Opcionais: só para quem quer fatura com contribuinte (particular ou empresa)
  taxId: z
    .string()
    .optional()
    .refine((val) => {
      const nif = normalizeCustomerNif(val);
      return !nif || isValidPtNif(nif);
    }, "NIF inválido"),
  company: z.string().trim().max(MAX_CUSTOMER_COMPANY, "Nome demasiado longo").optional(),
});

export const checkoutStep2Schema = z.object({
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Deve aceitar os Termos e Condições para prosseguir" }),
  }),
});

export type CheckoutStep1Data = z.infer<typeof checkoutStep1Schema>;
export type CheckoutStep2Data = z.infer<typeof checkoutStep2Schema>;
