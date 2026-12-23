import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const B2BPromotionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/B2BPromotionsPage")));

function RouteComponent() {
  return (
    <B2BPromotionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-promotions/")({
  component: RouteComponent,
});
