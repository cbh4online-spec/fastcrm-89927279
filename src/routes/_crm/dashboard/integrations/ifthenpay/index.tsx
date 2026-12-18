import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const IfthenpaySettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/IfthenpaySettingsPage")));

function RouteComponent() {
  return (
    <IfthenpaySettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/integrations/ifthenpay/")({
  component: RouteComponent,
});
