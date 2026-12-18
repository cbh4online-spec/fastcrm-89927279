import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientSetPasswordPage = lazy(() => import("@/pages/client/ClientSetPasswordPage"));

function RouteComponent() {
  return (
    <ClientSetPasswordPage />
  );
}

export const Route = createFileRoute("/client/set-password/")({
  component: RouteComponent,
});
