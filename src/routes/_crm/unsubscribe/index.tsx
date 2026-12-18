import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const UnsubscribePage = lazy(() => import("@/pages/UnsubscribePage"));

function RouteComponent() {
  return (
    <UnsubscribePage />
  );
}

export const Route = createFileRoute("/_crm/unsubscribe/")({
  component: RouteComponent,
});
