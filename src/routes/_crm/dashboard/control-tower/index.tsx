import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ControlTowerPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ControlTowerPage")));

function RouteComponent() {
  return (
    <ControlTowerPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/control-tower/")({
  component: RouteComponent,
});
