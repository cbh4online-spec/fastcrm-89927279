import { createFileRoute } from "@tanstack/react-router";

// Recetor de leads da myMIA Academy para o myMYA Hub (chamado por outro servidor, não pela app).
// Assinatura, validação e regras em src/lib/academy/leadIntake.server.ts.
export const Route = createFileRoute("/api/public/academy-lead-intake")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleIntakeRequest } = await import("@/lib/academy/leadIntake.server");
        return handleIntakeRequest(request, {
          secret: process.env["ACADEMY_INTAKE_SECRET"],
          getAdmin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
          log: (entry) => console.log("[academy-lead-intake]", JSON.stringify(entry)),
        });
      },
    },
  },
});
