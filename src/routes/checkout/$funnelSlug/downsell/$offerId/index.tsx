import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DownsellPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/checkout/DownsellPage")));

function RouteComponent() {
  return (
    <DownsellPage />
  );
}

export const Route = createFileRoute("/checkout/$funnelSlug/downsell/$offerId/")({
  component: RouteComponent,
});
