import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerCartPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerCartPage")));

function RouteComponent() {
  return (
    <PartnerCartPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/cart/")({
  component: RouteComponent,
});
