import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/ai-assistants" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/knowledge-base/")({
  component: RouteComponent,
});
