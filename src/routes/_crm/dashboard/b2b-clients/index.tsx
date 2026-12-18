import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientUsersPage = lazy(() => import("@/pages/ClientUsersPage"));

function RouteComponent() {
  return (
    <ClientUsersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-clients/")({
  component: RouteComponent,
});
