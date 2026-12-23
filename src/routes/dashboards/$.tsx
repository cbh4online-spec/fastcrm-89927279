import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard" replace />
  );
}

export const Route = createFileRoute("/dashboards/$")({
  component: RouteComponent,
});
