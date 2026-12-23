import { createFileRoute } from "@tanstack/react-router";

// Recetor de pessoas e compras do PARE Games para o workspace Business Game CEO
// (chamado por outro servidor, não pela app). Assinatura, validação e regras em
// src/lib/games/gamesIntake.server.ts.
export const Route = createFileRoute("/api/public/games-intake")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleGamesIntakeRequest } = await import("@/lib/games/gamesIntake.server");
        return handleGamesIntakeRequest(request, {
          secret: process.env["GAMES_INTAKE_SECRET"],
          getAdmin: async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin,
          log: (entry) => console.log("[games-intake]", JSON.stringify(entry)),
        });
      },
    },
  },
});
