import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Invoices = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Invoices")));

function RouteComponent() {
  return (
    <Invoices />
  );
}

export const Route = createFileRoute("/_crm/dashboard/invoices/")({
  component: RouteComponent,
});
