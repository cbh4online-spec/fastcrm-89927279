import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ObjectsHomePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ObjectsHomePage")));

function RouteComponent() {
  return (
    <ObjectsHomePage />
  );
}

export const Route = createFileRoute("/_crm/objects/")({
  component: RouteComponent,
});
