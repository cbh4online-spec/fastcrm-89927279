import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreSellerPage = lazy(() => import("@/pages/store/StoreSellerPage"));

function RouteComponent() {
  return (
    <StoreSellerPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/seller/$sellerSlug/")({
  component: RouteComponent,
});
