import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/settings" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/$section/")({
  component: RouteComponent,
});
