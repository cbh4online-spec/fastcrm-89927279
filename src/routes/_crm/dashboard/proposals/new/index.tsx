import { createFileRoute } from "@tanstack/react-router";
import { useLocation, Navigate } from "@/lib/router-compat";

/** /dashboard/proposals/new abre a lista com o diálogo de criação (mantém parâmetros). */
function ProposalNewRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set("new", "1");
  return <Navigate to={`/dashboard/proposals?${params.toString()}`} replace />;
}

function RouteComponent() {
  return (
    <ProposalNewRedirect />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/new/")({
  component: RouteComponent,
});
