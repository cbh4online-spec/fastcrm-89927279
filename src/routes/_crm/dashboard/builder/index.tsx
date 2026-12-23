import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BuilderHubPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/builder/BuilderHubPage")));

function RouteComponent() {
  return (
    <BuilderHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/builder/")({
  component: RouteComponent,
});
