import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MobileTask, WorkspaceInput } from "@/lib/api-schemas/crm";

export const Route = createFileRoute("/api/public/mobile/tasks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyTasks",
        summary: "Tarefas pendentes do utilizador, por prazo.",
        input: WorkspaceInput,
        output: z.object({ tasks: z.array(MobileTask) }),
        handler: async ({ input, supabase, userId }) => {
          const { fetchMyPendingTasks } = await import("@/lib/mobile-crm.server");
          return { tasks: await fetchMyPendingTasks(supabase, input.workspaceId, userId) };
        },
      }),
    ),
  },
});
