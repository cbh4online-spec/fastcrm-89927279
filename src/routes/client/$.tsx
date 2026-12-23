import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/client/login" replace />
  );
}

export const Route = createFileRoute("/client/$")({
  component: RouteComponent,
});
