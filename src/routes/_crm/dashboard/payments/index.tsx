import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Payments = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Payments")));

function RouteComponent() {
  return (
    <Payments />
  );
}

export const Route = createFileRoute("/_crm/dashboard/payments/")({
  component: RouteComponent,
});
