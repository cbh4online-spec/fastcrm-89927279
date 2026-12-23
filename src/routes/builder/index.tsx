import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/dashboard/builder" replace />
  );
}

export const Route = createFileRoute("/builder/")({
  component: RouteComponent,
});
