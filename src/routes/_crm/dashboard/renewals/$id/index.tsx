import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RenewalDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RenewalDetailPage")));

function RouteComponent() {
  return (
    <RenewalDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/renewals/$id/")({
  component: RouteComponent,
});
