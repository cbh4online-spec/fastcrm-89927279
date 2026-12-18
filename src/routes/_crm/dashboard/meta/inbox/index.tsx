import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaInboxRedirect = lazy(() => import("@/pages/meta/MetaInboxRedirect"));

function RouteComponent() {
  return (
    <MetaInboxRedirect />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/inbox/")({
  component: RouteComponent,
});
