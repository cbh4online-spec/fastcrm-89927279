import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MymiaCrmSyncPage = lazy(() => import("@/pages/MymiaCrmSyncPage"));

function RouteComponent() {
  return (
    <MymiaCrmSyncPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/integrations/mymia-crm/")({
  component: RouteComponent,
});
