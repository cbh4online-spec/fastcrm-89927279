import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MobileLead, MobileTask, WorkspaceInput } from "@/lib/api-schemas/crm";

export const Route = createFileRoute("/api/public/mobile/today")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getToday",
        summary: "O que há para tratar agora: tarefas atrasadas e de hoje, e leads novas.",
        input: WorkspaceInput,
        output: z.object({
          tasks: z.array(MobileTask),
          upcomingCount: z.number().int(),
          newLeadsCount: z.number().int(),
          newLeads: z.array(MobileLead),
        }),
        handler: async ({ input, supabase, userId }) => {
          const { fetchMyPendingTasks, fetchNewLeads, pickDueNow } = await import("@/lib/mobile-crm.server");
          const [tasks, leads] = await Promise.all([
            fetchMyPendingTasks(supabase, input.workspaceId, userId),
            fetchNewLeads(supabase, input.workspaceId),
          ]);
          const dueNow = pickDueNow(tasks);
          return {
            tasks: dueNow,
            upcomingCount: tasks.length - dueNow.length,
            newLeadsCount: leads.count,
            newLeads: leads.leads,
          };
        },
      }),
    ),
  },
});
