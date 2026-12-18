import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/club/fastclub" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/community/")({
  component: RouteComponent,
});
