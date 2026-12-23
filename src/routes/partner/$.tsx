import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/partner/login" replace />
  );
}

export const Route = createFileRoute("/partner/$")({
  component: RouteComponent,
});
