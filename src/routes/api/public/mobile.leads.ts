import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MobileLead } from "@/lib/api-schemas/crm";

export const Route = createFileRoute("/api/public/mobile/leads")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLeads",
        summary: "Leads ativas do espaço de trabalho, mais recentes primeiro, por páginas.",
        input: z.object({
          workspaceId: z.uuid(),
          search: z.string().trim().max(80).optional(),
          offset: z.number().int().min(0).max(100_000).optional(),
        }),
        output: z.object({ leads: z.array(MobileLead), nextOffset: z.number().int().nullable() }),
        handler: async ({ input, supabase }) => {
          const { fetchLeadsPage } = await import("@/lib/mobile-crm.server");
          return fetchLeadsPage(supabase, input.workspaceId, input.search ?? "", input.offset ?? 0);
        },
      }),
    ),
  },
});
