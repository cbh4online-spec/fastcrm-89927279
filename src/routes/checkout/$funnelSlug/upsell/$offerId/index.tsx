import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const UpsellPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/checkout/UpsellPage")));

function RouteComponent() {
  return (
    <UpsellPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/upsell/$offerId/")({
  component: RouteComponent,
});
