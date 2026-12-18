import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CompanyDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CompanyDetail")));

function RouteComponent() {
  return (
    <CompanyDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/companies/$id/")({
  component: RouteComponent,
});
