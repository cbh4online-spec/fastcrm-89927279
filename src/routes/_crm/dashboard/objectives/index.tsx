import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ObjectiveCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ObjectiveCenterPage")));

function RouteComponent() {
  return (
    <ObjectiveCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/objectives/")({
  component: RouteComponent,
});
