import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SEOAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/seo")));

function RouteComponent() {
  return (
    <SEOAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/seo/")({
  component: RouteComponent,
});
