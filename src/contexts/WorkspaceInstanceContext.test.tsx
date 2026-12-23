import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  workspace: null as { id: string } | null,
  status: null as string | null,
}));
const user = { id: "u" };

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user, session: null }),
}));
vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: state.workspace }),
}));
vi.mock("@/lib/dynamicSupabase", () => ({
  createDynamicClient: () => ({ dynamic: true }),
}));
vi.mock("@/integrations/supabase/client", () => {
  const builder = (table: string) => {
    const query: Record<string, unknown> = {};
    for (const method of ["select", "eq", "limit", "order", "in"])
      query[method] = () => query;
    query["maybeSingle"] = async () => ({
      data:
        table === "workspace_instances" && state.status
          ? {
              id: "i",
              workspace_id: "w",
              supabase_url: "u",
              supabase_anon_key: "k",
              status: state.status,
              metadata: {},
            }
          : null,
      error: null,
    });
    return query;
  };
  return { supabase: { from: builder } };
});

import { WorkspaceStatusGuard } from "@/components/workspace/WorkspaceStatusGuard";
import { WorkspaceInstanceProvider } from "./WorkspaceInstanceContext";

const mounted = vi.fn();
function Page() {
  mounted();
  return <p>conteúdo</p>;
}
const tree = (withPage: boolean) => (
  <WorkspaceInstanceProvider>
    {withPage && (
      <WorkspaceStatusGuard>
        <Page />
      </WorkspaceStatusGuard>
    )}
  </WorkspaceInstanceProvider>
);

describe("WorkspaceInstanceProvider", () => {
  beforeEach(() => {
    state.workspace = null;
    state.status = null;
    mounted.mockClear();
  });

  it("não desenha a página antes de saber o estado do workspace", async () => {
    const view = render(tree(false));
    state.workspace = { id: "w" };
    view.rerender(tree(true));
    expect(mounted).not.toHaveBeenCalled();
    await waitFor(() => expect(view.getByText("conteúdo")).toBeTruthy());
  });

  it("um workspace suspenso nunca chega a mostrar a página", async () => {
    state.status = "suspended";
    const view = render(tree(false));
    state.workspace = { id: "w" };
    view.rerender(tree(true));
    await waitFor(() =>
      expect(view.getByText("Workspace Suspenso")).toBeTruthy(),
    );
    expect(mounted).not.toHaveBeenCalled();
  });
});
