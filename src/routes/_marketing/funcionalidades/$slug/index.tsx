import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketingPillarPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/marketing/pages/MarketingPillarPage")));

function RouteComponent() {
  return (
    <MarketingPillarPage />
  );
}

export const Route = createFileRoute("/_marketing/funcionalidades/$slug/")({
  component: RouteComponent,
});
