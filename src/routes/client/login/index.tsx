import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientLoginPage = lazy(() => import("@/pages/client/ClientLoginPage"));

function RouteComponent() {
  return (
    <ClientLoginPage />
  );
}

export const Route = createFileRoute("/client/login/")({
  component: RouteComponent,
});
