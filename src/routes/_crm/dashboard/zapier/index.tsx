import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ZapierPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ZapierPage")));

function RouteComponent() {
  return (
    <ZapierPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/zapier/")({
  component: RouteComponent,
});
