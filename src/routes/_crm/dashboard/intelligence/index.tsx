import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const IntelligencePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/IntelligencePage")));

function RouteComponent() {
  return (
    <IntelligencePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/intelligence/")({
  component: RouteComponent,
});
