import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MobileWorkspace } from "@/lib/api-schemas/crm";

export const Route = createFileRoute("/api/public/mobile/workspaces")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWorkspaces",
        summary: "Espaços de trabalho a que o utilizador pertence.",
        output: z.object({ workspaces: z.array(MobileWorkspace) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("workspace_members")
            .select("role, workspaces(id, name)")
            .eq("user_id", userId)
            .order("created_at", { ascending: true })
            .limit(200);
          if (error) throw error;
          const workspaces = (data ?? []).flatMap((row) => {
            const workspace = Array.isArray(row.workspaces) ? row.workspaces[0] : row.workspaces;
            return workspace ? [{ id: workspace.id, name: workspace.name, role: String(row.role) }] : [];
          });
          return { workspaces };
        },
      }),
    ),
  },
});
