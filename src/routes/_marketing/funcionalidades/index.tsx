import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketingFeaturesIndexPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/marketing/pages/MarketingFeaturesIndexPage")));

function RouteComponent() {
  return (
    <MarketingFeaturesIndexPage />
  );
}

export const Route = createFileRoute("/_marketing/funcionalidades/")({
  component: RouteComponent,
});
