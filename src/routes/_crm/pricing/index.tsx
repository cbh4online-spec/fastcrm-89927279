import { createFileRoute } from "@tanstack/react-router";
import { useLocation, Navigate } from "@/lib/router-compat";

/** /pricing foi substituída por /precos; mantém ?ref= dos afiliados e o #. */
function PricingRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={`/precos${search}${hash}`} replace />;
}

function RouteComponent() {
  return (
    <PricingRedirect />
  );
}

export const Route = createFileRoute("/_crm/pricing/")({
  component: RouteComponent,
});
