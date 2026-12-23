import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/command-center" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ask/")({
  component: RouteComponent,
});
