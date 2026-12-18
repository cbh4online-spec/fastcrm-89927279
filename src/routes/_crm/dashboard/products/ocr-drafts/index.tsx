import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductOCRDrafts = lazy(() => import("@/pages/ProductOCRDrafts"));

function RouteComponent() {
  return (
    <ProductOCRDrafts />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/ocr-drafts/")({
  component: RouteComponent,
});
