import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EditContactPage = lazy(() => import("@/pages/contacts/EditContactPage"));

function RouteComponent() {
  return (
    <EditContactPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/$id/edit/")({
  component: RouteComponent,
});
