import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PortfolioCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PortfolioCenterPage")));

function RouteComponent() {
  return (
    <PortfolioCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/portfolio/")({
  component: RouteComponent,
});
