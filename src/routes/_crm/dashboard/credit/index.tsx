import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CreditIntermediation = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CreditIntermediation")));

function RouteComponent() {
  return (
    <CreditIntermediation />
  );
}

export const Route = createFileRoute("/_crm/dashboard/credit/")({
  component: RouteComponent,
});
