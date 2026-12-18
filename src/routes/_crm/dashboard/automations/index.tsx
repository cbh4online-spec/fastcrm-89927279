import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Automations = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Automations")));

function RouteComponent() {
  return (
    <Automations />
  );
}

export const Route = createFileRoute("/_crm/dashboard/automations/")({
  component: RouteComponent,
});
