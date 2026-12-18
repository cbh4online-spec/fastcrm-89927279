import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const BundlesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/BundlesPage")));

function RouteComponent() {
  return (
    <BundlesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/bundles/")({
  component: RouteComponent,
});
