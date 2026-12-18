import { createFileRoute } from "@tanstack/react-router";
import { useParams, Navigate } from "@/lib/router-compat";

/** Links antigos /dashboard/products/:id abrem o catálogo com a ficha aberta. */
function ProductIdRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? `/dashboard/products?product=${encodeURIComponent(id)}` : "/dashboard/products"} replace />;
}

function RouteComponent() {
  return (
    <ProductIdRedirect />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/$id/")({
  component: RouteComponent,
});
