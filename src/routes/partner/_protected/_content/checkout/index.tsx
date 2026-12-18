import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerCheckoutPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerCheckoutPage")));

function RouteComponent() {
  return (
    <PartnerCheckoutPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/checkout/")({
  component: RouteComponent,
});
