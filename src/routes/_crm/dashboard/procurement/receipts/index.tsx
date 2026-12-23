import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GoodsReceiptsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/GoodsReceiptsPage")));

function RouteComponent() {
  return (
    <GoodsReceiptsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/receipts/")({
  component: RouteComponent,
});
