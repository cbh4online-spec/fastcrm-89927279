import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const B2BStockPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/B2BStockPage")));

function RouteComponent() {
  return (
    <B2BStockPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-stock/")({
  component: RouteComponent,
});
