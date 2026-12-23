import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/conversion?tab=landing-pages" replace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/landing-pages/")({
  component: RouteComponent,
});
