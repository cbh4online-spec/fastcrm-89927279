import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MymiaCrmSyncPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MymiaCrmSyncPage")));

function RouteComponent() {
  return (
    <MymiaCrmSyncPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/integrations/mymia-crm/")({
  component: RouteComponent,
});
