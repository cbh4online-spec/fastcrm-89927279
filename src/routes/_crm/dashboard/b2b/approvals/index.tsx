import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const B2BOrderApprovalsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/B2BOrderApprovalsPage")));

function RouteComponent() {
  return (
    <B2BOrderApprovalsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b/approvals/")({
  component: RouteComponent,
});
