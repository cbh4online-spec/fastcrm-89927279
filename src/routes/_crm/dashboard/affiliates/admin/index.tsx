import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AffiliateAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AffiliateAdminPage")));

function RouteComponent() {
  return (
    <AffiliateAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/affiliates/admin/")({
  component: RouteComponent,
});
