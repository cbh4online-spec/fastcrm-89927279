import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CompositeProductsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CompositeProductsPage")));

function RouteComponent() {
  return (
    <CompositeProductsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/composite-products/")({
  component: RouteComponent,
});
