import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreReviewsPage = lazy(() => import("@/pages/StoreReviewsPage"));

function RouteComponent() {
  return (
    <StoreReviewsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-reviews/")({
  component: RouteComponent,
});
