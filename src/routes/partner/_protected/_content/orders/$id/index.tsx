import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerOrderDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerOrderDetailPage")));

function RouteComponent() {
  return (
    <PartnerOrderDetailPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/orders/$id/")({
  component: RouteComponent,
});
