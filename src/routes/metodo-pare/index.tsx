import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/#metodo" replace />
  );
}

export const Route = createFileRoute("/metodo-pare/")({
  component: RouteComponent,
});
