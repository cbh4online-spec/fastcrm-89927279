import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreGiftCardsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreGiftCardsPage")));

function RouteComponent() {
  return (
    <StoreGiftCardsPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/gift-cards/")({
  component: RouteComponent,
});
