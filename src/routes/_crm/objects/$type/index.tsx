import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ObjectListPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ObjectListPage")));

function RouteComponent() {
  return (
    <ObjectListPage />
  );
}

export const Route = createFileRoute("/_crm/objects/$type/")({
  component: RouteComponent,
});
