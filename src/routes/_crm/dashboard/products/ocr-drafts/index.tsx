import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductOCRDrafts = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProductOCRDrafts")));

function RouteComponent() {
  return (
    <ProductOCRDrafts />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/ocr-drafts/")({
  component: RouteComponent,
});
