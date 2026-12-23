import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Leads = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Leads")));

function RouteComponent() {
  return (
    <Leads />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/")({
  component: RouteComponent,
});
