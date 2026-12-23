import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientConsumptionPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientConsumptionPage")));

function RouteComponent() {
  return (
    <ClientConsumptionPage />
  );
}

export const Route = createFileRoute("/client/insights/consumption/")({
  component: RouteComponent,
});
