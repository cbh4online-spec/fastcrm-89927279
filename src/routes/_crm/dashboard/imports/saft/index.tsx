import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SafTImportPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/imports/SafTImportPage")));

function RouteComponent() {
  return (
    <SafTImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imports/saft/")({
  component: RouteComponent,
});
