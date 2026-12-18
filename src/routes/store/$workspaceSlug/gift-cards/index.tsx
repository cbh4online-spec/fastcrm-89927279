import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreGiftCardsPage = lazy(() => import("@/pages/store/StoreGiftCardsPage"));

function RouteComponent() {
  return (
    <StoreGiftCardsPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/gift-cards/")({
  component: RouteComponent,
});
