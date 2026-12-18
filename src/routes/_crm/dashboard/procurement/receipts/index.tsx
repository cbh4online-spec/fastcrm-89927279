import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GoodsReceiptsPage = lazy(() => import("@/pages/procurement/GoodsReceiptsPage"));

function RouteComponent() {
  return (
    <GoodsReceiptsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/receipts/")({
  component: RouteComponent,
});
