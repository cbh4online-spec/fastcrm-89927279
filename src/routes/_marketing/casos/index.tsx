import { createFileRoute } from "@tanstack/react-router";
import { Navigate } from "@/lib/router-compat";

function RouteComponent() {
  return (
    <Navigate to="/#casos" replace />
  );
}

export const Route = createFileRoute("/_marketing/casos/")({
  component: RouteComponent,
});
