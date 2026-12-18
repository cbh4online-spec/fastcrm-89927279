import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/super-admin-v2" replace />
  );
}

export const Route = createFileRoute("/_crm/super-admin-v2/$")({
  component: RouteComponent,
});
