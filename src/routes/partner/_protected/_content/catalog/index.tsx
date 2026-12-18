import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PartnerCatalogPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/partner/PartnerCatalogPage")));

function RouteComponent() {
  return (
    <PartnerCatalogPage />
  );
}

export const Route = createFileRoute("/partner/_protected/_content/catalog/")({
  component: RouteComponent,
});
