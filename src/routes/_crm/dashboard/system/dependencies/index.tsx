import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const DependenciesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/system/DependenciesPage")));

function RouteComponent() {
  return (
    <DependenciesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/dependencies/")({
  component: RouteComponent,
});
