import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientSupportPage = lazy(() => import("@/pages/client/ClientSupportPage"));

function RouteComponent() {
  return (
    <ClientSupportPage />
  );
}

export const Route = createFileRoute("/client/support/")({
  component: RouteComponent,
});
