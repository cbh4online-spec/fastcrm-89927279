import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const VisualDataModelPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/VisualDataModelPage")));

function RouteComponent() {
  return (
    <VisualDataModelPage />
  );
}

export const Route = createFileRoute("/_crm/platform/data/")({
  component: RouteComponent,
});
