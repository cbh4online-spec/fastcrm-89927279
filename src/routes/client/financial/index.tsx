import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientFinancialPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientFinancialPage")));

function RouteComponent() {
  return (
    <ClientFinancialPage />
  );
}

export const Route = createFileRoute("/client/financial/")({
  component: RouteComponent,
});
