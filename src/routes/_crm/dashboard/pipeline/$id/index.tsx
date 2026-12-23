import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/opportunities" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pipeline/$id/")({
  component: RouteComponent,
});
