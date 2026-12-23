import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreCheckoutPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreCheckoutPage")));

function RouteComponent() {
  return (
    <StoreCheckoutPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/checkout/")({
  component: RouteComponent,
});
