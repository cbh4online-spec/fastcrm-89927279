import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/marketplace" replace />
  );
}

export const Route = createFileRoute("/marketplace/")({
  component: RouteComponent,
});
