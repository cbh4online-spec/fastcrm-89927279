import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductOCRCreate = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProductOCRCreate")));

function RouteComponent() {
  return (
    <ProductOCRCreate />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/ocr-create/$")({
  component: RouteComponent,
});
