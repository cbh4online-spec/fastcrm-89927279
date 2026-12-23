import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RenewalsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RenewalsPage")));

function RouteComponent() {
  return (
    <RenewalsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/renewals/")({
  component: RouteComponent,
});
