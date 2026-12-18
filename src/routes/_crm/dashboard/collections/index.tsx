import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CollectionsInboxPage = lazy(() => import("@/modules/collections/pages/CollectionsInboxPage"));

function RouteComponent() {
  return (
    <CollectionsInboxPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/")({
  component: RouteComponent,
});
