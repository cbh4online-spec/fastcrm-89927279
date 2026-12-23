import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CompositeProductDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CompositeProductDetailPage")));

function RouteComponent() {
  return (
    <CompositeProductDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/composite-products/$id/")({
  component: RouteComponent,
});
