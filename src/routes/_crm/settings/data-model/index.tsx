import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DataModelPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/DataModelPage")));

function RouteComponent() {
  return (
    <DataModelPage />
  );
}

export const Route = createFileRoute("/_crm/settings/data-model/")({
  component: RouteComponent,
});
