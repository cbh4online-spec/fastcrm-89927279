import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/whatsapp-pro" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp/")({
  component: RouteComponent,
});
