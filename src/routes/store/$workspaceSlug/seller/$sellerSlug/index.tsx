import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreSellerPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreSellerPage")));

function RouteComponent() {
  return (
    <StoreSellerPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/seller/$sellerSlug/")({
  component: RouteComponent,
});
