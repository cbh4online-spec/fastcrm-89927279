import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreReturnsPage = lazy(() => import("@/pages/StoreReturnsPage"));

function RouteComponent() {
  return (
    <StoreReturnsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-returns/")({
  component: RouteComponent,
});
