import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Inbox = lazy(() => import("@/pages/Inbox"));

function RouteComponent() {
  return (
    <Inbox />
  );
}

export const Route = createFileRoute("/_crm/dashboard/inbox/")({
  component: RouteComponent,
});
