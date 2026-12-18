import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductOCRCreate = lazy(() => import("@/pages/ProductOCRCreate"));

function RouteComponent() {
  return (
    <ProductOCRCreate />
  );
}

export const Route = createFileRoute("/_crm/products/ocr-create/")({
  component: RouteComponent,
});
