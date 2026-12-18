import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreWishlistPage = lazy(() => import("@/pages/store/StoreWishlistPage"));

function RouteComponent() {
  return (
    <StoreWishlistPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/wishlist/")({
  component: RouteComponent,
});
