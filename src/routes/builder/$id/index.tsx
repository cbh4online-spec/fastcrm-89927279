import { createFileRoute } from "@tanstack/react-router";
import { useParams, Navigate } from "@/lib/router-compat";

function BuilderIdRedirect() {
  const { id } = useParams();
  return <Navigate to={`/dashboard/builder/${id}`} replace />;
}

function RouteComponent() {
  return (
    <BuilderIdRedirect />
  );
}

export const Route = createFileRoute("/builder/$id/")({
  component: RouteComponent,
});
