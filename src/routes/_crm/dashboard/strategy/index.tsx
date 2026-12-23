import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StrategyCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StrategyCenterPage")));

function RouteComponent() {
  return (
    <StrategyCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/strategy/")({
  component: RouteComponent,
});
