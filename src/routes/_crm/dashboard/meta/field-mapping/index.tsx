import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaFieldMappingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaFieldMappingPage")));

function RouteComponent() {
  return (
    <MetaFieldMappingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/field-mapping/")({
  component: RouteComponent,
});
