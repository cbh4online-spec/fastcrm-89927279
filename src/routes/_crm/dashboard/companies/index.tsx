import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Companies = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Companies")));

function RouteComponent() {
  return (
    <Companies />
  );
}

export const Route = createFileRoute("/_crm/dashboard/companies/")({
  component: RouteComponent,
});
