import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientSecurityPage = lazy(() => import("@/pages/client/ClientSecurityPage"));

function RouteComponent() {
  return (
    <ClientSecurityPage />
  );
}

export const Route = createFileRoute("/client/security/")({
  component: RouteComponent,
});
