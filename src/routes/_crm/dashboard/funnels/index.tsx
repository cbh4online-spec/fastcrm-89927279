import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/conversion?tab=funnels" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/funnels/")({
  component: RouteComponent,
});
