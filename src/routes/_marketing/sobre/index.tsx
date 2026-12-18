import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketingAboutPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/marketing/pages/MarketingAboutPage")));

function RouteComponent() {
  return (
    <MarketingAboutPage />
  );
}

export const Route = createFileRoute("/_marketing/sobre/")({
  component: RouteComponent,
});
