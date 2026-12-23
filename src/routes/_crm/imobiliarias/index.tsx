import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const VerticalLandingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/VerticalLandingPage")));

function RouteComponent() {
  return (
    <VerticalLandingPage />
  );
}

export const Route = createFileRoute("/_crm/imobiliarias/")({
  component: RouteComponent,
});
