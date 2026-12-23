import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ObjectDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ObjectDetailPage")));

function RouteComponent() {
  return (
    <ObjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/objects/$type/$id/")({
  component: RouteComponent,
});
