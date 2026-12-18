import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketingPricingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/marketing/pages/MarketingPricingPage")));

function RouteComponent() {
  return (
    <MarketingPricingPage />
  );
}

export const Route = createFileRoute("/_marketing/precos/")({
  component: RouteComponent,
});
