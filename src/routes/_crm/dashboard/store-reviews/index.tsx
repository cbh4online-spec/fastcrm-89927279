import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreReviewsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreReviewsPage")));

function RouteComponent() {
  return (
    <StoreReviewsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-reviews/")({
  component: RouteComponent,
});
