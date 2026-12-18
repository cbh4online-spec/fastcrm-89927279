import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreWishlistPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreWishlistPage")));

function RouteComponent() {
  return (
    <StoreWishlistPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/wishlist/")({
  component: RouteComponent,
});
