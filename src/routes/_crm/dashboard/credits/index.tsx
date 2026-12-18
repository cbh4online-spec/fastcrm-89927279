import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CreditHistoryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CreditHistoryPage")));

function RouteComponent() {
  return (
    <CreditHistoryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/credits/")({
  component: RouteComponent,
});
