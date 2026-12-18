import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreTemplatesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreTemplatesPage")));

function RouteComponent() {
  return (
    <StoreTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-templates/")({
  component: RouteComponent,
});
