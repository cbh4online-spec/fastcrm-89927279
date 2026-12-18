import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductAuditPage = lazy(() => import("@/pages/admin/ProductAuditPage"));

function RouteComponent() {
  return (
    <ProductAuditPage />
  );
}

export const Route = createFileRoute("/_crm/admin/product-audit/")({
  component: RouteComponent,
});
