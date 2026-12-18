import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Crm = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Crm")));

function RouteComponent() {
  return (
    <Crm />
  );
}

export const Route = createFileRoute("/_crm/dashboard/crm/")({
  component: RouteComponent,
});
