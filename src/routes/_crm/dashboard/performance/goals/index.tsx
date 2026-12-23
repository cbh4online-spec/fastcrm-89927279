import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/performance/metrics" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/goals/")({
  component: RouteComponent,
});
