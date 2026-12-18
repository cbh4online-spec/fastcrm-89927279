import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const NewContactPage = lazy(() => import("@/pages/contacts/NewContactPage"));

function RouteComponent() {
  return (
    <NewContactPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/contacts/new/")({
  component: RouteComponent,
});
