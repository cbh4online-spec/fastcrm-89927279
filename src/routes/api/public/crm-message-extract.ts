import { createFileRoute } from "@tanstack/react-router";

// Sugestões para o CRM a partir de mensagens (Caixa de Entrada). Exige a sessão de um membro com crm.write.
// Regras em src/lib/inbox/crmExtract/.
export const Route = createFileRoute("/api/public/crm-message-extract")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleCrmExtractRequest } =
          await import("@/lib/inbox/crmExtract/handler.server");
        return handleCrmExtractRequest(
          request,
          async () =>
            (await import("@/integrations/supabase/client.server"))
              .supabaseAdmin,
        );
      },
    },
  },
});
