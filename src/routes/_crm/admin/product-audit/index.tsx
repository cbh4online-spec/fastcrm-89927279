import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductAuditPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/admin/ProductAuditPage")));

function RouteComponent() {
  return (
    <ProductAuditPage />
  );
}

export const Route = createFileRoute("/_crm/admin/product-audit/")({
  component: RouteComponent,
});
