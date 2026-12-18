import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CClientsManagement = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CClientsManagement")));

function RouteComponent() {
  return (
    <C2CClientsManagement />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/clients/")({
  component: RouteComponent,
});
